import type { FC } from "hono/jsx";
import { PublicShell, PubIconAlert, NoticePage } from "./public-shell";

/**
 * Self-serve registration: the one thing standing between a visitor and the product.
 *
 * Every CTA on the landing page pointed at `/admin`, which bounced anyone without an
 * account to a password prompt they could not satisfy. The page advertised a service
 * and delivered a locked door.
 *
 * Registration creates a workspace, not just a login. Everything in the app — forms,
 * submissions, contacts, webhooks — is already scoped by `workspace_id`, so a new
 * signup is genuinely isolated from every other tenant from its first request.
 */
export const SignupPage: FC<{
  error?: string;
  values?: { workspace?: string; name?: string; email?: string };
}> = ({ error, values }) => (
  <PublicShell title="Create your workspace" tagline="Forms in. Data anywhere.">
    <h1>Create your workspace</h1>
    <p class="pub-lead">
      Your own space for forms, submissions, and delivery. Free to start, no card,
      and your data exports as CSV or JSON whenever you want it.
    </p>

    {error ? (
      <div class="pub-callout pub-callout-danger" role="alert">
        <PubIconAlert size={15} />
        <div>{error}</div>
      </div>
    ) : null}

    <form method="post" action="/signup">
      <label class="pub-field">
        <span>Workspace name</span>
        <input
          class="input"
          name="workspace"
          value={values?.workspace ?? ""}
          placeholder="Acme Inc."
          maxlength={80}
          required
          autofocus
          autocomplete="organization"
        />
      </label>

      <label class="pub-field">
        <span>Your name</span>
        <input
          class="input"
          name="name"
          value={values?.name ?? ""}
          minlength={2}
          maxlength={80}
          required
          autocomplete="name"
        />
      </label>

      <label class="pub-field">
        <span>Work email</span>
        <input
          class="input"
          type="email"
          name="email"
          value={values?.email ?? ""}
          required
          autocomplete="email"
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
          aria-describedby="signup-password-hint"
        />
        <p class="pub-hint" id="signup-password-hint">At least 10 characters.</p>
      </label>

      <button class="btn-primary btn-block" type="submit" style="margin-top:18px">
        Create workspace
      </button>
    </form>

    <p class="pub-small pub-center pub-mt16 pub-muted">
      Already have an account? <a href="/admin/login">Sign in</a>
    </p>
  </PublicShell>
);

/**
 * Shown when the deployment has not opened registration.
 *
 * Registration is off unless the operator turns it on, because switching it on by
 * default would silently let anyone create an account on every existing private
 * install the moment it was upgraded.
 */
export const SignupClosedPage: FC = () => (
  <NoticePage
    title="Registration is closed"
    tone="warning"
    body="This FormRelay deployment is not accepting new workspaces."
    actions={<a class="btn-secondary" href="/admin/login">Sign in</a>}
    fine="If you were expecting an account here, ask the operator of this instance for an invitation."
  />
);
