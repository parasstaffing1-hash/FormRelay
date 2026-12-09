import { validateEmail } from "./validate-contact";

/**
 * B2B Lead Enrichment & AI Qualification.
 *
 * Turns raw form submissions into sales-ready dossiers:
 *  1. Extracts verified business domains (ignoring free/disposable providers).
 *  2. Optionally queries a pluggable enrichment endpoint (Apollo, PDL, Breeze, etc.).
 *  3. Runs an LLM qualification step via `AI_API_KEY` (OpenAI-compatible) — with a
 *     deterministic heuristic fallback when no AI key is configured so local dev and
 *     unit tests work with zero network calls.
 */

export type CompanyEnrichment = {
  domain: string;
  companyName?: string;
  industry?: string;
  employeeCount?: number;
  fundingStage?: string;
  country?: string;
  linkedinUrl?: string;
  source: "provider" | "domain_heuristic";
};

export type LeadIntent = "demo" | "pricing" | "enterprise" | "partnership" | "support" | "spam" | "other";

export type LeadQualification = {
  icpScore: number; // 0..100
  intent: LeadIntent;
  summary: string;
  recommendedAction: string;
  isSpam: boolean;
  provider: "ai" | "heuristic";
};

export type EnrichmentResult = {
  domain: string | null;
  company: CompanyEnrichment | null;
  qualification: LeadQualification;
};

export type EnrichmentEnv = {
  ENRICHMENT_API_URL?: string;
  ENRICHMENT_API_KEY?: string;
  AI_API_KEY?: string;
  AI_API_URL?: string;
  AI_MODEL?: string;
};

/** Returns the business domain for a work email, or null for free/disposable/invalid addresses. */
export function extractBusinessDomain(email: string | undefined | null): string | null {
  if (!email) return null;
  const check = validateEmail(email);
  if (!check.valid) return null;
  if (check.findings.some((f) => f === "disposable" || f === "free_provider" || f === "obvious_fake")) return null;
  return check.domain || null;
}

function titleCaseDomain(domain: string): string {
  const root = domain.split(".")[0] ?? domain;
  return root.charAt(0).toUpperCase() + root.slice(1);
}

