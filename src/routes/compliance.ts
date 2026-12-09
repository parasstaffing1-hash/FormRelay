import { Hono } from "hono";
import { Bindings, FormRow } from "../types";
import { checkFormHealth } from "../synthetic";
import { parseEncryptedFields } from "../encryption";
import { verifyChain } from "../integrity";

/**
 * Modular Hono sub-router for enterprise compliance proof exports & synthetic form health checks.
 * Mounted at `/api/v1/compliance` in `src/index.tsx`.
 */
export const complianceRoutes = new Hono<{ Bindings: Bindings }>();

/** Generates a verifiable compliance proof bundle from hash chains + chain anchors + audit trail. */
complianceRoutes.get("/forms/:id/proof", async (c) => {
  const formId = c.req.param("id");
  const form = await c.env.DB.prepare("SELECT * FROM forms WHERE id = ?").bind(formId).first<FormRow>();
  if (!form) return c.json({ error: "Form not found" }, 404);

  const [subsRes, anchorsRes, checksRes] = await Promise.all([
    c.env.DB.prepare(
      `SELECT id, form_id, data, created_at, prev_hash, row_hash, erased_at
       FROM submissions WHERE form_id = ? ORDER BY id ASC LIMIT 5000`
    )
      .bind(formId)
      .all<{
        id: number;
        form_id: string;
        data: string;
        created_at: number;
        prev_hash: string;
        row_hash: string;
        erased_at: number | null;
      }>(),
    c.env.DB.prepare("SELECT * FROM chain_anchors WHERE form_id = ? ORDER BY created_at DESC LIMIT 25")
      .bind(formId)
      .all<Record<string, unknown>>(),
    c.env.DB.prepare("SELECT * FROM synthetic_checks WHERE form_id = ? ORDER BY checked_at DESC LIMIT 20")
      .bind(formId)
      .all<Record<string, unknown>>(),
  ]);

  const rows = subsRes.results ?? [];
  const verification = await verifyChain(rows);

  return c.json({
    generated_at: new Date().toISOString(),
    form: {
      id: form.id,
      name: form.name,
      zero_pii_email: Boolean(form.zero_pii_email),
      encrypted_fields: parseEncryptedFields(form.encrypted_fields_json),
      synthetic_check_interval_min: form.synthetic_check_interval_min ?? 0,
    },
    integrity: {
      total_checked: rows.length,
      valid: verification.ok,
      checked: verification.checked,
      broken_at: verification.ok ? null : verification.brokenAt,
    },
    anchors: anchorsRes.results ?? [],
    recent_synthetic_checks: checksRes.results ?? [],
  });
});

/** Runs an on-demand synthetic uptime probe for a form. */
complianceRoutes.post("/forms/:id/synthetic-check", async (c) => {
  const formId = c.req.param("id");
  const form = await c.env.DB.prepare("SELECT id, name FROM forms WHERE id = ?")
    .bind(formId)
    .first<{ id: string; name: string }>();
  if (!form) return c.json({ error: "Form not found" }, 404);

  const result = await checkFormHealth(c.env.DB, form);
  return c.json(result, result.ok ? 200 : 502);
});
