import { FC } from "hono/jsx";
import { raw } from "hono/html";
import { AppShell } from "../ui/shell";
import { PageHead, StatBlock, Button } from "../ui/components";
import { IconPlus, IconForm } from "../ui/icons";
import { FormWithStats, SubmissionWithContext, DashboardStats } from "../types";
import { fmtNumber, relTime } from "../util";
import { SubmissionTable } from "./shared";
import { StatusBadge } from "../ui/components";
import { DashboardAnalytics } from "../db";

/**
 * Motion for the signed-in home page.
 *
 * Scoped to this file rather than added to ui/styles.ts: the hero scene is one
 * page's choreography, not a system-wide component, and it keeps the shared
 * sheet from growing a section only /admin ever uses. Scoped through the hm-
 * prefixed hooks below, so none of it can reach another page.
 *
 * CSS only. The CSP is script-src 'self' with no inline scripts and the admin
 * bundle is shared, so every one of these has to survive on the cascade alone.
 *
 * Three rules govern the whole block:
 *
 *  1. opacity: 0 appears only inside a @keyframes, never as a resting
 *     declaration. A browser that never runs the animation -- reduced motion, an
 *     engine that ignores a property, a stylesheet that lands after first paint
 *     -- renders every element at its natural opacity. The dashboard is legible
 *     whether or not a single frame ever plays.
 *
 *  2. fill-mode is backwards, not both. Each element holds its opening frame
 *     through its delay, then hands the property back to the cascade when the
 *     animation ends. Nothing here pins a value: the checklist keeps its hover
 *     translate, the cards keep the rotations styles.ts gives them, and no rule
 *     in the shared sheet is silently overridden by a filled animation.
 *
 *  3. Only transform, opacity and clip-path are animated, and every duration and
 *     delay is a multiple of a motion token. tokens.ts collapses those to 1ms
 *     under prefers-reduced-motion, so the reduced-motion case is largely handled
 *     before the explicit block at the end of this sheet makes it total.
 *
 * The hero scene plays once, on load, and stops. It is a page people open every
 * morning; a loop that keeps asking for attention would be intolerable by the
 * second week. The only perpetual motion is a slow breath on two 6px status
 * dots, which is what makes "LIVE" mean anything.
 */
