import { TOKENS, FONT_FACES } from "./tokens";

/**
 * Application stylesheet.
 *
 * Everything below resolves to a token from `tokens.ts`. Two rules keep it coherent:
 * a component never invents a value, and structure comes from spacing and type before
 * it comes from a border or a card.
 */
export const CSS = FONT_FACES + TOKENS + String.raw`
/* ============================================================ base ========= */

*, *::before, *::after { box-sizing: border-box; }
html { height: 100%; -webkit-text-size-adjust: 100%; }

body {
  margin: 0;
  background:
    radial-gradient(900px 520px at 8% -8%, rgba(47, 111, 235, 0.10), transparent 64%),
    radial-gradient(760px 500px at 96% 0%, rgba(167, 139, 250, 0.08), transparent 62%),
    var(--background);
  color: var(--foreground);
  font-family: var(--font-ui);
  font-size: var(--text-body);
  line-height: var(--leading-body);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  font-variant-numeric: tabular-nums;
  overflow-x: hidden;
}

a { color: inherit; text-decoration: none; }
p { margin: 0; }
h1, h2, h3, h4 { margin: 0; font-weight: var(--weight-semibold); letter-spacing: var(--tracking-snug); }
img, svg, video { max-width: 100%; }
::selection { background: var(--primary-subtle); }

hr.divider { border: 0; border-top: 1px solid var(--border); margin: var(--space-5) 0; }

/* One focus treatment everywhere. Keyboard users get a clear ring; pointer users
   never see it.

   The ring grows in rather than snapping on. This is a keyframe and not a transition
   on purpose: a transition declared here would replace the element's own transition
   list (background, transform) for as long as it held focus. */
:focus { outline: none; }
:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
  border-radius: var(--radius-sm);
  position: relative;
  z-index: 1;
  animation: frFocusIn var(--motion-fast) var(--ease-out);
}
@keyframes frFocusIn { from { box-shadow: 0 0 0 0 var(--primary-ring); } }

.sr-only {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: calc(var(--space-1) * -1);
  overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}

/* ============================================================ type ========= */

.t-display { font-size: var(--text-display); line-height: var(--leading-display); font-weight: var(--weight-bold); letter-spacing: var(--tracking-tight); }
.t-h1 { font-size: var(--text-h1); line-height: var(--leading-h1); font-weight: var(--weight-semibold); letter-spacing: var(--tracking-tight); }
.t-h2 { font-size: var(--text-h2); line-height: var(--leading-h2); font-weight: var(--weight-semibold); letter-spacing: var(--tracking-snug); }
.t-h3 { font-size: var(--text-h3); line-height: var(--leading-h3); font-weight: var(--weight-semibold); }
.t-body { font-size: var(--text-body); line-height: var(--leading-body); }
.t-label { font-size: var(--text-label); line-height: var(--leading-label); font-weight: var(--weight-medium); }
.t-meta { font-size: var(--text-meta); line-height: var(--leading-meta); }

.small { font-size: var(--text-body-sm); line-height: var(--leading-body-sm); }
.large { font-size: var(--text-h3); line-height: var(--leading-h3); }
.muted { color: var(--muted-foreground); }
.t2 { color: var(--muted-foreground); }
.mono { font-family: var(--font-mono); font-size: var(--text-body-sm); font-variant-ligatures: none; }
.nowrap { white-space: nowrap; }
.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.num { text-align: right; font-variant-numeric: tabular-nums; }

/* ======================================================== utilities ======== */
/* A small, closed set so pages stop reaching for inline styles. */

.flex { display: flex; align-items: center; }
.between { justify-content: space-between; }
.wrap { flex-wrap: wrap; }
.col { display: flex; flex-direction: column; }
.grow { flex: 1; min-width: 0; }

.gap4 { gap: var(--space-1); }
.gap6 { gap: var(--space-1); }
.gap8 { gap: var(--space-2); }
.gap12 { gap: var(--space-3); }
.gap16 { gap: var(--space-4); }

.mt4 { margin-top: var(--space-1); }
.mt8 { margin-top: var(--space-2); }
.mt12 { margin-top: var(--space-3); }
.mt16 { margin-top: var(--space-4); }
.mt24 { margin-top: var(--space-6); }
.mb8 { margin-bottom: var(--space-2); }
.mb16 { margin-bottom: var(--space-4); }
.mb24 { margin-bottom: var(--space-6); }

.w-prose { max-width: 680px; }
.w-form { max-width: 560px; }
.w-wide { max-width: 880px; }

/* Vertical rhythm without per-child margins. */
.stack > * + * { margin-top: var(--space-3); }
.stack-lg > * + * { margin-top: var(--space-6); }

/* ============================================================ shell ======== */

.shell { display: flex; min-height: 100vh; }
.main-col { flex: 1; min-width: 0; display: flex; flex-direction: column; }

.page {
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: var(--space-8) var(--page-gutter) var(--space-16);
  animation: pageIn var(--motion-slow) var(--ease-entrance) backwards;
}
.page.page-wide { max-width: var(--page-max-wide); }

/* ---- first-paint stagger ----------------------------------------------
   Content is visible by default. The entrance exists only once the client script
   has marked the document and tagged the participating elements, so a page with
   JS switched off is never left blank waiting for an animation that cannot run.
   The per-element delay is a custom property the script sets; the rule that
   consumes it ships with the script, next to the code that writes it.

   Longhands, not the animation shorthand: the shorthand would reset animation-delay
   to zero here and outrank the lower-specificity rule that supplies it. */
html.motion-ready .fr-stg {
  animation-name: frRise;
  animation-duration: var(--motion-reveal);
  animation-timing-function: var(--ease-entrance);
  animation-fill-mode: backwards;
}
@keyframes frRise {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Navigation is a full page load here, so the gap between a click and the next
   paint is the one moment the user is genuinely waiting. A hairline at the top of
   the viewport says the click landed. */
.route-progress {
  position: fixed; top: 0; left: 0; right: 0; height: 2px; z-index: 200;
  pointer-events: none; overflow: hidden;
  opacity: 0; transition: opacity var(--motion-fast) var(--ease);
}
.route-progress.on { opacity: 1; }
.route-progress::after {
  content: ""; position: absolute; inset: 0;
  background: linear-gradient(90deg, transparent, var(--primary), transparent);
  animation: shimmer calc(var(--motion-scene) * 1.2) linear infinite;
}

/* ---- sidebar ---- */
.sidebar {
  width: var(--sidebar-width); flex-shrink: 0;
  background: color-mix(in srgb, var(--surface-subtle) 82%, transparent);
  border-right: 1px solid var(--glass-border);
  backdrop-filter: blur(24px) saturate(140%);
  -webkit-backdrop-filter: blur(24px) saturate(140%);
  display: flex; flex-direction: column;
  position: sticky; top: 0; height: 100vh;
  overflow: hidden;
}
.shell.rail .sidebar { width: 56px; }
.shell.rail .wordmark, .shell.rail .brand-lockup, .shell.rail .sitem-label, .shell.rail .nav-label, .shell.rail .side-foot .label { display: none; }

.side-head { display: flex; align-items: center; gap: var(--space-2); padding: var(--space-3) var(--space-3) var(--space-2); min-height: var(--topbar-height); }
.logo-mark {
  width: 22px; height: 22px; border-radius: var(--radius-sm);
  background: var(--foreground); color: var(--background);
  display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.wordmark { font-size: var(--text-body); font-weight: var(--weight-semibold); letter-spacing: var(--tracking-snug); white-space: nowrap; }
.brand-lockup { display: block; width: auto; height: 30px; max-width: 148px; object-fit: contain; object-position: left center; }
.brand-lockup-admin { height: 30px; max-width: 148px; }

.nav { position: relative; flex: 1; overflow-y: auto; padding: var(--space-1) var(--space-2) var(--space-3); }

/* The active item is a pill that slides between rows instead of being repainted in
   place. The script owns its geometry (left/width/height are measured, never
   animated); only transform and opacity move. It follows the pointer while the nav
   is hovered and returns to the current page on the way out. */
.nav-indicator {
  position: absolute; top: 0; left: 0; width: 0; height: 0; z-index: 0;
  border-radius: 10px; background: var(--muted-hover); pointer-events: none;
  opacity: 0;
  transition: transform var(--motion-slow) var(--ease-emphasis),
              opacity var(--motion) var(--ease);
}
.nav-indicator::before {
  content: ""; position: absolute; inset: 0; border-radius: inherit;
  background: var(--primary-subtle); box-shadow: inset 3px 0 var(--primary);
  transition: opacity var(--motion) var(--ease);
}
.nav-indicator.on { opacity: 1; }
/* Parked over a row that is not the current page: drop the accent, keep the pill. */
.nav-indicator.preview::before { opacity: 0; }
/* Once the pill is live it owns both the active fill and the hover fill, or the two
   stack up and the row reads twice as heavy. */
.nav.has-indicator .sitem.active { background: transparent; box-shadow: none; }
.nav.has-indicator .sitem:hover { background: transparent; }
.nav-label {
  font-size: var(--text-label); line-height: var(--leading-label);
  font-weight: var(--weight-medium); color: var(--subtle-foreground);
  padding: var(--space-4) var(--space-2) var(--space-1); white-space: nowrap;
}
.sitem {
  /* Positioned so the row paints above the sliding indicator behind it. */
  position: relative; z-index: 1;
  display: flex; align-items: center; gap: var(--space-2);
  height: var(--control-sm); padding: 0 var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--muted-foreground);
  font-size: var(--text-body); font-weight: var(--weight-medium);
  cursor: pointer; white-space: nowrap;
  transition: background var(--motion-fast) var(--ease),
              color var(--motion-fast) var(--ease),
              transform var(--motion-fast) var(--ease-out);
}
.sitem:hover { background: var(--muted); color: var(--foreground); }
.sitem:active { background: var(--muted-hover); transform: scale(0.98); }
.sitem.active { background: var(--muted-hover); color: var(--foreground); }
.sitem svg { flex-shrink: 0; opacity: 0.7; }
.sitem.active svg { opacity: 1; }
.sitem .count { margin-left: auto; font-size: var(--text-meta); color: var(--subtle-foreground); }

.side-foot { border-top: 1px solid var(--border-subtle); padding: var(--space-2); }
.side-user { display: flex; align-items: center; gap: var(--space-2); padding: 6px var(--space-2); border-radius: var(--radius-sm); color: var(--muted-foreground); font-size: var(--text-body-sm); }
.avatar {
  width: 22px; height: 22px; border-radius: var(--radius-full);
  background: var(--primary); color: var(--primary-foreground);
  font-size: var(--text-meta); font-weight: var(--weight-semibold);
  display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
}

/* ---- topbar ---- */
.topbar {
  height: var(--topbar-height); display: flex; align-items: center; gap: var(--space-2);
  padding: 0 var(--space-3); position: sticky; top: 0; z-index: 30;
  background: color-mix(in srgb, var(--background) 70%, transparent);
  backdrop-filter: blur(22px) saturate(145%);
  -webkit-backdrop-filter: blur(22px) saturate(145%);
  border-bottom: 1px solid color-mix(in srgb, var(--glass-border) 70%, transparent);
}
.topbar.bordered { border-bottom-color: var(--border-subtle); }
.crumbs { display: flex; align-items: center; gap: var(--space-1); font-size: var(--text-body-sm); min-width: 0; }
.crumbs .crumb { color: var(--muted-foreground); }
.crumbs a.crumb:hover { color: var(--foreground); }
.crumbs .crumb.current { color: var(--foreground); font-weight: var(--weight-medium); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.crumbs .sep { color: var(--subtle-foreground); }
.topbar-right { margin-left: auto; display: flex; align-items: center; gap: var(--space-2); }

.searchbtn {
  display: flex; align-items: center; gap: var(--space-2);
  height: var(--control-sm); padding: 0 var(--space-2); min-width: 200px;
  border: 1px solid var(--border); border-radius: var(--radius-md);
  background: var(--surface); color: var(--subtle-foreground);
  font-family: inherit; font-size: var(--text-body-sm);
  cursor: pointer; text-align: left;
  transition: border-color var(--motion-fast) var(--ease),
              background var(--motion-fast) var(--ease),
              transform var(--motion-fast) var(--ease-out);
}
.searchbtn:hover { border-color: var(--border-strong); background: var(--surface-subtle); }
.searchbtn:active { transform: scale(0.985); }
.searchbtn kbd { margin-left: auto; }
kbd {
  font-family: var(--font-ui); font-size: var(--text-meta); color: var(--subtle-foreground);
  border: 1px solid var(--border); border-radius: var(--radius-sm);
  padding: var(--space-1) var(--space-2); background: var(--surface-subtle);
}

/* ---- mobile drawer ---- */
.menu-toggle { display: none; }
.backdrop { display: none; }
@media (max-width: 900px) {
  .sidebar {
    position: fixed; left: 0; top: 0; z-index: 60;
    transform: translateX(-100%);
    transition: transform var(--motion-slow) var(--ease-out);
    box-shadow: var(--shadow-lg); width: 264px !important;
  }
  body.drawer-open .sidebar { transform: translateX(0); }
  body.drawer-open .backdrop {
    display: block; position: fixed; inset: 0; z-index: 50;
    background: rgba(16, 16, 16, 0.4); animation: fadeIn var(--motion) var(--ease);
  }
  .menu-toggle { display: inline-flex; }
  .searchbtn { min-width: 0; }
  .searchbtn .search-hint { display: none; }
  .page { padding-top: var(--space-6); padding-bottom: var(--space-12); }
}
@media (min-width: 901px) { .drawer-only { display: none !important; } }

/* ====================================================== page header ======== */

.page-head {
  display: flex; align-items: flex-start; justify-content: space-between;
  gap: var(--space-4); margin: 0 0 var(--space-6);
}
.page-head h1 {
  font-size: var(--text-display); line-height: var(--leading-display);
  font-weight: var(--weight-bold); letter-spacing: var(--tracking-tight);
  min-width: 0; overflow-wrap: break-word;
}
.page-head .sub { color: var(--muted-foreground); font-size: var(--text-body); margin-top: var(--space-1); max-width: 68ch; }
.page-actions { display: flex; gap: var(--space-2); align-items: center; flex-shrink: 0; }

.section-title {
  font-size: var(--text-h2); line-height: var(--leading-h2);
  font-weight: var(--weight-semibold); letter-spacing: var(--tracking-snug);
  margin: var(--space-8) 0 var(--space-3);
}
.section-title:first-child { margin-top: 0; }

@media (max-width: 600px) {
  .page-head { flex-direction: column; gap: var(--space-3); }
  .page-actions { width: 100%; }
  .page-actions .btn { flex: 1; }
}

/* ========================================================== buttons ======== */

.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: var(--space-1);
  height: var(--control-md); padding: 0 var(--space-3);
  border-radius: var(--radius-md); border: 1px solid transparent;
  font-family: inherit; font-size: var(--text-body-sm); font-weight: var(--weight-medium);
  cursor: pointer; white-space: nowrap; text-decoration: none;
  transition: background var(--motion-fast) var(--ease),
              border-color var(--motion-fast) var(--ease),
              color var(--motion-fast) var(--ease),
              box-shadow var(--motion) var(--ease),
              transform var(--motion-fast) var(--ease-out);
  will-change: transform;
}
/* A real press. Subtle, because this happens hundreds of times a session. */
.btn:active { transform: scale(0.97); }
/* The copy confirmation is a once-per-action moment, so it gets the overshoot the
   press deliberately does not. */
.btn.copy-btn-done { animation: frConfirmPop var(--motion-slow) var(--ease-spring); }
@keyframes frConfirmPop { from { transform: scale(0.92); } }

.btn-primary { background: linear-gradient(135deg, var(--primary), color-mix(in srgb, var(--primary) 76%, #7c5cff)); color: var(--primary-foreground); box-shadow: 0 5px 14px color-mix(in srgb, var(--primary) 22%, transparent); }
.btn-primary:hover { background: linear-gradient(135deg, var(--primary-hover), color-mix(in srgb, var(--primary-hover) 76%, #7c5cff)); transform: translateY(-1px); box-shadow: 0 8px 20px color-mix(in srgb, var(--primary) 26%, transparent); }
/* :hover and :active are equally specific, so the pressed state has to restate the
   transform or the hover lift wins while the button is held down. */
.btn-primary:active { background: var(--primary-active); transform: scale(0.97); box-shadow: 0 2px 8px color-mix(in srgb, var(--primary) 20%, transparent); }

.btn-secondary { background: var(--surface); border-color: var(--border-strong); color: var(--foreground); }
.btn-secondary:hover { background: var(--surface-subtle); }
.btn-secondary:active { background: var(--muted); }

.btn-tertiary { background: var(--muted); color: var(--foreground); }
.btn-tertiary:hover { background: var(--muted-hover); }

.btn-ghost { background: transparent; color: var(--muted-foreground); }
.btn-ghost:hover { background: var(--muted); color: var(--foreground); }

.btn-danger { background: transparent; color: var(--danger-foreground); }
.btn-danger:hover { background: var(--danger-subtle); }
.btn-danger-solid { background: var(--danger); color: #fff; }
.btn-danger-solid:hover { background: var(--danger-hover); }

.btn:disabled, .btn[aria-disabled="true"] { opacity: 0.5; cursor: not-allowed; pointer-events: none; }
.btn-sm { height: var(--control-sm); padding: 0 var(--space-2); font-size: var(--text-body-sm); }
.btn-lg { height: var(--control-lg); padding: 0 var(--space-4); font-size: var(--text-body); }

/* Loading: the label stays put so the button does not resize mid-action. */
.btn.is-loading { color: transparent !important; pointer-events: none; position: relative; }
.btn.is-loading::after {
  content: ""; position: absolute; width: 14px; height: 14px;
  border: 2px solid currentColor; border-top-color: transparent; border-radius: var(--radius-full);
  color: var(--primary-foreground);
  animation: spin var(--motion-reveal) linear infinite;
}
.btn-secondary.is-loading::after, .btn-ghost.is-loading::after, .btn-tertiary.is-loading::after { color: var(--foreground); }
@keyframes spin { to { transform: rotate(360deg); } }

.icon-btn {
  width: var(--control-sm); height: var(--control-sm); padding: 0;
  border: none; background: transparent; border-radius: var(--radius-sm);
  color: var(--muted-foreground); cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center;
  transition: background var(--motion-fast) var(--ease),
              color var(--motion-fast) var(--ease),
              transform var(--motion-fast) var(--ease-out);
}
.icon-btn:hover { background: var(--muted); color: var(--foreground); }
.icon-btn:active { transform: scale(0.92); }
.icon-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.link-btn {
  background: none; border: none; padding: 0; font: inherit;
  font-size: var(--text-body-sm); color: var(--primary); cursor: pointer;
  transition: transform var(--motion-fast) var(--ease-out);
}
.link-btn:active { transform: scale(0.97); }
.link-btn:hover { text-decoration: underline; }

/* Touch targets stay finger-sized on coarse pointers. */
@media (pointer: coarse) {
  .btn, .icon-btn { min-height: 40px; }
  .btn-sm { min-height: 36px; }
}

/* =========================================================== inputs ======== */

.input, .select, .textarea {
  width: 100%; height: var(--control-lg); padding: 0 var(--space-3);
  border: 1px solid var(--border-strong); border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--surface) 86%, transparent); color: var(--foreground);
  font-family: inherit; font-size: var(--text-body); line-height: var(--leading-body);
  transition: border-color var(--motion-fast) var(--ease), box-shadow var(--motion-fast) var(--ease), transform var(--motion-fast) var(--ease), background var(--motion-fast) var(--ease);
}
.textarea { height: auto; min-height: 84px; padding: var(--space-2) var(--space-3); resize: vertical; }
.select {
  appearance: none; padding-right: var(--space-8); cursor: pointer;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: right var(--space-3) center;
}
.input:hover, .select:hover, .textarea:hover { border-color: var(--muted-foreground); }
.input:focus, .select:focus, .textarea:focus {
  outline: none; border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-subtle);
  background: var(--surface-raised);
  transform: translateY(-1px);
}
.input::placeholder, .textarea::placeholder { color: var(--subtle-foreground); }
.input:disabled, .select:disabled, .textarea:disabled {
  background: var(--surface-subtle); color: var(--muted-foreground);
  cursor: not-allowed; border-color: var(--border);
}
.input[aria-invalid="true"], .textarea[aria-invalid="true"], .select[aria-invalid="true"], .input-error {
  border-color: var(--danger);
}
.input[aria-invalid="true"]:focus, .input-error:focus { box-shadow: 0 0 0 3px var(--danger-subtle); }

.field { margin-bottom: var(--space-4); }
.field > label {
  display: block; font-size: var(--text-label); line-height: var(--leading-label);
  font-weight: var(--weight-medium); color: var(--foreground); margin-bottom: 6px;
}
.field .hint { font-size: var(--text-caption); color: var(--muted-foreground); margin-top: 6px; }
.field-error { font-size: var(--text-caption); color: var(--danger-foreground); margin-top: 6px; display: flex; align-items: center; gap: var(--space-1); }

.input-search { padding-left: var(--space-8);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='m20 20-3.5-3.5'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: left var(--space-3) center;
}

.checkbox-row { display: flex; align-items: flex-start; gap: var(--space-2); font-size: var(--text-body); cursor: pointer; }
.checkbox-row input { width: 16px; height: 16px; margin: var(--space-1) 0 0; accent-color: var(--primary); cursor: pointer; flex-shrink: 0; }
.checkstack { display: flex; flex-direction: column; gap: var(--space-2); }

/* Switch: a checkbox that reads as a toggle. */
.switch { position: relative; display: inline-flex; align-items: center; gap: var(--space-2); cursor: pointer; font-size: var(--text-body); }
.switch input { position: absolute; opacity: 0; width: 0; height: 0; }
.switch .track {
  width: 34px; height: 20px; border-radius: var(--radius-full);
  background: var(--border-strong); position: relative; flex-shrink: 0;
  transition: background var(--motion) var(--ease);
}
.switch .track::after {
  content: ""; position: absolute; top: 2px; left: 2px;
  width: 16px; height: 16px; border-radius: var(--radius-full);
  background: #fff; box-shadow: var(--shadow-xs);
  transition: transform var(--motion) var(--ease);
}
.switch input:checked + .track { background: var(--primary); }
.switch input:checked + .track::after { transform: translateX(14px); }
.switch input:focus-visible + .track { box-shadow: var(--focus-ring); }

/* =========================================================== tables ======== */

/* Full-bleed horizontal scroll for wide tables. The right-edge mask appears only while
   there is more table to reach, so the affordance is honest. */
.tbl-scroll {
  overflow-x: auto;
  margin: 0 calc(var(--page-gutter) * -1);
  padding: 0 var(--page-gutter);
  scrollbar-width: thin;
  -webkit-overflow-scrolling: touch;
  mask-image: linear-gradient(to right, #000 calc(100% - 24px), transparent 100%);
  mask-composite: exclude;
}
/* A table that fits needs no mask; scroll-timeline is not broadly supported, so this
   uses the simpler heuristic of only masking on narrow viewports where scroll is likely. */
@media (min-width: 901px) { .tbl-scroll { mask-image: none; } }
table.tbl { width: 100%; border-collapse: collapse; }
.tbl th {
  text-align: left; font-size: var(--text-label); font-weight: var(--weight-medium);
  color: var(--muted-foreground); padding: var(--space-2);
  border-bottom: 1px solid var(--border); white-space: nowrap;
  position: sticky; top: 0; background: var(--background); z-index: 5;
}
/* .tbl th is more specific than .num, so a numeric header needs its own rule or it
   sits left while its column sits right. */
.tbl th.num { text-align: right; }
.tbl th.sortable { cursor: pointer; user-select: none; }
.tbl th.sortable:hover { color: var(--foreground); }
.tbl th .sort-arrow { opacity: 0; margin-left: var(--space-1); font-size: 9px; }
.tbl th.sorted .sort-arrow { opacity: 1; }
.tbl td { padding: var(--space-2); border-bottom: 1px solid var(--border-subtle); font-size: var(--text-body); vertical-align: middle; }
.tbl tbody tr { transition: background var(--motion-fast) var(--ease); }
.tbl tbody tr.row:hover { background: var(--muted); }
.cell-main { font-weight: var(--weight-medium); color: var(--foreground); }
.cell-sub { font-size: var(--text-caption); color: var(--muted-foreground); margin-top: 1px; }
tr.rowlink-tr { cursor: pointer; }
tr.rowlink-tr td, tr.rowlink-tr td a { position: relative; }
tr.rowlink-tr td:first-child a::after { content: ""; position: absolute; inset: 0; }

.rowmenu { position: relative; }
.rowmenu summary { list-style: none; display: inline-flex; opacity: 0; transition: opacity var(--motion-fast) var(--ease); }
tr:hover .rowmenu summary, .rowmenu summary:focus-visible, .rowmenu[open] summary { opacity: 1; }
.rowmenu summary::-webkit-details-marker { display: none; }
/* Pointer devices reveal row actions on hover; touch devices have no hover, so show them. */
@media (pointer: coarse) { .rowmenu summary { opacity: 1; } }

/* ========================================================== badges ========= */

.badge {
  display: inline-flex; align-items: center; gap: var(--space-1);
  font-size: var(--text-meta); font-weight: var(--weight-medium); line-height: 1;
  padding: 3px var(--space-2); border-radius: var(--radius-full); white-space: nowrap;
}
.badge-neutral { background: var(--muted); color: var(--muted-foreground); }
.badge-success { background: var(--success-subtle); color: var(--success-foreground); }
.badge-warning { background: var(--warning-subtle); color: var(--warning-foreground); }
.badge-danger { background: var(--danger-subtle); color: var(--danger-foreground); }
.badge-accent { background: var(--primary-subtle); color: var(--primary); }
.dot { width: 6px; height: 6px; border-radius: var(--radius-full); background: currentColor; }

/* ============================================================ tabs ========= */

.tabs {
  display: flex; gap: var(--space-1); border-bottom: 1px solid var(--border);
  margin-bottom: var(--space-5); overflow-x: auto; scrollbar-width: none;
}
.tabs::-webkit-scrollbar { display: none; }
.tab {
  position: relative; padding: var(--space-2) var(--space-3);
  font-size: var(--text-body-sm); font-weight: var(--weight-medium);
  color: var(--muted-foreground); white-space: nowrap;
  border-radius: var(--radius-sm) var(--radius-sm) 0 0;
  transition: color var(--motion-fast) var(--ease),
              background var(--motion-fast) var(--ease),
              transform var(--motion-fast) var(--ease-out);
}
.tab:hover { color: var(--foreground); background: var(--muted); }
.tab:active { transform: scale(0.98); }
.tab.active { color: var(--foreground); }
.tab.active::after {
  content: ""; position: absolute; left: var(--space-2); right: var(--space-2); bottom: -1px;
  height: 2px; background: var(--foreground); border-radius: 2px 2px 0 0;
  /* The underline wipes in from the leading edge rather than appearing whole. */
  transform-origin: left center;
  animation: frUnderline var(--motion) var(--ease-emphasis) backwards;
}
@keyframes frUnderline { from { transform: scaleX(0); } to { transform: scaleX(1); } }
.tab .badge { margin-left: 6px; }

/* =========================================================== stats ========= */

.stats { display: flex; gap: var(--space-10); flex-wrap: wrap; padding: 0 0 var(--space-6); }
.stat { min-width: 0; }
.stat-v { font-size: var(--text-display); line-height: var(--leading-display); font-weight: var(--weight-semibold); letter-spacing: var(--tracking-tight); }
.stat-l { font-size: var(--text-caption); color: var(--muted-foreground); margin-top: 2px; }
@media (max-width: 600px) { .stats { gap: var(--space-6); } }

/* ====================================================== cards / lists ====== */
/* Cards group things that belong together. Most content does not need one. */

.card {
  background: linear-gradient(145deg, color-mix(in srgb, var(--surface-raised) 78%, transparent), color-mix(in srgb, var(--surface) 84%, transparent));
  border: 1px solid var(--glass-border); border-radius: 14px;
  box-shadow: var(--shadow-sm), inset 0 1px 0 var(--glass-highlight);
  backdrop-filter: blur(18px) saturate(125%);
  -webkit-backdrop-filter: blur(18px) saturate(125%);
  transition: border-color var(--motion) var(--ease), box-shadow var(--motion) var(--ease), transform var(--motion) var(--ease);
}
.card:hover { border-color: color-mix(in srgb, var(--primary) 20%, var(--glass-border)); box-shadow: var(--shadow-md), inset 0 1px 0 var(--glass-highlight); }
.card-h {
  display: flex; align-items: center; justify-content: space-between; gap: var(--space-3);
  padding: var(--space-3); border-bottom: 1px solid var(--border-subtle);
  font-size: var(--text-body); font-weight: var(--weight-semibold);
}
.card-b { padding: var(--space-4); }
.list-item {
  display: flex; align-items: center; gap: var(--space-3);
  padding: var(--space-3); border-bottom: 1px solid var(--border-subtle);
  font-size: var(--text-body);
  transition: background var(--motion-fast) var(--ease),
              transform var(--motion-fast) var(--ease-out);
}
.list-item:last-child { border-bottom: none; }

.callout {
  border: 1px solid var(--border); border-radius: var(--radius-md);
  background: var(--surface-subtle); padding: var(--space-3);
  font-size: var(--text-body-sm); color: var(--muted-foreground);
}

/* ======================================================== form builder ===== */
/* The builder is a tool surface, not a stack of unrelated settings cards. Keep
   the palette and controls in a calm rail, and give the form canvas the visual
   weight of the page. */
.builder-screen {
  position: relative;
  isolation: isolate;
  margin: calc(var(--space-3) * -1);
  padding: var(--space-3);
  border: 1px solid rgba(255,255,255,.62);
  border-radius: 26px;
  overflow: hidden;
  background: linear-gradient(135deg, rgba(255,255,255,.22), rgba(225,233,255,.13));
  box-shadow: inset 0 1px 0 rgba(255,255,255,.72), 0 22px 70px rgba(65, 82, 132, .06);
}
.builder-screen::before, .builder-screen::after {
  content: "";
  position: absolute;
  z-index: -1;
  pointer-events: none;
  border-radius: var(--radius-full);
  filter: blur(58px);
  opacity: .82;
  transform: translate3d(0, 0, 0);
  animation: builderDrift 18s var(--ease-in-out) infinite alternate;
}
.builder-screen::before {
  width: 360px; height: 260px; top: -110px; left: 12%;
  background: radial-gradient(circle at 35% 40%, rgba(91, 133, 255, .46), rgba(172, 112, 255, .27) 52%, transparent 74%);
}
.builder-screen::after {
  width: 420px; height: 320px; top: 250px; right: -130px;
  background: radial-gradient(circle at 50% 40%, rgba(246, 151, 211, .34), rgba(85, 201, 255, .28) 54%, transparent 76%);
  animation-delay: -7s;
}
.builder-screen .page-head { position: relative; z-index: 1; }
.builder-screen .page-head h1 { text-shadow: 0 1px 0 rgba(255,255,255,.62); }
.builder-layout {
  display: grid;
  grid-template-columns: minmax(264px, 304px) minmax(0, 1fr);
  gap: var(--space-5);
  align-items: start;
}
.builder-rail, .builder-stage { min-width: 0; }
.builder-rail { display: flex; flex-direction: column; }
.builder-panel {
  overflow: hidden;
  background: linear-gradient(145deg, rgba(255,255,255,.72), rgba(247,249,255,.44));
  border-color: rgba(255,255,255,.74);
  box-shadow: 0 18px 48px rgba(46, 62, 99, .09), inset 0 1px 0 rgba(255,255,255,.92);
  backdrop-filter: blur(28px) saturate(155%);
  -webkit-backdrop-filter: blur(28px) saturate(155%);
}
.builder-panel-h {
  min-height: 52px;
  padding: 0 var(--space-4);
  background: linear-gradient(135deg, rgba(255,255,255,.54), rgba(226,234,255,.28));
  border-bottom-color: rgba(255,255,255,.65);
}
.builder-panel-kicker, .builder-eyebrow {
  color: var(--subtle-foreground);
  font-size: var(--text-meta);
  font-weight: var(--weight-semibold);
  letter-spacing: .08em;
  text-transform: uppercase;
}
.palette-group { margin-bottom: var(--space-4); }
.palette-group:last-child { margin-bottom: 0; }
.palette-label {
  color: var(--subtle-foreground);
  font-size: var(--text-meta);
  font-weight: var(--weight-semibold);
  letter-spacing: .08em;
  text-transform: uppercase;
  margin: var(--space-1) 0 var(--space-2);
}
/* The hover nudge used to animate padding, which reflows the whole rail on every
   pointer move. Same read, done on the compositor. */
.palette-item {
  min-height: 42px;
  padding: var(--space-1) 0;
  border-bottom: 1px solid var(--border-subtle);
  transition: transform var(--motion-fast) var(--ease-out), background var(--motion-fast) var(--ease);
}
.palette-item:last-child { border-bottom: 0; }
.palette-item:hover { transform: translateX(3px); background: color-mix(in srgb, var(--primary-subtle) 28%, transparent); border-radius: var(--radius-sm); }
.palette-item:active { transform: translateX(3px) scale(0.99); }
.palette-add { min-width: 52px; }
.builder-actions { flex-wrap: wrap; justify-content: flex-end; }
.builder-canvas-card {
  overflow: hidden;
  min-height: 540px;
  border-radius: 22px;
  background: linear-gradient(145deg, rgba(255,255,255,.76), rgba(242,246,255,.48));
  border-color: rgba(255,255,255,.8);
  box-shadow: 0 24px 70px rgba(55, 69, 108, .13), inset 0 1px 0 rgba(255,255,255,.95);
  backdrop-filter: blur(30px) saturate(160%);
  -webkit-backdrop-filter: blur(30px) saturate(160%);
}
.builder-canvas-head {
  min-height: 70px;
  padding: var(--space-4) var(--space-5);
  background:
    radial-gradient(360px 100px at 12% 0%, rgba(111, 145, 255, .23), transparent 75%),
    linear-gradient(135deg, rgba(255,255,255,.68), rgba(234,240,255,.36));
  border-bottom-color: rgba(255,255,255,.76);
}
.builder-canvas-head > div { display: grid; gap: var(--space-1); }
.builder-canvas {
  min-height: 470px;
  padding: var(--space-5);
  background:
    linear-gradient(rgba(116, 139, 190, .055) 1px, transparent 1px),
    linear-gradient(90deg, rgba(116, 139, 190, .055) 1px, transparent 1px),
    radial-gradient(520px 260px at 50% 0%, rgba(255,255,255,.52), transparent 78%);
  background-size: 28px 28px, 28px 28px, auto;
}
.builder-empty {
  min-height: 390px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: var(--space-8);
  border: 1px dashed color-mix(in srgb, var(--primary) 28%, var(--border-strong));
  border-radius: 20px;
  background:
    radial-gradient(420px 180px at 50% 0%, rgba(147, 169, 255, .20), transparent 72%),
    rgba(255,255,255,.30);
  backdrop-filter: blur(16px) saturate(130%);
  -webkit-backdrop-filter: blur(16px) saturate(130%);
}
.builder-empty-mark {
  width: 44px; height: 44px; display: grid; place-items: center;
  margin-bottom: var(--space-4); border-radius: 15px;
  color: var(--primary-foreground); background: linear-gradient(135deg, var(--primary), #8b72ff);
  box-shadow: 0 10px 26px color-mix(in srgb, var(--primary) 24%, transparent);
  font-size: 22px;
}
.builder-empty h3 { margin-bottom: var(--space-2); font-size: var(--text-h2); }
.builder-empty p { max-width: 38ch; color: var(--muted-foreground); font-size: var(--text-body-sm); line-height: 1.65; }
.builder-empty-hint { display: flex; align-items: center; gap: 7px; margin-top: var(--space-5); color: var(--subtle-foreground); font-size: var(--text-caption); }
.builder-empty-hint .dot { width: 6px; height: 6px; background: var(--success); }
.builder-endpoint .card-b { padding: var(--space-4) var(--space-5); }
.builder-endpoint p + p { margin-top: 6px; }
.builder-rail .card-b { padding: var(--space-4); }
@keyframes builderDrift {
  0% { transform: translate3d(-3%, -2%, 0) scale(1); }
  50% { transform: translate3d(4%, 3%, 0) scale(1.08); }
  100% { transform: translate3d(-1%, 6%, 0) scale(.96); }
}

[data-theme="dark"] .builder-panel,
[data-theme="dark"] .builder-canvas-card {
  background: linear-gradient(145deg, rgba(28, 35, 54, .72), rgba(21, 26, 42, .54));
  border-color: rgba(255,255,255,.12);
  box-shadow: 0 24px 70px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.08);
}
[data-theme="dark"] .builder-panel-h,
[data-theme="dark"] .builder-canvas-head { background: linear-gradient(135deg, rgba(47, 59, 95, .44), rgba(33, 39, 61, .32)); border-bottom-color: rgba(255,255,255,.09); }
[data-theme="dark"] .builder-canvas { background: linear-gradient(rgba(161, 176, 224, .045) 1px, transparent 1px), linear-gradient(90deg, rgba(161, 176, 224, .045) 1px, transparent 1px), radial-gradient(520px 260px at 50% 0%, rgba(92, 116, 188, .20), transparent 78%); background-size: 28px 28px, 28px 28px, auto; }
[data-theme="dark"] .builder-empty { background: radial-gradient(420px 180px at 50% 0%, rgba(110, 132, 235, .24), transparent 72%), rgba(20, 26, 42, .36); }
[data-theme="dark"] .builder-screen { border-color: rgba(255,255,255,.10); background: linear-gradient(135deg, rgba(37, 47, 77, .30), rgba(25, 31, 52, .22)); box-shadow: inset 0 1px 0 rgba(255,255,255,.08), 0 22px 70px rgba(0,0,0,.18); }

@media (max-width: 1080px) {
  .builder-layout { grid-template-columns: minmax(240px, 280px) minmax(0, 1fr); gap: var(--space-4); }
}
@media (max-width: 760px) {
  .builder-layout { grid-template-columns: 1fr; }
  .builder-stage { order: -1; }
  .builder-canvas-card { min-height: 0; }
  .builder-canvas { min-height: 340px; padding: var(--space-3); }
  .builder-empty { min-height: 280px; padding: var(--space-5); }
  .builder-actions { width: 100%; justify-content: flex-start; flex-wrap: nowrap; overflow-x: auto; padding-bottom: 3px; }
  .builder-actions .btn { flex: 0 0 auto; }
}

/* ========================================================= settings ======== */

.settings-wrap { display: flex; gap: var(--space-10); align-items: flex-start; }
.settings-nav { width: 180px; flex-shrink: 0; position: sticky; top: calc(var(--topbar-height) + var(--space-4)); }
.settings-nav a {
  display: block; padding: 5px var(--space-2); border-radius: var(--radius-sm);
  font-size: var(--text-body-sm); color: var(--muted-foreground); margin-bottom: 1px;
  transition: background var(--motion-fast) var(--ease),
              color var(--motion-fast) var(--ease),
              transform var(--motion-fast) var(--ease-out);
}
.settings-nav a:hover { background: var(--muted); color: var(--foreground); }
.settings-nav a:active { transform: scale(0.98); }
.settings-nav a.active { background: var(--muted-hover); color: var(--foreground); font-weight: var(--weight-medium); }

.setsec { max-width: 600px; padding: var(--space-6) 0; border-bottom: 1px solid var(--border-subtle); }
.setsec:first-child { padding-top: 0; }
.setsec:last-child { border-bottom: none; }
.setsec h2 { font-size: var(--text-h2); line-height: var(--leading-h2); margin-bottom: var(--space-1); }
.setsec .desc { font-size: var(--text-body-sm); color: var(--muted-foreground); margin-bottom: var(--space-4); max-width: 62ch; }

.kv { display: flex; justify-content: space-between; align-items: center; gap: var(--space-4); padding: var(--space-2) 0; font-size: var(--text-body); }
.kv + .kv { border-top: 1px solid var(--border-subtle); }
.kv .k { color: var(--muted-foreground); }

@media (max-width: 860px) {
  .settings-wrap { flex-direction: column; gap: var(--space-5); }
  .settings-nav { width: 100%; position: static; display: flex; flex-wrap: wrap; gap: var(--space-1); }
  .setsec { max-width: none; }
  .kv { flex-direction: column; align-items: flex-start; gap: var(--space-1); }
}

/* ================================================== detail record layout === */
/* Primary record on the left, secondary rail on the right. The rail is for reference
   material (metadata, controls); anything a reader needs to follow belongs in the main
   column, which is why the delivery timeline lives there. */

.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: var(--space-10);
  align-items: start;
}
.detail-main { min-width: 0; }
.detail-rail { min-width: 0; position: sticky; top: calc(var(--topbar-height) + var(--space-4)); }
.detail-rail .section-title:first-child { margin-top: 0; }

/* Below this the rail has nothing useful to sit beside, so it becomes a final section. */
@media (max-width: 1040px) {
  .detail-grid { grid-template-columns: minmax(0, 1fr); gap: var(--space-6); }
  .detail-rail { position: static; }
}

/* ======================================================= empty state ======= */

.empty { text-align: center; padding: var(--space-16) var(--space-6); }
.empty .empty-icon {
  width: 40px; height: 40px; margin: 0 auto var(--space-4); border-radius: var(--radius-lg);
  background: var(--muted); display: flex; align-items: center; justify-content: center;
  color: var(--muted-foreground);
}
.empty h3 { font-size: var(--text-h3); font-weight: var(--weight-semibold); color: var(--foreground); margin-bottom: var(--space-1); }
.empty p { font-size: var(--text-body-sm); color: var(--muted-foreground); max-width: 46ch; margin: 0 auto; }
.empty .empty-actions { margin-top: var(--space-5); display: flex; gap: var(--space-2); justify-content: center; }

/* ========================================================= skeleton ======== */

/* A sweep, not a pulse: the highlight travels so the surface reads as "working"
   rather than "blinking". The duration is derived from a token so the reduced-motion
   collapse reaches it too. */
.sk { position: relative; overflow: hidden; background: var(--muted); border-radius: var(--radius-sm); }
.sk::after, .is-busy::after {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(100deg, transparent 22%, var(--muted-hover) 50%, transparent 78%);
  animation: shimmer calc(var(--motion-scene) * 1.6) linear infinite;
}
@keyframes shimmer { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
.sk-line { height: 12px; margin-bottom: var(--space-2); }
.sk-line:last-child { margin-bottom: 0; width: 60%; }
.sk-block { height: 72px; border-radius: var(--radius-md); }
.sk-circle { border-radius: var(--radius-full); }
/* Applied to live content that is being swapped out, so a replacement shimmers
   instead of popping. */
.is-busy { position: relative; overflow: hidden; }
.is-busy > * { opacity: 0.45; transition: opacity var(--motion-fast) var(--ease); }

/* =========================================================== modal ========= */

/* Arriving: the scrim's blur ramps up while the panel scales in from 0.96, both on
   --ease-entrance so they settle rather than stop. Leaving: the same move reversed at
   --motion-fast on --ease-exit, because a dismissal the user just asked for should
   never make them wait for it. The closing state is a class the client script adds
   and then clears once the exit has played, which is what buys the exit the frames
   it needs before display:none. */
.overlay {
  position: fixed; inset: 0; z-index: 80;
  background: rgba(16, 16, 16, 0.45);
  backdrop-filter: blur(10px) saturate(120%);
  -webkit-backdrop-filter: blur(10px) saturate(120%);
  display: flex; align-items: flex-start; justify-content: center;
  padding: 12vh var(--space-4) var(--space-4);
  animation: frScrimIn var(--motion-slow) var(--ease-entrance) backwards;
}
.modal {
  width: 100%; max-width: 480px; background: var(--surface-raised);
  border: 1px solid var(--border); border-radius: var(--radius-xl);
  box-shadow: var(--shadow-lg);
  transform-origin: center top;
  animation: frPanelIn var(--motion-slow) var(--ease-entrance) backwards;
  max-height: 82vh; display: flex; flex-direction: column;
}
.overlay.is-closing { pointer-events: none; animation: frScrimOut var(--motion-fast) var(--ease-exit) forwards; }
.overlay.is-closing .modal { animation: frPanelOut var(--motion-fast) var(--ease-exit) forwards; }

.modal-h { padding: var(--space-4) var(--space-5); border-bottom: 1px solid var(--border-subtle); font-size: var(--text-h3); font-weight: var(--weight-semibold); }
.modal-b { padding: var(--space-5); overflow-y: auto; }
.modal-f { padding: var(--space-3) var(--space-5); border-top: 1px solid var(--border-subtle); display: flex; justify-content: flex-end; gap: var(--space-2); }

@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes popIn { from { opacity: 0; transform: translateY(-6px) scale(0.98); } to { opacity: 1; transform: none; } }
@keyframes pageIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }

@keyframes frScrimIn {
  from { opacity: 0; backdrop-filter: blur(0px) saturate(100%); -webkit-backdrop-filter: blur(0px) saturate(100%); }
}
@keyframes frScrimOut {
  to { opacity: 0; backdrop-filter: blur(0px) saturate(100%); -webkit-backdrop-filter: blur(0px) saturate(100%); }
}
@keyframes frPanelIn { from { opacity: 0; transform: translateY(10px) scale(0.96); } }
@keyframes frPanelOut { to { opacity: 0; transform: translateY(4px) scale(0.97); } }
@keyframes frSheetIn { from { opacity: 0; transform: translateY(28px); } }
@keyframes frSheetOut { to { opacity: 0; transform: translateY(18px); } }

@media (max-width: 600px) {
  .overlay { padding: 0; align-items: flex-end; }
  /* A sheet rises from the edge it is anchored to; scaling a full-bleed sheet reads
     as a glitch rather than as depth. */
  .modal {
    max-width: none; border-radius: var(--radius-xl) var(--radius-xl) 0 0; max-height: 92vh;
    transform-origin: center bottom; animation-name: frSheetIn;
  }
  .overlay.is-closing .modal { animation-name: frSheetOut; }
  .modal-f { flex-direction: column-reverse; }
  .modal-f .btn { width: 100%; }
}

/* ======================================================== dropdowns ======== */

/* The trigger is a <details>, so the menu still opens with JS switched off. The
   popover chrome belongs on .menu-pop and not on the <details> itself, or the closed
   trigger sits inside a floating empty card.

   Origin-aware: the panel scales out of the corner it is anchored to, so it reads as
   growing from the button that was pressed. The script flips .menu-up / .menu-left
   when the panel would leave the viewport, and the origin follows. */
.menu { position: relative; display: inline-flex; }
.menu-pop {
  position: absolute; right: 0; top: calc(100% + var(--space-1)); z-index: 40;
  min-width: 180px; padding: var(--space-1);
  background: var(--surface-raised); border: 1px solid var(--border);
  border-radius: var(--radius-lg); box-shadow: var(--shadow-md);
  transform-origin: top right;
  animation: frMenuIn var(--motion) var(--ease-entrance) backwards;
}
.menu.menu-up .menu-pop { top: auto; bottom: calc(100% + var(--space-1)); transform-origin: bottom right; }
.menu.menu-left .menu-pop { right: auto; left: 0; transform-origin: top left; }
.menu.menu-up.menu-left .menu-pop { transform-origin: bottom left; }
.menu.is-closing .menu-pop { pointer-events: none; animation: frMenuOut var(--motion-fast) var(--ease-exit) forwards; }
@keyframes frMenuIn { from { opacity: 0; transform: scale(0.92); } }
@keyframes frMenuOut { to { opacity: 0; transform: scale(0.96); } }

.menu-it {
  display: flex; align-items: center; gap: var(--space-2);
  padding: 6px var(--space-2); border-radius: var(--radius-sm);
  font-size: var(--text-body-sm); color: var(--foreground); cursor: pointer;
  width: 100%; background: none; border: none; font-family: inherit; text-align: left;
  transition: background var(--motion-fast) var(--ease),
              transform var(--motion-fast) var(--ease-out);
}
.menu-it:hover { background: var(--muted); }
.menu-it:active { transform: scale(0.98); }
.menu-it.danger { color: var(--danger-foreground); }
.menu-it.danger:hover { background: var(--danger-subtle); }
.menu-sep { height: 1px; background: var(--border-subtle); margin: var(--space-1) 0; }

/* ========================================================= tooltip ========= */

.tip { position: relative; display: inline-flex; }
.tip::after {
  content: attr(data-tip);
  position: absolute; bottom: calc(100% + 6px); left: 50%;
  transform: translateX(-50%) translateY(2px);
  padding: 5px var(--space-2); border-radius: var(--radius-sm);
  background: var(--foreground); color: var(--background);
  font-size: var(--text-meta); line-height: 1.4; white-space: nowrap;
  opacity: 0; pointer-events: none;
  transition: opacity var(--motion-fast) var(--ease), transform var(--motion-fast) var(--ease);
  z-index: 70;
}
.tip:hover::after, .tip:focus-visible::after { opacity: 1; transform: translateX(-50%) translateY(0); }

/* =========================================================== toasts ======== */

/* The one place --ease-spring is earned: a toast is a confirmation, it appears once,
   and the single overshoot is what makes it feel handed to you rather than drawn. */
.toasts {
  position: fixed; bottom: var(--space-5); left: 50%; transform: translateX(-50%); z-index: 90;
  display: flex; flex-direction: column; align-items: center; gap: var(--space-2);
  pointer-events: none;
}
.toast {
  background: var(--foreground); color: var(--background);
  padding: var(--space-2) var(--space-4); border-radius: var(--radius-md);
  font-size: var(--text-body-sm); box-shadow: var(--shadow-md);
  transform-origin: bottom center; pointer-events: auto;
  animation: toastIn var(--motion-slow) var(--ease-spring) backwards;
}
.toast.is-leaving { animation: frToastOut var(--motion) var(--ease-exit) forwards; }
@keyframes toastIn { from { opacity: 0; transform: translateY(20px) scale(0.92); } to { opacity: 1; transform: none; } }
@keyframes frToastOut { to { opacity: 0; transform: translateY(6px) scale(0.94); } }

/* ==================================================== command palette ====== */

/* Same arrival as a modal, one step deeper: the palette sits above everything and
   its rows cascade in behind the field, so the eye lands on the input first. */
.pal-overlay {
  position: fixed; inset: 0; z-index: 100; background: rgba(16, 16, 16, 0.45);
  backdrop-filter: blur(12px) saturate(120%);
  -webkit-backdrop-filter: blur(12px) saturate(120%);
  display: none; align-items: flex-start; justify-content: center;
  padding: 14vh var(--space-4) var(--space-4);
  animation: frScrimIn var(--motion-slow) var(--ease-entrance) backwards;
}
.pal-overlay.is-closing { pointer-events: none; animation: frScrimOut var(--motion-fast) var(--ease-exit) forwards; }
.pal {
  width: 100%; max-width: 560px; background: var(--surface-raised);
  border: 1px solid var(--border); border-radius: var(--radius-xl);
  box-shadow: var(--shadow-lg); overflow: hidden;
  transform-origin: center top;
  animation: frPanelIn var(--motion-slow) var(--ease-entrance) backwards;
}
.pal-overlay.is-closing .pal { animation: frPanelOut var(--motion-fast) var(--ease-exit) forwards; }
.pal-input {
  width: 100%; border: none; border-bottom: 1px solid var(--border-subtle);
  padding: var(--space-4); font-family: inherit; font-size: var(--text-h3);
  background: transparent; color: var(--foreground); outline: none;
}
.pal-list { max-height: 320px; overflow-y: auto; padding: var(--space-1); }
.pal-it {
  display: flex; align-items: center; gap: var(--space-3);
  padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm);
  font-size: var(--text-body-sm); cursor: pointer; color: var(--foreground);
  transition: background var(--motion-fast) var(--ease),
              transform var(--motion-fast) var(--ease-out);
}
/* Rows stagger on open only. Re-staggering on every keystroke would turn filtering
   into a wait, which is the opposite of what a palette is for. Longhands again, so
   the .fr-stg delay rule is not outranked. */
.pal-list.is-entering .pal-it {
  animation-name: frRowIn;
  animation-duration: var(--motion);
  animation-timing-function: var(--ease-entrance);
  animation-fill-mode: backwards;
}
@keyframes frRowIn { from { opacity: 0; transform: translateY(7px); } to { opacity: 1; transform: none; } }
.pal-it:active { transform: scale(0.99); }
.pal-it.sel { background: var(--muted); }
.pal-foot {
  display: flex; gap: var(--space-3); padding: var(--space-2) var(--space-4);
  border-top: 1px solid var(--border-subtle); font-size: var(--text-meta);
  color: var(--subtle-foreground); background: var(--surface-subtle);
}

/* ============================================================ misc ========= */

.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0 var(--space-5); }
@media (max-width: 600px) { .grid2 { grid-template-columns: 1fr; } }

.progress-track { height: 4px; background: var(--muted); border-radius: var(--radius-full); overflow: hidden; }
.progress-fill { height: 100%; background: var(--primary); transition: width var(--motion-slow) var(--ease); }

.theme-toggle { display: inline-flex; }

/* ================================================== recovered components === */

/* endpoint row: a copyable URL that scrolls rather than wrapping */
.endpoint {
  display: flex; align-items: center; gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  background: var(--surface-subtle); border: 1px solid var(--border);
  border-radius: var(--radius-md);
}
.endpoint code {
  flex: 1; font-family: var(--font-mono); font-size: var(--text-body-sm);
  overflow-x: auto; white-space: nowrap; scrollbar-width: none;
}
.endpoint code::-webkit-scrollbar { display: none; }

/* code snippet with a floating copy affordance */
.snippet { position: relative; }
.snippet pre {
  margin: 0; padding: var(--space-3); overflow-x: auto;
  background: var(--surface-subtle); border: 1px solid var(--border);
  border-radius: var(--radius-md);
  font-family: var(--font-mono); font-size: var(--text-body-sm); line-height: 1.6;
}
.snippet .copy-float { position: absolute; top: var(--space-2); right: var(--space-2); }
.snippet-tabs { display: flex; gap: 2px; margin-bottom: var(--space-2); }
.st {
  padding: 4px var(--space-2); border-radius: var(--radius-sm);
  border: 1px solid transparent; background: none; cursor: pointer;
  font-family: inherit; font-size: var(--text-caption); color: var(--muted-foreground);
  transition: background var(--motion-fast) var(--ease),
              color var(--motion-fast) var(--ease),
              transform var(--motion-fast) var(--ease-out);
}
.st:hover { color: var(--foreground); background: var(--muted); }
.st:active { transform: scale(0.97); }
.st.active { background: var(--muted-hover); border-color: var(--border); color: var(--foreground); font-weight: var(--weight-medium); }

/* storage / usage meter */
.usage-line { display: flex; justify-content: space-between; font-size: var(--text-body-sm); color: var(--muted-foreground); margin-bottom: 6px; }
.meter { height: 6px; border-radius: var(--radius-full); background: var(--muted-hover); overflow: hidden; }
.meter > span { display: block; height: 100%; border-radius: var(--radius-full); background: var(--primary); transition: width var(--motion-slow) var(--ease); }

/* row action menu cell keeps the table from jumping when the trigger appears */
.rowmenu-cell { width: 40px; text-align: right; }

/* auth + landing helpers */
.auth-brand { display: flex; justify-content: center; margin-bottom: var(--space-5); }
.right { margin-left: auto; }

/* theme toggle swaps its glyph with the active theme */
.theme-toggle .icon-sun { display: none; }
.theme-toggle .icon-moon { display: block; }
[data-theme="dark"] .theme-toggle .icon-sun { display: block; }
[data-theme="dark"] .theme-toggle .icon-moon { display: none; }

/* ========================================================= page loader ======
   Coffee-cup loader by esraaabdel-kareem, from uiverse.io (MIT).
   Source: https://uiverse.io/esraaabdel-kareem/afraid-cougar-26

   Two deliberate departures from the original:

   1. The smoke uses three blurred elements on infinite animations. That is fine
      for the few hundred milliseconds a navigation takes and wasteful for the
      hours a tab stays open, so the overlay is removed from the DOM when it is
      not showing rather than merely hidden -- a removed element costs nothing,
      but one left at opacity 0 keeps its blur layers alive.
   2. Its ink was a fixed #2e2e2e. The cup keeps its own colours, since a brown
      cup is the whole idea, but the caption and backdrop read from the theme so
      the overlay does not glow white over a dark page. */
.fr-loading {
  position: fixed; inset: 0; z-index: 200;
  display: grid; place-items: center;
  background: var(--background);
  animation: frLoaderIn var(--motion) var(--ease) both;
}
@keyframes frLoaderIn { from { opacity: 0; } to { opacity: 1; } }

.loader { width: 100px; height: 100px; position: relative; animation: shake 3s infinite ease-in-out; }

.cup {
  position: absolute; bottom: 20px; left: 50%; transform: translateX(-50%);
  width: 40px; height: 30px;
  background-color: #5b4022cb; border: 1px solid #2e2e2e;
  border-radius: 3px 3px 10px 10px; z-index: 1;
  animation: cupPulse 6s infinite ease-in-out;
}
.cup::before {
  content: ""; position: absolute; bottom: -5px;
  width: calc(100% - 2px); height: 6px;
  background: #5b4022cb; border: 1px solid #2e2e2e; border-top: none;
  border-radius: 50%; z-index: -1;
  animation: cupPulse 6s infinite ease-in-out;
}
.cup::after {
  content: ""; position: absolute; top: -2px; left: 1px;
  width: calc(100% - 2px); height: 4px;
  background: #da8920ca; border: 1px solid #2e2e2e; border-radius: 50%;
  animation: coffeeGlow 6s infinite ease-in-out;
}
.cup-handle {
  position: absolute; top: 5px; right: -10px;
  width: 10px; height: 15px;
  border: 2px solid #2e2e2e; border-left: none;
  border-radius: 0 10px 10px 0; background: transparent;
}
.smoke {
  position: absolute; bottom: 100%; left: 50%;
  width: 10px; height: 25px;
  background: rgba(72, 67, 67, 0.501); border-radius: 50%;
  transform: translateX(-50%);
  animation: rise 3s infinite ease-in-out;
  filter: blur(8px);
}
.smoke.one { animation-delay: 0s; }
.smoke.two { animation-delay: 0.8s; }
.smoke.three { animation-delay: 1.6s; }
.load {
  position: absolute; bottom: 0; left: 50%; transform: translateX(-50%);
  font-size: var(--text-caption); color: var(--subtle-foreground);
  letter-spacing: .02em; white-space: nowrap;
}

@keyframes rise {
  0%   { transform: translate(-50%, 0) scale(0.4); opacity: 0; }
  30%  { opacity: 0.7; }
  60%  { opacity: 0.4; }
  100% { transform: translate(-50%, -120px) scale(1); opacity: 0; }
}
@keyframes shake {
  0%   { transform: translateX(0) translateY(0) rotate(0); }
  25%  { transform: translateX(-4px) translateY(-2px) rotate(-2deg); }
  50%  { transform: translateX(0) translateY(0) rotate(0); }
  75%  { transform: translateX(4px) translateY(-2px) rotate(2deg); }
  100% { transform: translateX(0) translateY(0) rotate(0); }
}
@keyframes cupPulse {
  0%, 100% { background-color: #5b4022cb; }
  50%      { background-color: #f5f5f5bd; }
}
@keyframes coffeeGlow {
  0%, 100% { background: #da8920ca; }
  50%      { background: #fed197d5; }
}

/* The cup still reads as a cup standing still; motion is the decoration, not the
   message. Blur is dropped too -- a static blurred blob is just a smudge. */
@media (prefers-reduced-motion: reduce) {
  .loader, .cup, .cup::before, .cup::after { animation: none; }
  .smoke { display: none; }
}

/* ================================================== launch visual system ===
   A document, not an application. Notion's discipline: one warm near-black ink
   over white, colour spent only where it carries meaning, and structure drawn
   with hairlines instead of boxes and shadows.

   This block re-declares the palette after tokens.ts, so it is what the product
   actually renders. The values match the token layer rather than diverging from
   it -- when the two disagreed, the tokens quietly did nothing. */
:root {
  --background: #ffffff;
  --foreground: #37352f;
  --surface: #ffffff;
  --surface-subtle: #f7f6f3;
  --surface-raised: #ffffff;
  --muted: rgba(55, 53, 47, .055);
  --muted-hover: rgba(55, 53, 47, .08);
  --muted-foreground: rgba(55, 53, 47, .84);
  --subtle-foreground: rgba(55, 53, 47, .72);
  --border: rgba(55, 53, 47, .09);
  --border-subtle: rgba(55, 53, 47, .055);
  --border-strong: rgba(55, 53, 47, .16);
  --primary: #2383e2;
  --primary-hover: #1a6dbe;
  --primary-active: #155a9d;
  --primary-subtle: rgba(35, 131, 226, .09);
  --primary-ring: rgba(35, 131, 226, .30);
  --success: #0f7b55;
  --success-foreground: #0b6647;
  --success-subtle: rgba(15, 123, 85, .10);
  --warning-foreground: #8a5a00;
  --warning-subtle: rgba(203, 145, 47, .13);
  --danger: #c4453d;
  --danger-hover: #a83a33;
  --danger-foreground: #a8392f;
  --danger-subtle: rgba(196, 69, 61, .10);
  --glass-border: rgba(55, 53, 47, .09);
  --glass-highlight: rgba(255, 255, 255, .70);
  --ease-in-out: ease-in-out;
  --sidebar-width: 248px;
  --topbar-height: 45px;
  --page-max: 1120px;
}

/* Dark, re-declared here rather than left to tokens.ts.
   The :root block above is a bare selector that appears AFTER the dark palette in
   the concatenated sheet, and at equal specificity the later rule wins -- so the
   dark theme had been silently overridden since this section was introduced. The
   toggle flipped the attribute and nothing changed. Declaring it after the override
   is what makes it apply. */
[data-theme="dark"] {
  --background: #191919;
  --foreground: rgba(255, 255, 255, .81);
  --surface: #202020;
  --surface-subtle: #1e1e1e;
  --surface-raised: #252525;
  --muted: rgba(255, 255, 255, .055);
  --muted-hover: rgba(255, 255, 255, .09);
  --muted-foreground: rgba(255, 255, 255, .65);
  --subtle-foreground: rgba(255, 255, 255, .52);
  --border: rgba(255, 255, 255, .094);
  --border-subtle: rgba(255, 255, 255, .055);
  --border-strong: rgba(255, 255, 255, .16);
  --primary: #529cca;
  --primary-hover: #6aaed6;
  --primary-active: #4a8cb5;
  --primary-foreground: #12181c;
  --primary-subtle: rgba(82, 156, 202, .16);
  --primary-ring: rgba(82, 156, 202, .34);
  --success: #4dab86;
  --success-foreground: #6cc39f;
  --success-subtle: rgba(77, 171, 134, .15);
  --warning-foreground: #d6a35a;
  --warning-subtle: rgba(214, 163, 90, .15);
  --danger: #e06b5f;
  --danger-hover: #e8837a;
  --danger-foreground: #e88b82;
  --danger-subtle: rgba(224, 107, 95, .15);
  --glass-border: rgba(255, 255, 255, .094);
  --glass-highlight: rgba(255, 255, 255, .05);
  color-scheme: dark;
}
[data-theme="dark"] .sidebar { background: var(--surface-subtle); border-right-color: var(--border); }
[data-theme="dark"] .topbar { background: var(--background); border-bottom-color: var(--border-subtle); }
[data-theme="dark"] .card { background: var(--surface); }
[data-theme="dark"] .input, [data-theme="dark"] .select, [data-theme="dark"] .textarea { background: var(--surface-raised); }

/* A plain white page. The warm radial washes that used to sit here were the
   loudest thing in the product; a working surface should not compete with the
   content someone put on it. */
body { background: var(--background); }
.shell { background: transparent; }
/* The sidebar is the one tinted surface, which is exactly how Notion separates
   navigation from content -- no border needed beyond a hairline, no blur. */
.sidebar {
  background: var(--surface-subtle);
  border-right-color: var(--border);
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}
.side-head { padding: var(--space-3); }
.logo-mark { width: 22px; height: 22px; border-radius: var(--radius-sm); box-shadow: none; }
.wordmark { font-size: var(--text-h4); letter-spacing: -.01em; font-weight: var(--weight-semibold); }
.nav { padding: var(--space-1) var(--space-2) var(--space-4); }
/* Section labels in plain sans, not mono uppercase. Notion's chrome recedes; a
   monospaced tracked-out label is a design statement, and the sidebar is not the
   place to make one. */
.nav-label {
  padding: var(--space-4) var(--space-2) var(--space-1);
  font-family: var(--font-ui); font-size: var(--text-meta);
  letter-spacing: 0; text-transform: none;
  font-weight: var(--weight-semibold); color: var(--subtle-foreground);
}
.sitem { height: 27px; padding: 0 var(--space-2); border-radius: var(--radius-sm); font-size: var(--text-body-sm); }
.sitem:hover { background: var(--muted-hover); }
/* Flat grey, no accent bar. Notion marks the current page by weight and fill,
   which keeps the accent colour meaning "interactive" everywhere else. */
.sitem.active { background: var(--muted-hover); color: var(--foreground); box-shadow: none; font-weight: var(--weight-semibold); }
.sitem.active svg { color: var(--foreground); opacity: 1; }
.side-foot { padding: var(--space-2); border-top-color: var(--border-subtle); }
.side-user { padding: var(--space-2); }
.avatar { background: var(--muted-hover); color: var(--muted-foreground); }

.topbar { padding: 0 var(--space-4); background: var(--background); border-bottom: 1px solid var(--border-subtle); box-shadow: none; }
.topbar.bordered { border-bottom-color: var(--border-subtle); }
.crumbs { font-size: var(--text-body-sm); }
.crumbs .sep { color: var(--subtle-foreground); }
.searchbtn { min-width: 200px; border-radius: var(--radius-sm); background: var(--surface-subtle); border-color: transparent; }
.searchbtn:hover { background: var(--muted-hover); border-color: transparent; }

/* Document proportions: a page title, not a marketing headline. */
.page { padding-top: var(--space-8); }
.page-head { margin-bottom: var(--space-6); }
.page-head h1 { font-size: 30px; line-height: 1.2; letter-spacing: -.02em; font-weight: var(--weight-bold); }
.page-head .sub { margin-top: var(--space-1); color: var(--subtle-foreground); }
.section-title { font-size: var(--text-h2); letter-spacing: -.01em; font-weight: var(--weight-semibold); }

/* Square-ish controls. The pill shape read as a consumer app; Notion's 3px keeps
   buttons feeling like part of the document. */
.btn { height: var(--control-md); padding: 0 var(--space-3); border-radius: var(--radius-sm); font-weight: var(--weight-medium); }
/* Flat fill, no gradient and no coloured glow. */
.btn-primary { background: var(--primary); box-shadow: none; }
.btn-primary:hover { background: var(--primary-hover); box-shadow: none; }
.btn-secondary { background: var(--surface); border-color: var(--border-strong); }
.btn-secondary:hover { background: var(--muted); }
.btn-tertiary { background: var(--muted); }

.input, .select, .textarea {
  height: var(--control-md); border-radius: var(--radius-sm);
  background: var(--surface-subtle); border-color: transparent;
  box-shadow: inset 0 0 0 1px var(--border);
}
.textarea { min-height: 80px; }
.input:hover, .select:hover, .textarea:hover { border-color: transparent; box-shadow: inset 0 0 0 1px var(--border-strong); }
.input:focus, .select:focus, .textarea:focus {
  border-color: transparent; background: var(--surface);
  box-shadow: inset 0 0 0 1px var(--primary), 0 0 0 2px var(--primary-subtle);
}
.field > label {
  margin-bottom: var(--space-1);
  font-family: var(--font-ui); font-size: var(--text-body-sm);
  letter-spacing: 0; text-transform: none;
  font-weight: var(--weight-medium); color: var(--muted-foreground);
}
.field .hint { margin-top: var(--space-1); }

/* Cards are drawn with a hairline, not lifted with a shadow. Elevation is
   reserved for things that genuinely float: menus, modals, the palette. */
.card { border-radius: var(--radius-md); border-color: var(--border); box-shadow: none; background: var(--surface); }
.card:hover { border-color: var(--border); box-shadow: none; }
.card-h { padding: var(--space-3) var(--space-4); font-weight: var(--weight-semibold); }
.card-b { padding: var(--space-4); }

.tbl th {
  background: transparent; border-bottom: 1px solid var(--border);
  font-family: var(--font-ui); font-size: var(--text-body-sm);
  letter-spacing: 0; text-transform: none;
  font-weight: var(--weight-medium); color: var(--subtle-foreground);
}
.tbl td { padding: var(--space-2) var(--space-3); }
.tbl tbody tr.row:hover { background: var(--muted); }
.badge-accent { background: var(--primary-subtle); color: var(--primary-hover); }
.tabs { border-bottom-color: var(--border); }
.tab.active::after { background: var(--foreground); }

.stats { gap: var(--space-10); padding-bottom: var(--space-6); border-bottom: 1px solid var(--border); }
.stat-v { font-size: 28px; letter-spacing: -.02em; font-weight: var(--weight-semibold); }
.stat-l { font-family: var(--font-ui); font-size: var(--text-body-sm); letter-spacing: 0; text-transform: none; color: var(--subtle-foreground); }
.empty { padding: var(--space-12) var(--space-8); border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--surface-subtle); }
.empty .empty-icon { background: rgba(55, 53, 47, .12); color: var(--primary); border-radius: 14px; }
.callout { border-radius: var(--radius-sm); background: rgba(255, 255, 255, .48); }
.endpoint { border-radius: var(--radius-sm); background: rgba(255, 255, 255, .56); }
.snippet pre { border-radius: 14px; background: #211914; color: #e9dfd3; }
.menu-pop, .modal, .pal { border-radius: var(--radius-lg); border-color: var(--border); box-shadow: var(--shadow-md); }
.toast { border-radius: var(--radius-full); background: var(--foreground); }

/* Builder keeps its spatial canvas but inherits the landing page palette. */
.builder-screen { border-color: rgba(255, 255, 255, .66); background: linear-gradient(135deg, rgba(255, 255, 255, .54), rgba(55, 53, 47, .16)); box-shadow: inset 0 1px 0 rgba(255,255,255,.78), 0 22px 70px rgba(65, 49, 35, .08); }
.builder-screen::before { background: radial-gradient(circle at 35% 40%, rgba(55, 53, 47, .30), rgba(55, 53, 47, .14) 52%, transparent 74%); }
.builder-screen::after { background: radial-gradient(circle at 50% 40%, rgba(55, 53, 47, .24), rgba(55, 53, 47, .14) 54%, transparent 76%); }
.builder-panel, .builder-canvas-card { background: linear-gradient(145deg, rgba(255, 255, 255, .78), rgba(249, 242, 233, .56)); border-color: rgba(255, 255, 255, .76); box-shadow: 0 20px 54px rgba(65, 49, 35, .09), inset 0 1px 0 rgba(255,255,255,.90); }
.builder-panel-h, .builder-canvas-head { background: linear-gradient(135deg, rgba(255, 255, 255, .66), rgba(55, 53, 47, .18)); border-bottom-color: rgba(255, 255, 255, .72); }
.builder-canvas { background: linear-gradient(rgba(55, 53, 47, .055) 1px, transparent 1px), linear-gradient(90deg, rgba(55, 53, 47, .055) 1px, transparent 1px), radial-gradient(520px 260px at 50% 0%, rgba(255,255,255,.62), transparent 78%); }
.builder-empty { border-color: rgba(55, 53, 47, .30); background: radial-gradient(420px 180px at 50% 0%, rgba(55, 53, 47, .22), transparent 72%), rgba(255, 255, 255, .36); }
.builder-empty-mark { background: var(--primary); box-shadow: none; }

/* Dashboard home: a product moment, not just a metrics screen. */
/* Built from tokens rather than fixed whites, so it follows the theme instead of
   staying a bright panel on a dark page. */
.home-hero { position: relative; display: grid; grid-template-columns: minmax(0, 1.04fr) minmax(360px, .96fr); gap: var(--space-8); min-height: 390px; margin-bottom: var(--space-8); padding: var(--space-10); overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius-xl); background: var(--surface-subtle); box-shadow: none; }
.home-hero::before { content: ""; position: absolute; inset: var(--space-4); border: 1px solid var(--border-subtle); border-radius: var(--radius-lg); pointer-events: none; }
.home-hero-copy { position: relative; z-index: 1; align-self: center; max-width: 520px; }
.home-eyebrow, .home-card-kicker { display: flex; align-items: center; gap: var(--space-2); color: var(--subtle-foreground); font: 500 10px/1 var(--font-mono); letter-spacing: .12em; text-transform: uppercase; }
.home-eyebrow span { width: 6px; height: 6px; border-radius: var(--radius-full); background: var(--primary); box-shadow: 0 0 0 4px rgba(55, 53, 47, .13); }
.home-hero h2 { max-width: 10ch; margin: var(--space-4) 0 var(--space-4); font-size: clamp(38px, 5vw, 64px); line-height: .96; letter-spacing: -.065em; font-weight: var(--weight-semibold); }
.home-hero-copy > p { max-width: 43ch; color: var(--muted-foreground); font-size: var(--text-body); line-height: 1.7; }
.home-hero-actions { display: flex; flex-wrap: wrap; gap: var(--space-2); margin-top: var(--space-6); }
.home-hero-note { display: flex; align-items: center; gap: var(--space-2); margin-top: var(--space-8); color: var(--subtle-foreground); font: 500 10px/1.4 var(--font-mono); letter-spacing: .02em; }
.home-note-dot { width: 6px; height: 6px; border-radius: var(--radius-full); background: var(--success); }
.home-hero-visual { position: relative; min-height: 320px; align-self: stretch; }
.home-orbit { position: absolute; border: 1px solid rgba(55, 53, 47, .11); border-radius: var(--radius-full); transform: rotate(-14deg); }
.orbit-a { width: 320px; height: 182px; top: 14%; left: 10%; }
.orbit-b { width: 250px; height: 300px; top: 2%; left: 19%; transform: rotate(34deg); border-color: rgba(55, 53, 47, .20); }
.home-flow-core { position: absolute; top: 50%; left: 50%; z-index: 2; display: flex; flex-direction: column; align-items: center; gap: var(--space-1); transform: translate(-50%, -50%); width: 150px; padding: var(--space-4) var(--space-3); border: 1px solid rgba(255, 255, 255, .28); border-radius: 18px; background: var(--foreground); color: var(--background); box-shadow: 0 18px 38px rgba(15, 15, 15, .24); }
.home-flow-core .logo-mark { width: 30px; height: 30px; border-radius: 10px; background: rgba(255, 255, 255, .14); color: var(--background); box-shadow: none; }
.home-flow-core strong { font-size: var(--text-body-sm); letter-spacing: -.02em; }.home-flow-core small { color: rgba(247, 246, 243, .54); font: 500 8px/1 var(--font-mono); letter-spacing: .07em; text-transform: uppercase; }
.home-flow-card { position: absolute; z-index: 3; display: flex; align-items: center; gap: var(--space-2); width: 154px; padding: var(--space-2); border: 1px solid rgba(55, 53, 47, .12); border-radius: 12px; background: rgba(255, 255, 255, .82); box-shadow: 0 14px 28px rgba(15, 15, 15, .11); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); }
.home-flow-card strong, .home-flow-card small { display: block; }.home-flow-card strong { font-size: 10px; font-weight: var(--weight-semibold); }.home-flow-card small { margin-top: 2px; color: var(--subtle-foreground); font-size: 9px; }.flow-card-icon { display: grid; place-items: center; width: 26px; height: 26px; flex: 0 0 auto; border-radius: 9px; color: var(--foreground); font-weight: var(--weight-bold); }.flow-card-icon.peach { background: #f3d7d0; }.flow-card-icon.green { background: #dbe9dc; }.flow-card-icon.blue { background: #dce8f4; }.card-a { top: 9%; left: 0; transform: rotate(-4deg); }.card-b { top: 47%; right: -2%; transform: rotate(3deg); }.card-c { bottom: 8%; left: 8%; transform: rotate(2deg); }
.home-flow-line { position: absolute; z-index: 1; height: 1px; background: rgba(55, 53, 47, .18); transform-origin: left center; }.line-a { top: 31%; left: 26%; width: 80px; transform: rotate(29deg); }.line-b { top: 64%; right: 19%; width: 76px; transform: rotate(-30deg); }
.home-flow-label { position: absolute; z-index: 4; color: var(--subtle-foreground); font: 500 9px/1 var(--font-mono); letter-spacing: .08em; text-transform: uppercase; }.flow-label-a { top: 3%; left: 47%; }.flow-label-b { top: 75%; left: 5%; }.flow-label-c { top: 40%; right: 0; }
.home-overview-grid { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(300px, .8fr); gap: var(--space-5); margin-bottom: var(--space-10); }.home-onboarding-card, .home-signals-card { min-width: 0; }.home-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-4); padding: var(--space-5) var(--space-5) var(--space-4); }.home-card-head h2 { margin-top: var(--space-2); font-size: 19px; letter-spacing: -.035em; }.home-card-count { color: var(--primary); font: 600 11px/1 var(--font-mono); }.signal-live { display: inline-flex; align-items: center; gap: 6px; color: var(--success-foreground); font: 600 9px/1 var(--font-mono); letter-spacing: .08em; }.signal-live i { width: 6px; height: 6px; border-radius: var(--radius-full); background: var(--success); box-shadow: 0 0 0 4px var(--success-subtle); }
.onboarding-list { padding: 0 var(--space-3) var(--space-3); }.onboarding-item { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3) var(--space-2); border-top: 1px solid var(--border-subtle); transition: background var(--motion-fast) var(--ease), transform var(--motion-fast) var(--ease); }.onboarding-item:hover { background: rgba(55, 53, 47, .055); transform: translateX(3px); }.onboarding-mark { display: grid; place-items: center; width: 28px; height: 28px; flex: 0 0 auto; border: 1px solid var(--border-strong); border-radius: var(--radius-full); color: var(--subtle-foreground); font: 600 10px/1 var(--font-mono); }.onboarding-item.complete .onboarding-mark { border-color: var(--success); background: var(--success-subtle); color: var(--success-foreground); }.onboarding-item.current .onboarding-mark { border-color: var(--primary); color: var(--primary); }.onboarding-item > span:nth-child(2) { min-width: 0; flex: 1; }.onboarding-item strong, .onboarding-item small { display: block; }.onboarding-item strong { font-size: var(--text-body-sm); }.onboarding-item small { margin-top: 2px; color: var(--muted-foreground); font-size: var(--text-caption); }.onboarding-arrow { color: var(--primary); font-size: 16px; }.signal-list { padding: 0 var(--space-5) var(--space-4); }.signal-row { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3) 0; border-top: 1px solid var(--border-subtle); }.signal-icon { display: grid; place-items: center; width: 28px; height: 28px; flex: 0 0 auto; border-radius: 9px; background: var(--muted); color: var(--primary); }.signal-row > span:nth-child(2) { min-width: 0; flex: 1; }.signal-row strong, .signal-row small { display: block; }.signal-row strong { font-size: var(--text-body-sm); }.signal-row small { margin-top: 2px; color: var(--muted-foreground); font-size: var(--text-caption); }.signal-row b { font: 600 10px/1 var(--font-mono); }.signal-good { color: var(--success-foreground); }.signal-waiting { color: var(--warning-foreground); }
.wordmark-lockup { display: inline-flex; gap: 0; align-items: baseline; }
.wordmark-relay, .brand-relay { color: #347fe8; }
.logo-mark, .brand-mark { line-height: 0; overflow: visible; }
.logo-mark svg, .brand-mark svg { display: block; width: 100%; height: 100%; }

@media (max-width: 900px) {
  .topbar { padding: 0 var(--space-3); }
  .page { padding-top: var(--space-8); }
  .story-meta { letter-spacing: .08em; }
  .home-hero { grid-template-columns: 1fr; gap: var(--space-4); padding: var(--space-6); }.home-hero-copy { max-width: none; }.home-hero h2 { max-width: 12ch; }.home-hero-visual { min-height: 280px; }.home-overview-grid { grid-template-columns: 1fr; }
}
@media (max-width: 600px) {
  .home-hero { min-height: 0; padding: var(--space-5); border-radius: 20px; }.home-hero h2 { font-size: 42px; }.home-hero-note { margin-top: var(--space-5); font-size: 9px; }.home-hero-visual { min-height: 245px; transform: scale(.92); transform-origin: center top; margin-bottom: calc(var(--space-3) * -1); }.home-flow-card { width: 140px; }.orbit-a { left: 2%; }.orbit-b { left: 12%; }.home-card-head { padding: var(--space-4); }.signal-list { padding-left: var(--space-4); padding-right: var(--space-4); }
}
`;
