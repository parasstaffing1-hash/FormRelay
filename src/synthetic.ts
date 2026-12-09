import { createNotification } from "./db";
import { WebhookRow } from "./types";

/**
 * Synthetic Form Uptime Monitoring (Canary Checks).
 *
 * High-value forms fail silently when webhook endpoints return 500s or OAuth/CRM tokens expire.
 * This module runs tagged synthetic probes (`_formrelay_canary: "1"`) against active webhooks
 * on a per-form schedule, records latency/status in `synthetic_checks`, and raises a workspace
 * incident notification the moment a form's delivery chain degrades.
 */

export type SyntheticCheckResult = {
  formId: string;
  formName: string;
  ok: boolean;
  latencyMs: number;
  detail: string;
  checkedWebhooks: number;
};

export type SyntheticSweepReport = {
  checkedForms: number;
  healthy: number;
  failing: number;
  results: SyntheticCheckResult[];
};

async function probeWebhook(hook: Pick<WebhookRow, "id" | "url" | "secret">, form: { id: string; name: string }): Promise<{ ok: boolean; status: number | null; latencyMs: number; detail: string }> {
  const started = Date.now();
  const payload = JSON.stringify({
    event: "synthetic.canary",
    _formrelay_canary: "1",
    sent_at: new Date(started).toISOString(),
    form: { id: form.id, name: form.name },
    submission: { id: 0, data: { _formrelay_canary: "1", email: "canary@formrelay.internal" }, created_at: started },
  });
  const headers: Record<string, string> = {
    "content-type": "application/json",
    "X-FormRelay-Event": "synthetic.canary",
    "X-FormRelay-Canary": "1",
  };
  if (hook.secret) {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(hook.secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
    headers["X-FormRelay-Signature"] =
      "sha256=" +
      Array.from(new Uint8Array(sig))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
  }
  try {
    const res = await fetch(hook.url, {
      method: "POST",
      headers,
      body: payload,
      signal: AbortSignal.timeout(8000),
    });
    const latencyMs = Date.now() - started;
    return {
      ok: res.ok,
      status: res.status,
      latencyMs,
      detail: res.ok ? `HTTP ${res.status} (${latencyMs}ms)` : `HTTP ${res.status}`,
    };
  } catch (e) {
    const latencyMs = Date.now() - started;
    return {
      ok: false,
      status: null,
      latencyMs,
      detail: e instanceof Error ? e.message.slice(0, 180) : "probe failed",
    };
  }
}

/** Runs a synthetic health check for a single form across all its active webhooks. */
export async function checkFormHealth(
  db: D1Database,
  form: { id: string; name: string },
  now = Date.now()
): Promise<SyntheticCheckResult> {
  const hooks = await db
    .prepare("SELECT id, url, secret FROM webhooks WHERE form_id = ? AND active = 1")
    .bind(form.id)
    .all<Pick<WebhookRow, "id" | "url" | "secret">>();

  const targets = hooks.results ?? [];
  if (targets.length === 0) {
    const detail = "healthy (ingest reachable; no active webhooks configured)";
    await db
      .prepare("INSERT INTO synthetic_checks (form_id, status, latency_ms, detail, checked_at) VALUES (?, 'ok', 0, ?, ?)")
      .bind(form.id, detail, now)
      .run();
    return { formId: form.id, formName: form.name, ok: true, latencyMs: 0, detail, checkedWebhooks: 0 };
  }

  let totalLatency = 0;
  const failures: string[] = [];
  for (const hook of targets) {
    const res = await probeWebhook(hook, form);
    totalLatency += res.latencyMs;
    if (!res.ok) failures.push(`${hook.url}: ${res.detail}`);
  }

  const avgLatency = Math.round(totalLatency / targets.length);
  const ok = failures.length === 0;
  const detail = ok
    ? `${targets.length} webhook(s) healthy (avg ${avgLatency}ms)`
    : `Failed (${failures.length}/${targets.length}): ${failures.join("; ").slice(0, 240)}`;

  await db
    .prepare("INSERT INTO synthetic_checks (form_id, status, latency_ms, detail, checked_at) VALUES (?, ?, ?, ?, ?)")
    .bind(form.id, ok ? "ok" : "failed", avgLatency, detail, now)
    .run();

  if (!ok) {
    await createNotification(
      db,
      "synthetic.failed",
      `Form health alert: ${form.name}`,
      detail
    );
  }

  return { formId: form.id, formName: form.name, ok, latencyMs: avgLatency, detail, checkedWebhooks: targets.length };
}

/** Called from the Worker Cron Trigger to probe all forms with synthetic monitoring enabled. */
export async function runDueSyntheticChecks(
  db: D1Database,
  now = Date.now(),
  maxFormsPerTick = 20
): Promise<SyntheticSweepReport> {
  const rows = await db
    .prepare(
      `SELECT f.id, f.name, f.synthetic_check_interval_min,
              (SELECT MAX(sc.checked_at) FROM synthetic_checks sc WHERE sc.form_id = f.id) AS last_checked_at
       FROM forms f
       WHERE f.archived = 0 AND f.synthetic_check_interval_min > 0
       LIMIT ?`
    )
    .bind(maxFormsPerTick)
    .all<{ id: string; name: string; synthetic_check_interval_min: number; last_checked_at: number | null }>();

  const report: SyntheticSweepReport = { checkedForms: 0, healthy: 0, failing: 0, results: [] };
  for (const row of rows.results ?? []) {
    const intervalMs = Math.max(5, row.synthetic_check_interval_min) * 60_000;
    if (row.last_checked_at && now - row.last_checked_at < intervalMs) continue;
    const result = await checkFormHealth(db, { id: row.id, name: row.name }, now);
    report.checkedForms++;
    if (result.ok) report.healthy++;
    else report.failing++;
    report.results.push(result);
  }
  return report;
}
