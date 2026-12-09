import { Bindings, FormRow, WebhookRow, WorkflowRow } from "./types";
import { deliverSubmission } from "./webhooks";
import { sendNotification, sendAutoReply } from "./email";
import { executeWorkflow } from "./workflow-engine";
import { enrichAndQualifySubmission, saveLeadEnrichment } from "./enrichment";
import { recordDeadLetter } from "./db";
import { resolveDatabase } from "./dbconnect";

/**
 * Cloudflare Queues producer + consumer for guaranteed async delivery.
 *
 * Replaces fragile `ctx.waitUntil()` fan-out with durable queue messages:
 *  - `webhook.deliver`
 *  - `email.notify`
 *  - `email.autoreply`
 *  - `workflow.run`
 *  - `lead.enrich`
 *
 * When `env.DELIVERY_QUEUE` is unbound (e.g., local dev without Queues enabled),
 * `enqueueJob` gracefully falls back to inline execution so local workflows still run.
 */

export type QueueJob =
  | {
      kind: "webhook.deliver";
      hook: Pick<WebhookRow, "id" | "url" | "secret">;
      form: { id: string; name: string };
      submissionId: number;
      data: Record<string, string>;
      createdAt: number;
    }
  | {
      kind: "email.notify";
      form: FormRow;
      data: Record<string, string>;
      submissionId: number;
      zeroPii?: boolean;
      viewUrl?: string;
    }
  | {
      kind: "email.autoreply";
      form: FormRow;
      data: Record<string, string>;
      submissionId: number;
    }
  | {
      kind: "workflow.run";
      workflow: WorkflowRow;
      form: FormRow;
      submissionId: number | null;
      data: Record<string, string>;
    }
  | {
      kind: "lead.enrich";
      formId: string;
      formName: string;
      submissionId: number;
      contactId: string | null;
      data: Record<string, string>;
    };

/** Executes a single job payload against `env`. */
export async function processQueueJob(env: Bindings, job: QueueJob): Promise<void> {
  switch (job.kind) {
    case "webhook.deliver":
      await deliverSubmission(env.DB, job.hook, job.form, job.submissionId, job.data, job.createdAt);
      return;
    case "email.notify":
      await sendNotification(env, job.form, job.data, job.submissionId, {
        zeroPii: job.zeroPii,
        viewUrl: job.viewUrl,
      });
      return;
    case "email.autoreply":
      await sendAutoReply(env, job.form, job.data, job.submissionId);
      return;
    case "workflow.run":
      await executeWorkflow(env, job.workflow, job.form, job.submissionId, job.data);
      return;
    case "lead.enrich": {
      const result = await enrichAndQualifySubmission(env, job.formName, job.data);
      await saveLeadEnrichment(env.DB, job.submissionId, job.contactId, result);
      return;
    }
  }
}

/**
 * Publishes a job to Cloudflare Queues if bound, or runs it inline as a fallback.
 * Returns `"queued"` when sent to Cloudflare Queues or `"inline"` on direct execution.
 */
export async function enqueueJob(env: Bindings, job: QueueJob): Promise<"queued" | "inline"> {
  if (env.DELIVERY_QUEUE) {
    await env.DELIVERY_QUEUE.send(job);
    return "queued";
  }
  await processQueueJob(env, job);
  return "inline";
}

/**
 * Worker `queue()` consumer handler.
 * Retries transient failures with exponential backoff and parks permanently failing
 * jobs in `dead_letters` once `attempts >= maxAttempts` so zero leads or events vanish.
 */
export async function handleQueueBatch(
  batch: MessageBatch<QueueJob>,
  env: Bindings,
  maxAttempts = 5
): Promise<{ acked: number; retried: number; deadLettered: number }> {
  env.DB = resolveDatabase(env);
  let acked = 0;
  let retried = 0;
  let deadLettered = 0;

  for (const msg of batch.messages) {
    try {
      await processQueueJob(env, msg.body);
      msg.ack();
      acked++;
    } catch (err) {
      const errorText = err instanceof Error ? err.message : String(err);
      const attempt = typeof msg.attempts === "number" ? msg.attempts : 1;
      if (attempt >= maxAttempts) {
        const formId =
          "form" in msg.body ? msg.body.form.id : "formId" in msg.body ? msg.body.formId : "queue";
        await recordDeadLetter(env.DB, {
          formId,
          body: JSON.stringify(msg.body),
          contentType: "application/x-formrelay-queue-job",
          ip: "",
          userAgent: "cloudflare-queue",
          referer: "",
          error: `queue ${msg.body.kind} failed after ${attempt} attempts: ${errorText}`,
        });
        msg.ack();
        deadLettered++;
      } else {
        const delaySeconds = Math.min(3600, 30 * Math.pow(2, attempt - 1));
        msg.retry({ delaySeconds });
        retried++;
      }
    }
  }

  return { acked, retried, deadLettered };
}