const HOME_MOTION_CSS = String.raw`
/* ---- keyframes ------------------------------------------------------- */

/* The journey cards. Each one carries its own resting rotation and its own
   short approach vector, so one keyframe serves all three. */
@keyframes hm-drift-in {
  from { opacity: 0; transform: translate3d(var(--hm-dx, 0), var(--hm-dy, 6px), 0) rotate(var(--hm-rot, 0deg)); }
  to   { opacity: 1; transform: translate3d(0, 0, 0) rotate(var(--hm-rot, 0deg)); }
}
@keyframes hm-rise {
  from { opacity: 0; transform: translate3d(0, 4px, 0); }
  to   { opacity: 1; transform: translate3d(0, 0, 0); }
}
/* The core is already centred by a translate, so its keyframes have to carry
   that translate or it would jump to the corner for the length of the scene. */
@keyframes hm-core-settle {
  from { opacity: 0; transform: translate(-50%, -50%) scale(.97); }
  to   { opacity: 1; transform: translate(-50%, -50%) scale(1); }
}
@keyframes hm-orbit-settle {
  from { opacity: 0; transform: rotate(var(--hm-rot, 0deg)) scale(.98); }
  to   { opacity: 1; transform: rotate(var(--hm-rot, 0deg)) scale(1); }
}
/* Connector lines draw from their left origin, which is where the previous
   stage of the journey sits. */
@keyframes hm-line-draw {
  from { opacity: 0; transform: rotate(var(--hm-rot, 0deg)) scaleX(0); }
  to   { opacity: 1; transform: rotate(var(--hm-rot, 0deg)) scaleX(1); }
}
@keyframes hm-stamp {
  from { opacity: 0; transform: scale(.64); }
  to   { opacity: 1; transform: scale(1); }
}
/* The checklist tick: the ring takes the single permitted overshoot and the
   glyph wipes in behind it, which reads as the check being drawn rather than
   appearing. Both are over inside a quarter second. */
@keyframes hm-tick-ring {
  from { transform: scale(.84); }
  to   { transform: scale(1); }
}
@keyframes hm-tick-draw {
  0%   { opacity: 0; clip-path: inset(0 100% 0 0); }
  40%  { opacity: 1; }
  100% { opacity: 1; clip-path: inset(0 0 0 0); }
}
/* A slow breath, never a blink. Both ends of the cycle are fully opaque and
   unscaled, so a run cut to a single frame still leaves the dot at rest. */
@keyframes hm-breathe {
  0%, 100% { opacity: 1; transform: scale(1); }
  50%      { opacity: .55; transform: scale(.86); }
}

/* ---- hero scene ------------------------------------------------------
   One submission's journey, told once: a response arrives, the line to the
   spam check draws, the check stamps, the line to delivery draws, delivery
   confirms. Then the illustration rests for the rest of the session.

   Timing is counted in beats of --motion-stagger so the whole scene retimes
   from one token. Sixteen beats plus a reveal is a shade under two seconds. */
.hm-scene { --hm-beat: var(--motion-stagger); }

.hm-scene .home-orbit {
  animation: hm-orbit-settle var(--motion-scene) var(--ease-entrance) backwards;
}
.hm-scene .orbit-a { --hm-rot: -14deg; }
.hm-scene .orbit-b { --hm-rot: 34deg; }

.hm-scene .home-flow-core {
  animation: hm-core-settle var(--motion-reveal) var(--ease-entrance) backwards;
  animation-delay: calc(var(--hm-beat) * 1);
}

.hm-scene .home-flow-card {
  animation: hm-drift-in var(--motion-reveal) var(--ease-entrance) backwards;
}
.hm-scene .card-a { --hm-rot: -4deg; --hm-dx: -10px; --hm-dy: -5px; animation-delay: calc(var(--hm-beat) * 3); }
.hm-scene .card-b { --hm-rot: 3deg;  --hm-dx: 11px;  --hm-dy: 4px;  animation-delay: calc(var(--hm-beat) * 9); }
.hm-scene .card-c { --hm-rot: 2deg;  --hm-dx: -7px;  --hm-dy: 9px;  animation-delay: calc(var(--hm-beat) * 16); }

.hm-scene .home-flow-line {
  animation: hm-line-draw calc(var(--motion-reveal) * .7) var(--ease-emphasis) backwards;
}
.hm-scene .line-a { --hm-rot: 29deg;  animation-delay: calc(var(--hm-beat) * 6); }
.hm-scene .line-b { --hm-rot: -30deg; animation-delay: calc(var(--hm-beat) * 13); }

.hm-scene .home-flow-label {
  animation: hm-rise calc(var(--motion-slow) * 1.6) var(--ease-entrance) backwards;
}
.hm-scene .flow-label-a { animation-delay: calc(var(--hm-beat) * 2); }
.hm-scene .flow-label-b { animation-delay: calc(var(--hm-beat) * 8); }
.hm-scene .flow-label-c { animation-delay: calc(var(--hm-beat) * 15); }

/* Each card's icon lands a beat after its card. The spam check is the only one
   on the spring curve -- it is the confirmation, and the overshoot is spent
   there rather than spread across all three. */
.hm-scene .flow-card-icon {
  animation: hm-stamp var(--motion-slow) var(--ease-entrance) backwards;
}
.hm-scene .card-a .flow-card-icon { animation-delay: calc(var(--hm-beat) * 4); }
.hm-scene .card-b .flow-card-icon { animation-delay: calc(var(--hm-beat) * 11); animation-timing-function: var(--ease-spring); }
.hm-scene .card-c .flow-card-icon { animation-delay: calc(var(--hm-beat) * 18); }

/* ---- onboarding checklist -------------------------------------------- */
.hm-list { --hm-beat: var(--motion-stagger); }
.hm-list .onboarding-item {
  animation: hm-rise calc(var(--motion-slow) * 1.6) var(--ease-entrance) backwards;
}
.hm-list .onboarding-item:nth-child(1) { animation-delay: calc(var(--hm-beat) * 2); }
.hm-list .onboarding-item:nth-child(2) { animation-delay: calc(var(--hm-beat) * 3); }
.hm-list .onboarding-item:nth-child(3) { animation-delay: calc(var(--hm-beat) * 4); }

/* Block, so the wipe clips a box the glyph actually fills. Nothing else about
   the mark changes: the grid centring above still places it. */
.hm-glyph { display: block; }

/* Only a completed step ticks, and it ticks after its row has settled. */
.hm-list .onboarding-item.complete .onboarding-mark {
  animation: hm-tick-ring var(--motion-slow) var(--ease-spring) backwards;
  animation-delay: calc(var(--hm-beat) * 6);
}
.hm-list .onboarding-item.complete .hm-glyph {
  animation: hm-tick-draw var(--motion-slow) var(--ease-out) backwards;
  animation-delay: calc(var(--hm-beat) * 6);
}
.hm-list .onboarding-item:nth-child(2).complete .onboarding-mark,
.hm-list .onboarding-item:nth-child(2).complete .hm-glyph {
  animation-delay: calc(var(--hm-beat) * 8);
}

/* ---- stat tiles ------------------------------------------------------
   The figures rise into place together with a beat between them. They are not
   counted up: see the note in the component below. */
.hm-stats { --hm-beat: var(--motion-stagger); }
.hm-stats .stat {
  animation: hm-rise calc(var(--motion-slow) * 2) var(--ease-entrance) backwards;
}
.hm-stats .stat:nth-child(1) { animation-delay: calc(var(--hm-beat) * 1); }
.hm-stats .stat:nth-child(2) { animation-delay: calc(var(--hm-beat) * 2); }
.hm-stats .stat:nth-child(3) { animation-delay: calc(var(--hm-beat) * 3); }

/* ---- status dots -----------------------------------------------------
   The one thing on this page that keeps moving. Slow enough to read as a pulse
   rather than a blink, and shallow enough to ignore. */
.hm-pulse {
  animation: hm-breathe calc(var(--motion-scene) * 3) var(--ease-in-out) infinite;
}

/* ---- reduced motion --------------------------------------------------
   The tokens above already collapse to 1ms, which stops the loop and makes the
   scene instant. This makes it total: animation: none drops the keyframes
   outright, so every element renders from the cascade -- fully opaque, at its
   own resting rotation, unclipped -- with no frame of motion at all. */
@media (prefers-reduced-motion: reduce) {
  .hm-scene .home-orbit,
  .hm-scene .home-flow-core,
  .hm-scene .home-flow-card,
  .hm-scene .home-flow-line,
  .hm-scene .home-flow-label,
  .hm-scene .flow-card-icon,
  .hm-list .onboarding-item,
  .hm-list .onboarding-item.complete .onboarding-mark,
  .hm-list .onboarding-item.complete .hm-glyph,
  .hm-stats .stat,
  .hm-pulse {
    animation: none !important;
  }
}
`;

