import type { FC } from "hono/jsx";
import { PublicShell, PubIconAlert } from "./public-shell";

/**
 * Seat acceptance — the first FormRelay screen a new teammate ever sees, reached from an
 * email link. It used to be an unstyled `system-ui` form, which made the product look
 * abandoned at precisely the moment someone was deciding whether to trust it with their
 * password.
 *
 * The email is shown read-only rather than as an editable field: the invitation is bound
 * to that address, so offering to change it would be a lie. It stays focusable so a
 * screen reader still reaches it.
 */
export const InvitePage: FC<{
  token: string;
  email: string;
  role: string;
  error?: string;
  name?: string;
}> = ({ token, email, role, error, name }) => (
  <PublicShell title="Accept your invitation" noindex tagline="Forms in. Data anywhere.">
    <h1>Join FormRelay</h1>
    <p class="pub-lead">
      You have been invited as <strong>{role}</strong>. Choose a password to activate your seat.
    </p>

    {error ? (
      <div class="pub-callout pub-callout-danger" role="alert">
        <PubIconAlert size={15} />
        <div>{error}</div>
      </div>
    ) : null}

    <form method="post" action={`/invite/${token}`}>
      <label class="pub-field">
        <span>Email</span>
        <input class="input" type="email" value={email} readonly autocomplete="username" />
      </label>

      <label class="pub-field">
        <span>Your name</span>
        <input
          class="input"
          name="name"
          value={name ?? ""}
          minlength={2}
          required
          autofocus
          autocomplete="name"
        />
      </label>

      <label class="pub-field">
        <span>Password</span>
        <input
          class="input"
          type="password"
          name="password"
          minlength={10}
          required
          autocomplete="new-password"
          aria-describedby="invite-password-hint"
        />
        <p class="pub-hint" id="invite-password-hint">At least 10 characters.</p>
      </label>

      <button class="btn-primary btn-block" type="submit" style="margin-top:18px">
        Create account
      </button>
    </form>
  </PublicShell>
);