/** Queries an external enrichment API when configured; falls back to domain metadata. */
export async function lookupCompany(env: EnrichmentEnv, domain: string): Promise<CompanyEnrichment> {
  if (env.ENRICHMENT_API_URL && env.ENRICHMENT_API_KEY) {
    try {
      const url = new URL(env.ENRICHMENT_API_URL);
      url.searchParams.set("domain", domain);
      const res = await fetch(url.toString(), {
        method: "GET",
        headers: {
          Authorization: `Bearer ${env.ENRICHMENT_API_KEY}`,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const body = (await res.json()) as Record<string, unknown>;
        return {
          domain,
          companyName: typeof body.name === "string" ? body.name : titleCaseDomain(domain),
          industry: typeof body.industry === "string" ? body.industry : undefined,
          employeeCount: typeof body.employees === "number" ? body.employees : undefined,
          fundingStage: typeof body.funding_stage === "string" ? body.funding_stage : undefined,
          country: typeof body.country === "string" ? body.country : undefined,
          linkedinUrl: typeof body.linkedin_url === "string" ? body.linkedin_url : undefined,
          source: "provider",
        };
      }
    } catch {
      // Fall through to deterministic domain heuristic rather than blocking ingestion.
    }
  }
  return {
    domain,
    companyName: titleCaseDomain(domain),
    source: "domain_heuristic",
  };
}

/** Deterministic offline fallback classifier for ICP fit and buyer intent. */
export function heuristicQualify(
  data: Record<string, string>,
  company: CompanyEnrichment | null
): LeadQualification {
  const joined = Object.values(data).join(" ").toLowerCase();
  let score = company ? 45 : 20;
  let intent: LeadIntent = "other";

  if (/\b(viagra|casino|crypto\s+airdrop|seo\s+backlinks|buy\s+followers)\b/i.test(joined)) {
    return {
      icpScore: 0,
      intent: "spam",
      summary: "Flagged as promotional spam by keyword heuristics.",
      recommendedAction: "quarantine",
      isSpam: true,
      provider: "heuristic",
    };
  }

  if (/\b(enterprise|hipaa|soc\s*2|baa|sso|saml|custom\s+contract)\b/i.test(joined)) {
    score += 30;
    intent = "enterprise";
  } else if (/\b(demo|book\s+a\s+call|walkthrough|schedule)\b/i.test(joined)) {
    score += 25;
    intent = "demo";
  } else if (/\b(pricing|quote|seats|annual\s+plan|budget)\b/i.test(joined)) {
    score += 20;
    intent = "pricing";
  } else if (/\b(partner|agency|resell|white\s*label)\b/i.test(joined)) {
    score += 18;
    intent = "partnership";
  } else if (/\b(bug|error|broken|help|issue|support)\b/i.test(joined)) {
    intent = "support";
  }

  if (company?.employeeCount && company.employeeCount >= 50) score += 20;
  else if (company?.employeeCount && company.employeeCount >= 10) score += 10;

  if (data.phone || data.company || data.website) score += 5;
  score = Math.max(0, Math.min(100, score));

  const recommendedAction =
    score >= 70
      ? "route_to_ae_and_slack_hot"
      : score >= 45
        ? "sync_to_crm_and_send_booking_link"
        : "log_and_auto_reply";

  const who = company?.companyName ? `${company.companyName} (${company.domain})` : "Unverified domain";
  return {
    icpScore: score,
    intent,
    summary: `${who} — detected ${intent} intent (ICP score ${score}/100).`,
    recommendedAction,
    isSpam: false,
    provider: "heuristic",
  };
}

/** Calls an OpenAI-compatible chat completion API for structured lead qualification. */
export async function qualifyLeadWithAI(
  env: EnrichmentEnv,
  formName: string,
  data: Record<string, string>,
  company: CompanyEnrichment | null
): Promise<LeadQualification> {
  if (!env.AI_API_KEY) {
    return heuristicQualify(data, company);
  }
  const endpoint = env.AI_API_URL || "https://api.openai.com/v1/chat/completions";
  const model = env.AI_MODEL || "gpt-4o-mini";

  const sanitized: Record<string, string> = {};
  for (const [k, v] of Object.entries(data)) {
    if (!k.startsWith("_")) sanitized[k] = String(v).slice(0, 600);
  }

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.AI_API_KEY}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You qualify inbound B2B form submissions. Return strict JSON with keys: " +
              "icpScore (integer 0-100), intent (one of demo|pricing|enterprise|partnership|support|spam|other), " +
              "summary (1 concise sentence), recommendedAction (short snake_case), isSpam (boolean).",
          },
          {
            role: "user",
            content: JSON.stringify({ formName, submission: sanitized, company }),
          },
        ],
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return heuristicQualify(data, company);

    const payload = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = payload.choices?.[0]?.message?.content;
    if (!raw) return heuristicQualify(data, company);
    const parsed = JSON.parse(raw) as Partial<LeadQualification>;
    const validIntents: LeadIntent[] = ["demo", "pricing", "enterprise", "partnership", "support", "spam", "other"];
    const intent = validIntents.includes(parsed.intent as LeadIntent) ? (parsed.intent as LeadIntent) : "other";
    const icpScore = typeof parsed.icpScore === "number" ? Math.max(0, Math.min(100, Math.round(parsed.icpScore))) : 50;
    return {
      icpScore,
      intent,
      summary: typeof parsed.summary === "string" && parsed.summary.trim() ? parsed.summary.trim().slice(0, 280) : "AI-qualified submission.",
      recommendedAction:
        typeof parsed.recommendedAction === "string" && parsed.recommendedAction.trim()
          ? parsed.recommendedAction.trim().slice(0, 80)
          : icpScore >= 70
            ? "route_to_ae_and_slack_hot"
            : "sync_to_crm",
      isSpam: Boolean(parsed.isSpam) || intent === "spam",
      provider: "ai",
    };
  } catch {
    return heuristicQualify(data, company);
  }
}

/** Full enrichment + AI qualification pipeline for a submission. */
export async function enrichAndQualifySubmission(
  env: EnrichmentEnv,
  formName: string,
  data: Record<string, string>
): Promise<EnrichmentResult> {
  const email = data.email || data._replyto || data.work_email || "";
  const domain = extractBusinessDomain(email);
  const company = domain ? await lookupCompany(env, domain) : null;
  const qualification = await qualifyLeadWithAI(env, formName, data, company);
  return { domain, company, qualification };
}

/** Persists enrichment + AI qualification results into `lead_enrichments`. */
export async function saveLeadEnrichment(
  db: D1Database,
  submissionId: number,
  contactId: string | null,
  result: EnrichmentResult
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO lead_enrichments
        (submission_id, contact_id, domain, company_json, ai_score, ai_intent, ai_summary, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      submissionId,
      contactId,
      result.domain ?? "",
      JSON.stringify(result.company ?? {}),
      result.qualification.icpScore,
      result.qualification.intent,
      result.qualification.summary,
      Date.now()
    )
    .run();
}
