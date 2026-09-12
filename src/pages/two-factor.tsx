import type { FC } from "hono/jsx";
import { PublicShell, PubIconAlert } from "./public-shell";

/**
 * The sign-in challenge. Deliberately minimal: it is reached only with a valid pending
 * token, shows nothing about the account, and offers no way back except starting over.
 *
 * Minimal is not the same as unstyled — this sits between the login screen and the
 * dashboard, so it wears the same chrome as the screen the user just came from.
 */
export const TwoFactorPage: FC<{ error?: string }> = ({ error }) => (
  <PublicShell title="Two-step verification" noindex>
    <h1 class="pub-h1-sm">Two-step verification</h1>
    <p class="pub-lead pub-center" style="margin-bottom:18px">
      Enter the 6-digit code from your authenticator app, or one of your recovery codes.
    </p>

    {error ? (
      <div class="pub-callout pub-callout-danger" role="alert">
        <PubIconAlert size={15} />
        <div>{error}</div>
      </div>
    ) : null}

    <form method="post" action="/admin/login/2fa">
      <label class="pub-field">
        <span>Code</span>
        {/* inputmode numeric brings up a phone keypad; autocomplete lets password managers
            and iOS fill the code straight from the authenticator suggestion bar. */}
        <input
          class="input pub-code"
          name="code"
          autocomplete="one-time-code"
          inputmode="numeric"
          autofocus
          required
          placeholder="123456"
          aria-label="Verification code"
        />
      </label>
      <button class="btn-primary btn-block" type="submit" style="margin-top:4px">
        Verify
      </button>
    </form>

    <p class="pub-small pub-center pub-mt16">
      <a href="/admin/login">Start over</a>
    </p>
  </PublicShell>
);
