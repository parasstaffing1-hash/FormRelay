import { timingSafeEqual } from "./util";

/**
 * Stripe SaaS Billing & Zero-Loss Overage Buffering.
 *
 * Pricing anchored for a $99/month premium SaaS:
 *  - trial:      14-day full-featured evaluation (500 submissions)
 *  - growth:     $99/mo  — 10,000 submissions, 1,000 enrichments, 5 seats
 *  - agency:     $249/mo — 50,000 submissions, 5,000 enrichments, 20 seats, white-label
 *  - enterprise: $499/mo — 250,000 submissions, 25,000 enrichments, unlimited seats, HIPAA/encryption
 *
 * Crucial SaaS invariant: when a workspace exceeds its monthly submission cap, FormRelay
 * NEVER drops the incoming lead. `checkWorkspaceQuota` returns `buffered: true` so the
 * submission is stored safely with `status = 'buffered'` and automatically unlocked upon upgrade.
 */

export type PlanId = "trial" | "growth" | "agency" | "enterprise";

export type PlanSpec = {
  id: PlanId;
  name: string;
  monthlyPriceUsd: number;
  monthlySubmissionLimit: number;
  monthlyEnrichmentLimit: number;
  seatLimit: number;
  features: {
    encryption: boolean;
    zeroPiiEmail: boolean;
    syntheticChecks: boolean;
    whiteLabel: boolean;
    crmIntegrations: boolean;
  };
};

export const PLAN_CATALOG: Record<PlanId, PlanSpec> = {
  trial: {
    id: "trial",
    name: "14-Day Trial",
    monthlyPriceUsd: 0,
    monthlySubmissionLimit: 500,
    monthlyEnrichmentLimit: 100,
    seatLimit: 3,
    features: {
      encryption: true,
      zeroPiiEmail: true,
      syntheticChecks: true,
      whiteLabel: false,
      crmIntegrations: true,
    },
  },
  growth: {
    id: "growth",
    name: "Growth",
    monthlyPriceUsd: 99,
    monthlySubmissionLimit: 10_000,
    monthlyEnrichmentLimit: 1_000,
    seatLimit: 5,
    features: {
      encryption: false,
      zeroPiiEmail: true,
      syntheticChecks: true,
      whiteLabel: false,
      crmIntegrations: true,
    },
  },
  agency: {
    id: "agency",
    name: "Agency",
    monthlyPriceUsd: 249,
    monthlySubmissionLimit: 50_000,
    monthlyEnrichmentLimit: 5_000,
    seatLimit: 20,
    features: {
      encryption: true,
      zeroPiiEmail: true,
      syntheticChecks: true,
      whiteLabel: true,
      crmIntegrations: true,
    },
  },
  enterprise: {
    id: "enterprise",
    name: "Enterprise",
    monthlyPriceUsd: 499,
    monthlySubmissionLimit: 250_000,
    monthlyEnrichmentLimit: 25_000,
    seatLimit: 1_000,
    features: {
      encryption: true,
      zeroPiiEmail: true,
      syntheticChecks: true,
      whiteLabel: true,
      crmIntegrations: true,
    },
  },
};

export type WorkspaceBillingRow = {
  workspace_id: string;
  plan: PlanId;
  status: "trialing" | "active" | "past_due" | "canceled";
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  current_period_end: number | null;
  monthly_submission_limit: number;
  monthly_enrichment_limit: number;
  seat_limit: number;
  updated_at: number;
};

export type QuotaDecision = {
  allowed: true;
  buffered: boolean;
  plan: PlanId;
  used: number;
  limit: number;
  reason?: string;
};

/** Evaluates workspace monthly submission usage; never rejects — buffers overages instead. */
export async function checkWorkspaceQuota(
  db: D1Database,
  workspaceId: string,
  now = Date.now()
): Promise<QuotaDecision> {
  const billing = await db
    .prepare("SELECT * FROM workspace_billing WHERE workspace_id = ?")
    .bind(workspaceId)
    .first<WorkspaceBillingRow>();

  const planId: PlanId = billing && billing.plan in PLAN_CATALOG ? billing.plan : "trial";
  const spec = PLAN_CATALOG[planId];
  const limit = billing?.monthly_submission_limit ?? spec.monthlySubmissionLimit;

  const monthStart = Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), 1);
  const countRow = await db
    .prepare(
      `SELECT COUNT(*) AS n
       FROM submissions s
       INNER JOIN forms f ON f.id = s.form_id
       WHERE f.workspace_id = ? AND s.is_spam = 0 AND s.created_at >= ?`
    )
    .bind(workspaceId, monthStart)
    .first<{ n: number }>();

  const used = Number(countRow?.n ?? 0);
  if (billing?.status === "canceled") {
    return { allowed: true, buffered: true, plan: planId, used, limit, reason: "subscription_canceled_buffered" };
  }
  if (used >= limit) {
    return { allowed: true, buffered: true, plan: planId, used, limit, reason: "overage_buffered" };
  }
  return { allowed: true, buffered: false, plan: planId, used, limit };
}

