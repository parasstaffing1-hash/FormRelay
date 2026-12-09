import { Hono } from "hono";
import { Bindings, FormRow } from "../types";
import { enqueueJob } from "../queue";

/**
 * Modular Hono sub-router for partial-submission / abandonment recovery (`POST /f/:id/abandon`).
 * Captures visitors who entered an email on a form and closed the tab before submitting.
 */
export const abandonRoutes = new Hono<{ Bindings: Bindings }>();

abandonRoutes.post("/:id/abandon", async (c) => {
  const formId = c.req.param("id");
  const form = await c.env.DB.prepare("SELECT * FROM forms WHERE id = ? AND archived = 0")
    .bind(formId)
    .first<FormRow>();
  if (!form) return c.json({ ok: false }, 404);

  let data: Record<string, string> = {};
  try {
    const raw = (await c.req.json()) as Record<string, unknown>;
    for (const [k, v] of Object.entries(raw)) {
      if (typeof v === "string" && !k.startsWith("_")) {
        data[k.slice(0, 64)] = v.slice(0, 500);
      }
    }
  } catch {
    return c.json({ ok: false, error: "Invalid JSON payload" }, 400);
  }

  const email = data.email || data.work_email || data.Email || "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return c.json({ ok: true, ignored: "no_email" }, 202);
  }

  const now = Date.now();
  const res = await c.env.DB.prepare(
    `INSERT INTO submissions
      (form_id, data, ip, user_agent, referer, is_spam, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 0, 'abandoned', ?, ?)`
  )
    .bind(
      form.id,
      JSON.stringify(data),
      c.req.header("cf-connecting-ip") ?? "",
      c.req.header("user-agent") ?? "",
      c.req.header("referer") ?? "",
      now,
      now
    )
    .run();

  const submissionId = Number(res.meta?.last_row_id ?? 0);
  if (submissionId > 0) {
    await enqueueJob(c.env, {
      kind: "lead.enrich",
      formId: form.id,
      formName: form.name,
      submissionId,
      contactId: null,
      data,
    }).catch(() => {});
  }

  return c.json({ ok: true, status: "abandoned", submissionId }, 202);
});
