import type { FC } from "hono/jsx";
import { PublicShell, PubIconShield } from "./public-shell";

/**
 * What a respondent sees when they follow the receipt link they were handed at submit
 * time. No account, no login — the link is the credential, which is why the page says
 * so plainly and why every one of these renders `noindex`.
 *
 * Answers render as a description list rather than a stack of divs: a receipt is a set
 * of label/value pairs, and `dl` is what a screen reader announces as one.
 */

export type ReceiptRow = { label: string; value: string };

const AnswerList: FC<{ rows: ReceiptRow[] }> = ({ rows }) =>
  rows.length ? (
    <dl class="pub-rows">
      {rows.map((row) => (
        <div class="pub-row">
          <dt>{row.label}</dt>
          <dd>{row.value || "—"}</dd>
        </div>
      ))}
    </dl>
  ) : (
    <div class="pub-rows">
      <p class="pub-rows-empty">This response has no stored fields.</p>
    </div>
  );

export const ReceiptPage: FC<{
  token: string;
  formName: string;
  submittedAt: number;
  rows: ReceiptRow[];
}> = ({ token, formName, submittedAt, rows }) => (
  <PublicShell title="Your response" wide flow noindex bodyEnd={<script src="/assets/guards.js" defer />}>
    <h1>Your response</h1>
    <p class="pub-lead">
      Submitted to <strong>{formName}</strong> on {new Date(submittedAt).toUTCString()}.
    </p>

    <AnswerList rows={rows} />

    <div class="pub-actions">
      <a class="btn-secondary" href={`/r/${token}/export`}>
        Download a copy (JSON)
      </a>
      <a class="btn-secondary" href={`/r/${token}/print`}>
        Print / save PDF
      </a>
      <form
        method="post"
        action={`/r/${token}/erase`}
        data-confirm="Permanently delete your response? This cannot be undone."
      >
        <button class="btn-secondary btn-danger" type="submit">
          Delete my response
        </button>
      </form>
    </div>

    <div class="pub-callout pub-callout-info pub-mt24" style="margin-bottom:0">
      <PubIconShield size={15} />
      <div>
        Anyone with this link can view and delete this response, so treat it like a password.
        Deleting erases your answers permanently; the form owner keeps only a record that a
        response existed here.
      </div>
    </div>
  </PublicShell>
);

/**
 * The printable sheet. Same data, stripped of the page furniture — the shared print
 * rules in `PUBLIC_CSS` flatten the panel and drop `.pub-no-print`, so this needs no
 * stylesheet of its own.
 */
export const ReceiptPrintPage: FC<{
  token: string;
  formName: string;
  submittedAt: number;
  rows: ReceiptRow[];
}> = ({ token, formName, submittedAt, rows }) => (
  <PublicShell
    title="Print response"
    wide
    flow
    noindex
    eyebrow=""
    bodyEnd={<script src="/assets/guards.js" defer />}
  >
    <h1>{formName}</h1>
    <p class="pub-lead">Submitted {new Date(submittedAt).toUTCString()}</p>

    <AnswerList rows={rows} />

    <div class="pub-actions pub-no-print">
      <button class="btn-primary" type="button" data-print>
        Print / save PDF
      </button>
      <a class="btn-secondary" href={`/r/${token}`}>
        Back
      </a>
    </div>
  </PublicShell>
);