/** Verifies a Stripe-Signature header (`t=...,v1=...`) using Web Crypto HMAC-SHA256. */
export async function verifyStripeSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string,
  toleranceSeconds = 300,
  nowMs = Date.now()
): Promise<boolean> {
  if (!signatureHeader || !webhookSecret) return false;
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((kv) => {
      const idx = kv.indexOf("=");
      return idx > 0 ? [kv.slice(0, idx).trim(), kv.slice(idx + 1).trim()] : ["", ""];
    })
  );
  const timestamp = Number(parts.t);
  const sig = parts.v1;
  if (!Number.isFinite(timestamp) || !sig) return false;
  if (Math.abs(Math.floor(nowMs / 1000) - timestamp) > toleranceSeconds) return false;

  const signedPayload = `${timestamp}.${rawBody}`;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(webhookSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(signedPayload));
  const expected = Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return timingSafeEqual(expected, sig);
}

/** Creates a Stripe Checkout session via raw fetch (no heavy Stripe Node SDK needed in Workers). */
export async function createStripeCheckoutSession(params: {
  stripeSecretKey: string;
  priceId: string;
  workspaceId: string;
  customerEmail?: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<{ id: string; url: string }> {
  const form = new URLSearchParams({
    mode: "subscription",
    "line_items[0][price]": params.priceId,
    "line_items[0][quantity]": "1",
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
    "metadata[workspace_id]": params.workspaceId,
    "subscription_data[metadata][workspace_id]": params.workspaceId,
  });
  if (params.customerEmail) form.set("customer_email", params.customerEmail);

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.stripeSecretKey}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    throw new Error(`Stripe checkout creation failed: HTTP ${res.status}`);
  }
  const json = (await res.json()) as { id: string; url: string };
  return { id: json.id, url: json.url };
}

/** Creates a Stripe Billing Portal session for self-serve upgrades, invoices, and cancellation. */
export async function createStripePortalSession(params: {
  stripeSecretKey: string;
  customerId: string;
  returnUrl: string;
}): Promise<{ url: string }> {
  const form = new URLSearchParams({
    customer: params.customerId,
    return_url: params.returnUrl,
  });
  const res = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.stripeSecretKey}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    throw new Error(`Stripe portal creation failed: HTTP ${res.status}`);
  }
  const json = (await res.json()) as { url: string };
  return { url: json.url };
}

export type StripeWebhookEvent = {
  id: string;
  type: string;
  data: {
    object: {
      id?: string;
      customer?: string;
      subscription?: string;
      status?: string;
      current_period_end?: number;
      metadata?: Record<string, string>;
    };
  };
};

/** Applies verified Stripe lifecycle events to `workspace_billing` and releases buffered leads on upgrade. */
export async function applyStripeEvent(
  db: D1Database,
  event: StripeWebhookEvent
): Promise<{ handled: boolean; workspaceId?: string; releasedBuffered?: number }> {
  const obj = event.data?.object ?? {};
  const workspaceId = obj.metadata?.workspace_id;
  if (!workspaceId) return { handled: false };

  const planRaw = obj.metadata?.plan_id as PlanId | undefined;
  const plan: PlanId = planRaw && planRaw in PLAN_CATALOG ? planRaw : "growth";
  const spec = PLAN_CATALOG[plan];
  const now = Date.now();

  if (event.type === "checkout.session.completed" || event.type === "customer.subscription.updated") {
    const status = obj.status === "past_due" ? "past_due" : obj.status === "canceled" ? "canceled" : "active";
    await db
      .prepare(
        `INSERT INTO workspace_billing
          (workspace_id, plan, status, stripe_customer_id, stripe_subscription_id, current_period_end,
           monthly_submission_limit, monthly_enrichment_limit, seat_limit, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(workspace_id) DO UPDATE SET
           plan = excluded.plan,
           status = excluded.status,
           stripe_customer_id = COALESCE(excluded.stripe_customer_id, workspace_billing.stripe_customer_id),
           stripe_subscription_id = COALESCE(excluded.stripe_subscription_id, workspace_billing.stripe_subscription_id),
           current_period_end = COALESCE(excluded.current_period_end, workspace_billing.current_period_end),
           monthly_submission_limit = excluded.monthly_submission_limit,
           monthly_enrichment_limit = excluded.monthly_enrichment_limit,
           seat_limit = excluded.seat_limit,
           updated_at = excluded.updated_at`
      )
      .bind(
        workspaceId,
        plan,
        status,
        obj.customer ?? null,
        obj.subscription ?? obj.id ?? null,
        obj.current_period_end ? obj.current_period_end * 1000 : null,
        spec.monthlySubmissionLimit,
        spec.monthlyEnrichmentLimit,
        spec.seatLimit,
        now
      )
      .run();

    // Release any leads buffered during overage now that the workspace is active.
    let releasedBuffered = 0;
    if (status === "active") {
      const release = await db
        .prepare(
          `UPDATE submissions
           SET status = 'completed', updated_at = ?
           WHERE status = 'buffered'
             AND form_id IN (SELECT id FROM forms WHERE workspace_id = ?)`
        )
        .bind(now, workspaceId)
        .run();
      releasedBuffered = Number(release.meta?.changes ?? 0);
    }
    return { handled: true, workspaceId, releasedBuffered };
  }

  if (event.type === "customer.subscription.deleted") {
    await db
      .prepare("UPDATE workspace_billing SET status = 'canceled', updated_at = ? WHERE workspace_id = ?")
      .bind(now, workspaceId)
      .run();
    return { handled: true, workspaceId };
  }

  if (event.type === "invoice.payment_failed") {
    await db
      .prepare("UPDATE workspace_billing SET status = 'past_due', updated_at = ? WHERE workspace_id = ?")
      .bind(now, workspaceId)
      .run();
    return { handled: true, workspaceId };
  }

  return { handled: false, workspaceId };
}
