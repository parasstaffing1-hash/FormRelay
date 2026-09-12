import type { FC } from "hono/jsx";
import { PublicShell, PubIconCheck, PubIconAlert } from "./public-shell";

/**
 * The last thing a respondent sees. Four different routes used to hand-roll it — the
 * honeypot decoy, the v1 acknowledgement, the v2 acknowledgement, and the custom-ending
 * branch — each as its own line of inline-styled HTML, none of them branded.
 *
 * It deliberately wears the same chrome as the receipt page, because the receipt link
 * shown here is where a respondent goes next.
 */

export type QuizScore = { score: number; max: number; percentage: number; passed: boolean };

export const ThankYouPage: FC<{
  heading: string;
  message?: string;
  /** A disqualifying ending is still a completed submission, but it is not a celebration. */
  disqualified?: boolean;
  score?: QuizScore;
  /** Absolute receipt URL, when the form issues one. */
  receiptUrl?: string;
}> = ({ heading, message, disqualified, score, receiptUrl }) => (
  <PublicShell
    title={heading}
    noindex
    bodyEnd={receiptUrl ? <script src="/assets/guards.js" defer /> : undefined}
  >
    <div class={`pub-notice-icon ${disqualified ? "pub-notice-warning" : "pub-notice-success"}`}>
      {disqualified ? <PubIconAlert /> : <PubIconCheck />}
    </div>

    <h1>{heading}</h1>
    {message ? <p class="pub-lead" style="white-space:pre-wrap">{message}</p> : null}

    {score ? (
      <div class={`pub-callout ${score.passed ? "pub-callout-success" : "pub-callout-warning"} pub-mt24`} style="margin-bottom:0">
        <div>
          <strong>
            Score {score.score}/{score.max} · {score.percentage}%
          </strong>
          <br />
          {score.passed ? "Passed" : "Not passed"}
        </div>
      </div>
    ) : null}

    {receiptUrl ? (
      <div class="pub-receipt">
        <p class="pub-hint" style="margin:0 0 8px">
          Keep this link to view, export, or delete your response:
        </p>
        <a class="pub-receipt-link" href={receiptUrl}>{receiptUrl}</a>
        <button class="btn-secondary pub-receipt-copy" type="button" data-copy-link={receiptUrl}>
          Copy link
        </button>
      </div>
    ) : null}
  </PublicShell>
);