export const HomePage: FC<{
  path: string;
  stats: DashboardStats;
  forms: FormWithStats[];
  recent: SubmissionWithContext[];
  toastMsg?: string;
  commands: { label: string; href: string; icon: string; keywords?: string }[];
  sparkline?: DashboardAnalytics | null;
  /** This deployment's public origin, so the starter snippet is copy-pasteable. */
  origin: string;
}> = ({ path, stats, forms, recent, toastMsg, commands, sparkline, origin }) => {
  const isNew = stats.form_count === 0 && recent.length === 0;

  return (
    <AppShell
      path={path}
      crumbs={[{ label: "Home" }]}
      toastMsg={toastMsg}
      formCount={stats.form_count}
      submissionCount={stats.submission_count}
      commands={commands}
    >
      <style>{raw(HOME_MOTION_CSS)}</style>

      <PageHead
        title="Home"
        sub="Manage your forms and recent submissions."
        actions={
          <Button variant="primary" href="/admin/forms?new=1">
            <IconPlus size={14} /> New form
          </Button>
        }
      />

      <section class="home-hero" aria-labelledby="home-hero-title">
        <div class="home-hero-copy">
          <h2 id="home-hero-title">Everything after submit, in one quiet place.</h2>
          <p>Collect responses, protect what arrives, and route the next action without adding another tool to your stack.</p>
          <div class="home-hero-actions">
            <a class="btn btn-primary" href="/admin/forms?new=1">Create a form</a>
            <a class="btn btn-ghost" href="/">Read the guide <span aria-hidden="true">↗</span></a>
          </div>
          <div class="home-hero-note"><span class="home-note-dot hm-pulse"></span> Spam filtered, delivered, and exportable any time</div>
        </div>
        <div class="home-hero-visual hm-scene" aria-hidden="true">
          <div class="home-orbit orbit-a"></div><div class="home-orbit orbit-b"></div>
          <div class="home-flow-label flow-label-a">capture</div>
          <div class="home-flow-label flow-label-b">protect</div>
          <div class="home-flow-label flow-label-c">deliver</div>
          <div class="home-flow-line line-a"></div><div class="home-flow-line line-b"></div>
          <div class="home-flow-core"><span class="logo-mark">↗</span><strong>formrelay</strong></div>
          <div class="home-flow-card card-a"><span class="flow-card-icon peach">↘</span><div><strong>New response</strong><small>arrived just now</small></div></div>
          <div class="home-flow-card card-b"><span class="flow-card-icon green">✓</span><div><strong>Protected</strong><small>spam checks passed</small></div></div>
          <div class="home-flow-card card-c"><span class="flow-card-icon blue">→</span><div><strong>Delivered</strong><small>notification queued</small></div></div>
        </div>
      </section>

      <section class="home-overview-grid" aria-label="Workspace overview">
        <div class="card home-onboarding-card">
          <div class="home-card-head"><div><h2>Make your first form live.</h2></div><span class="home-card-count">{isNew ? "0 / 3" : "1 / 3"}</span></div>
          <div class="onboarding-list hm-list">
            <a class={`onboarding-item ${stats.form_count > 0 ? "complete" : "current"}`} href="/admin/forms?new=1"><span class="onboarding-mark"><span class="hm-glyph">{stats.form_count > 0 ? "✓" : "1"}</span></span><span><strong>Create an endpoint</strong><small>{stats.form_count > 0 ? "Endpoint created" : "Give your form somewhere to land"}</small></span><span class="onboarding-arrow">→</span></a>
            <a class={`onboarding-item ${stats.submission_count > 0 ? "complete" : "current"}`} href="/admin/forms"><span class="onboarding-mark"><span class="hm-glyph">{stats.submission_count > 0 ? "✓" : "2"}</span></span><span><strong>Send a test submission</strong><small>{stats.submission_count > 0 ? "First response received" : "See the full response flow"}</small></span><span class="onboarding-arrow">→</span></a>
            <a class="onboarding-item" href="/admin/settings"><span class="onboarding-mark"><span class="hm-glyph">3</span></span><span><strong>Connect delivery</strong><small>Choose email or webhook notifications</small></span><span class="onboarding-arrow">→</span></a>
          </div>
        </div>
        <div class="card home-signals-card">
          <div class="home-card-head"><div><h2>Workspace status</h2></div><span class="signal-live"><i class="hm-pulse"></i> LIVE</span></div>
          <div class="signal-list">
            <div class="signal-row"><span class="signal-icon">⌂</span><span><strong>Form endpoint</strong><small>{stats.form_count > 0 ? "Ready to receive responses" : "Waiting for your first form"}</small></span><b class={stats.form_count > 0 ? "signal-good" : "signal-waiting"}>{stats.form_count > 0 ? "Ready" : "Start"}</b></div>
            <div class="signal-row"><span class="signal-icon">✦</span><span><strong>Protection layer</strong><small>Honeypot and rate limits enabled</small></span><b class="signal-good">On</b></div>
            <div class="signal-row"><span class="signal-icon">↗</span><span><strong>Delivery activity</strong><small>{stats.submission_count > 0 ? "Responses are moving through" : "No deliveries yet"}</small></span><b class="signal-waiting">{stats.submission_count > 0 ? "Active" : "Idle"}</b></div>
          </div>
        </div>
      </section>

      {isNew ? (
        <div class="empty" style="padding-top:80px">
          <div class="empty-icon"><IconForm size={20} /></div>
          <h3>Create your first form</h3>
          <p>
            Forms give any website a backend without writing server code. Point an HTML form at your
            endpoint and submissions land here.
          </p>
          <div class="empty-actions">
            <a class="btn btn-primary" href="/admin/forms?new=1"><IconPlus size={14} /> Create your first form</a>
          </div>
          <pre class="snippet mt24" style="text-align:left;display:inline-block">{`<form action="${origin}/f/YOUR-FORM-ID" method="POST">
  <input type="text" name="name">
  <input type="email" name="email">
  <button>Send</button>
</form>`}</pre>
        </div>
      ) : (
        <>
          <div class="stats">
            <StatBlock label="Forms" value={fmtNumber(stats.form_count)} />
            <StatBlock label="Submissions" value={fmtNumber(stats.submission_count)} />
            <StatBlock label="This month" value={fmtNumber(stats.month_count)} />
          </div>
          {sparkline ? <SparklineCard daily={sparkline.daily} /> : null}

          {forms.length ? (
            <>
              <div class="flex between mb8">
                <h2 class="section-title" style="margin-bottom:0">Recent forms</h2>
                <a class="link-btn" href="/admin/forms">View all →</a>
              </div>
              <div class="card mb16">
                <table class="tbl">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th class="num">Submissions</th>
                      <th style="width:140px">Last submission</th>
                      <th style="width:110px">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {forms.slice(0, 5).map((f) => (
                      <tr class="row rowlink-tr">
                        <td><a href={`/admin/forms/${f.id}`} class="cell-main truncate" style="display:block;max-width:260px">{f.name}</a></td>
                        <td class="num"><a href={`/admin/forms/${f.id}`}>{fmtNumber(f.submission_count)}</a></td>
                        <td><a href={`/admin/forms/${f.id}`} class="t2 nowrap" style="display:block">{relTime(f.last_submission_at)}</a></td>
                        <td><a href={`/admin/forms/${f.id}`} style="display:block"><StatusBadge status={f.archived ? "archived" : "active"} /></a></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}

          <div class="flex between mb8">
            <h2 class="section-title" style="margin-bottom:0">Recent submissions</h2>
            {recent.length ? <a class="link-btn" href="/admin/submissions">View all →</a> : null}
          </div>
          <div class="card">
            {recent.length ? (
              <SubmissionTable subs={recent} showForm />
            ) : (
              <p class="t2 small" style="padding:22px 14px">
                No submissions yet — send a test from one of your form endpoints ({recent[0] ? "" : "Submissions →"}).
              </p>
            )}
          </div>
        </>
      )}
    </AppShell>
  );
};

const SparklineCard: FC<{ daily: { date: string; count: number }[] }> = ({ daily }) => {
  const w = 300;
  const h = 40;
  const pad = 2;
  const max = Math.max(...daily.map((d) => d.count), 1);
  const points = daily
    .map((d, i) => {
      const x = (i / Math.max(1, daily.length - 1)) * (w - pad * 2) + pad;
      const y = h - pad - (d.count / max) * (h - pad * 2) - 2;
      return `${x},${y}`;
    })
    .join(" ");
  const areaPoints = `${pad},${h - pad} ${points} ${w - pad},${h - pad}`;
  return (
    <div class="card card-b mb16" style="padding:10px 14px">
      <div class="flex between mb8">
        <span class="small" style="font-weight:600">14-day trend</span>
        <span class="muted small">{daily[0]?.date.slice(5)} → {daily[daily.length - 1]?.date.slice(5)}</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label="14-day submission sparkline" style="display:block;max-width:100%">
        <polygon points={areaPoints} fill="var(--primary-subtle)" opacity="0.6" />
        <polyline points={points} fill="none" stroke="var(--primary)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        {daily.map((d, i) => {
          if (d.count === 0) return null;
          const x = (i / Math.max(1, daily.length - 1)) * (w - pad * 2) + pad;
          const y = h - pad - (d.count / max) * (h - pad * 2) - 2;
          return <circle cx={x} cy={y} r="1.6" fill="var(--primary)" />;
        })}
      </svg>
    </div>
  );
};
