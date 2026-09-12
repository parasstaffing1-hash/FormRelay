import type { FC, PropsWithChildren, Child } from "hono/jsx";
import { raw } from "hono/html";
import { FONT_FACES } from "../ui/tokens";

/**
 * Chrome for every page a non-admin ever sees.
 *
 * The admin app has `AppShell`; the public side had nothing, so each outsider-facing
 * route grew its own inline styling — the login screen in one palette, the receipt page
 * in another, the invitation and two-step screens in bare `system-ui`. A respondent
 * following a receipt link and an invitee accepting a seat were looking at three
 * different products.
 *
 * These surfaces are deliberately light-committed rather than theme-aware. They are
 * brand pages reached from an email link, not workspace tools, and they share the
 * landing page's warm ground; a respondent has no theme preference stored here to
 * honour anyway. `color-scheme: light` is set explicitly so the browser does not render
 * form controls dark on a light page for a viewer whose OS is in dark mode.
 *
 * Text colours are AA-checked against both the ground and the panel. The earlier values
 * were not: the muted grey measured 3.0:1 and the mono eyebrow 2.5:1, both below the
 * 4.5:1 floor for normal text.
 */

export const PUBLIC_TOKENS = String.raw`
:root {
  color-scheme: light;

  /* Matched to the signed-in app and the marketing page: one ink (#37352F) laid
     over white at varying alpha, Notion's blue, and corners tight enough that a
     panel reads as a sheet of paper rather than a card. A respondent following a
     receipt link should not arrive somewhere that looks like a different company.

     Every text tier is measured on BOTH grounds below, not eyeballed. */
  --pub-ground: #ffffff;
  --pub-panel: #ffffff;
  --pub-panel-solid: #ffffff;
  --pub-ink: #37352f;
  --pub-ink-2: rgba(55, 53, 47, 0.84);

  --pub-muted: rgba(55, 53, 47, 0.72);
  --pub-eyebrow: rgba(55, 53, 47, 0.72);
  --pub-placeholder: rgba(55, 53, 47, 0.62);
  --pub-link: #1a6dbe;
  --pub-danger: #b3261e;
  --pub-success: #0f7b55;

  /* Fills and rings only -- #2383E2 is 3.88:1 on white and never carries text. */
  --pub-accent: #2383e2;
  --pub-line: rgba(55, 53, 47, 0.09);
  --pub-line-soft: rgba(55, 53, 47, 0.055);
  --pub-ring: rgba(35, 131, 226, 0.30);

  --pub-radius: 6px;
  --pub-radius-sm: 3px;
  --pub-control: 36px;

  /* Motion. PUBLIC_CSS is standalone — it does not pull in ui/tokens.ts — so the
     vocabulary the rest of the app uses is redeclared here rather than imported. */
  --ease-entrance: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-exit: cubic-bezier(0.4, 0, 1, 1);
  --ease-emphasis: cubic-bezier(0.65, 0, 0.35, 1);
  --pub-motion-fast: 140ms;
  --pub-motion: 220ms;
  --pub-motion-reveal: 620ms;
  --pub-stagger: 60ms;
}
`;

export const PUBLIC_CSS = FONT_FACES + PUBLIC_TOKENS + String.raw`
*, *::before, *::after { box-sizing: border-box; }

body {
  margin: 0;
  font-family: "Instrument Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  background: var(--pub-ground);
  color: var(--pub-ink);
  -webkit-font-smoothing: antialiased;
}

/* ---- ground ----------------------------------------------------------
   Two off-canvas rings and a pair of radial washes. Purely decorative, so they
   sit behind an isolated stacking context and never take pointer events. */
.pub-body {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 32px;
  overflow: hidden;
  background: var(--pub-ground);
}
.pub-body::before, .pub-body::after {
  content: "";
  position: absolute;
  z-index: -1;
  border: 1px solid rgba(188, 133, 91, .2);
  border-radius: 50%;
  pointer-events: none;
}
.pub-body::before, .pub-body::after { display: none; }

/* A page whose content can run long (a receipt with many answers) aligns to the
   top instead of centring, so the panel does not jump as content grows. */
.pub-body.pub-flow { align-items: flex-start; padding-top: 8vh; padding-bottom: 64px; }

.pub-card { position: relative; width: 100%; max-width: 420px; }
.pub-card.pub-wide { max-width: 660px; }

.pub-brand { display: inline-flex; align-items: center; gap: 10px; margin: 0 0 18px 8px; }
.brand-lockup-auth { height: 42px; max-width: 182px; }

.pub-panel {
  position: relative;
  background: var(--pub-panel);
  border: 1px solid var(--pub-line);
  border-radius: var(--pub-radius);
  padding: 40px 38px 36px;
  box-shadow: 0 1px 2px rgba(55, 53, 47, .06), 0 4px 12px rgba(55, 53, 47, .05);
}
.pub-panel::before {
  content: "";
  position: absolute;
  left: 38px; right: 38px; top: 0;
  height: 1px;
  background: var(--pub-line);
  opacity: 1;
}

.pub-eyebrow {
  display: block;
  margin: 20px 0 0 8px;
  color: var(--pub-eyebrow);
  font: 600 9px/1.2 ui-monospace, SFMono-Regular, Consolas, monospace;
  letter-spacing: .16em;
}

/* ---- type ------------------------------------------------------------ */
.pub-panel h1 { font-size: 28px; line-height: 1.1; margin: 0 0 10px; letter-spacing: -.05em; }
.pub-panel h1.pub-h1-sm { font-size: 17px; letter-spacing: -.02em; text-align: center; margin-bottom: 4px; }
.pub-panel h2 { font-size: 15px; line-height: 1.3; margin: 0 0 8px; letter-spacing: -.02em; }
.pub-panel p { line-height: 1.55; margin: 0 0 14px; }
.pub-panel p:last-child { margin-bottom: 0; }

.pub-lead { color: var(--pub-ink-2); font-size: 14px; }
.pub-t2 { color: var(--pub-ink-2); }
.pub-muted { color: var(--pub-muted); }
.pub-small { font-size: 13px; }
.pub-fine { font-size: 12px; line-height: 1.6; color: var(--pub-muted); }
.pub-center { text-align: center; }
.pub-mt16 { margin-top: 16px; }
.pub-mt24 { margin-top: 24px; }
.pub-mb16 { margin-bottom: 16px; }

a { color: var(--pub-link); }
.pub-panel a { text-underline-offset: 2px; }

/* ---- controls -------------------------------------------------------- */
.pub-field { display: block; margin-bottom: 14px; }
.pub-field > span {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: var(--pub-ink-2);
  margin-bottom: 6px;
}
.pub-hint { color: var(--pub-muted); margin: 6px 0 0; font-size: 12px; line-height: 1.5; }

.input {
  width: 100%;
  height: var(--pub-control);
  padding: 0 14px;
  border: 1px solid rgba(105, 79, 60, .2);
  background: rgba(255, 255, 255, .72);
  border-radius: var(--pub-radius-sm);
  font: inherit;
  font-size: 14px;
  color: var(--pub-ink);
  /* A zero-spread ring is declared up front so :focus interpolates the spread —
     the ring grows out of the border instead of fading in on top of it. */
  box-shadow: 0 0 0 0 var(--pub-ring);
  transition:
    border-color var(--pub-motion) var(--ease-entrance),
    box-shadow var(--pub-motion) var(--ease-entrance),
    background var(--pub-motion) var(--ease-entrance);
}
.input::placeholder { color: var(--pub-placeholder); }
/* Read-only fields read as settled fact, not as something waiting for input. */
.input[readonly] { background: rgba(105, 79, 60, .05); color: var(--pub-ink-2); cursor: default; }
.input[readonly]:focus { border-color: var(--pub-line); background: rgba(105, 79, 60, .05); }
.input:focus {
  outline: none;
  border-color: var(--pub-accent);
  background: #fff;
  box-shadow: 0 0 0 4px var(--pub-ring);
}
.input.pub-code { letter-spacing: .12em; font-size: 16px; }

.btn-primary, .btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: var(--pub-control);
  padding: 0 18px;
  border-radius: var(--pub-radius-sm);
  font: inherit;
  font-size: 14px;
  font-weight: 680;
  cursor: pointer;
  text-decoration: none;
  transition:
    transform var(--pub-motion) var(--ease-entrance),
    background var(--pub-motion) var(--ease-entrance),
    box-shadow var(--pub-motion) var(--ease-entrance),
    border-color var(--pub-motion) var(--ease-entrance);
}
.btn-primary {
  background: #1d1916;
  color: #fff;
  border: 0;
  box-shadow: 0 10px 24px rgba(29, 25, 22, .15);
}
.btn-primary:hover { background: #3a2f27; transform: translateY(-1px); box-shadow: 0 14px 30px rgba(29, 25, 22, .2); }
.btn-secondary {
  background: rgba(255, 255, 255, .6);
  color: var(--pub-ink);
  border: 1px solid var(--pub-line);
}
.btn-secondary:hover { background: #fff; border-color: rgba(105, 79, 60, .28); transform: translateY(-1px); }
/* The press. Declared after the hover rules — same specificity — so a pointer that is
   both hovering and held wins here. Faster than the hover and on the exit curve: the
   button gives way under the finger at once, then releases on the entrance curve. */
.btn-primary:active, .btn-secondary:active {
  transform: scale(.97);
  transition-duration: var(--pub-motion-fast);
  transition-timing-function: var(--ease-exit);
}
.btn-danger { color: var(--pub-danger); }
.btn-danger:hover { border-color: rgba(176, 57, 47, .35); background: rgba(176, 57, 47, .06); }
.btn-block { width: 100%; }

/* A visible focus ring on every interactive element. The browser default is
   near-invisible against this warm ground. */
.btn-primary:focus-visible, .btn-secondary:focus-visible, .pub-panel a:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--pub-panel-solid), 0 0 0 5px var(--pub-ring);
}

.pub-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 22px; }
.pub-actions form { margin: 0; }

/* ---- callouts -------------------------------------------------------- */
.pub-callout {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 10px 13px;
  border-radius: 9px;
  font-size: 13px;
  line-height: 1.5;
  border: 1px solid transparent;
  margin-bottom: 16px;
}
.pub-callout svg { flex-shrink: 0; margin-top: 1px; }
.pub-callout-danger { background: rgba(176, 57, 47, .08); border-color: rgba(176, 57, 47, .22); color: var(--pub-danger); }
.pub-callout-warning { background: rgba(186, 116, 68, .10); border-color: rgba(186, 116, 68, .26); color: #8e5127; }
.pub-callout-success { background: rgba(56, 99, 74, .09); border-color: rgba(56, 99, 74, .22); color: var(--pub-success); }
.pub-callout-info { background: rgba(105, 79, 60, .07); border-color: var(--pub-line); color: var(--pub-ink-2); }

/* ---- notice pages ---------------------------------------------------- */
.pub-notice-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  margin-bottom: 18px;
}
.pub-notice-neutral { background: rgba(105, 79, 60, .09); color: var(--pub-ink-2); }
.pub-notice-success { background: rgba(56, 99, 74, .16); color: var(--pub-success); box-shadow: 0 0 0 5px rgba(56, 99, 74, .07); }
.pub-notice-warning { background: rgba(186, 116, 68, .18); color: #8e5127; box-shadow: 0 0 0 5px rgba(186, 116, 68, .08); }
.pub-notice-danger  { background: rgba(176, 57, 47, .14); color: var(--pub-danger); box-shadow: 0 0 0 5px rgba(176, 57, 47, .06); }

/* ---- receipt link (thank-you page) -----------------------------------
   The link is the respondent's only way back to their own data, so it gets a
   surface of its own rather than a line of fine print. */
.pub-receipt {
  margin-top: 26px;
  padding: 16px 18px;
  border: 1px dashed rgba(105, 79, 60, .28);
  border-radius: 14px;
  background: rgba(255, 255, 255, .5);
  text-align: left;
}
.pub-receipt-link {
  display: block;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.6;
  word-break: break-all;
  color: var(--pub-link);
}
.pub-receipt-copy { height: 34px; padding: 0 12px; font-size: 13px; margin-top: 12px; }

/* ---- answer rows (receipt) ------------------------------------------- */
.pub-rows {
  background: rgba(255, 255, 255, .62);
  border: 1px solid var(--pub-line);
  border-radius: 14px;
  padding: 2px 18px;
  margin-top: 24px;
}
.pub-row {
  display: grid;
  grid-template-columns: 190px 1fr;
  gap: 18px;
  padding: 12px 0;
  border-bottom: 1px solid var(--pub-line-soft);
}
.pub-row:last-child { border-bottom: 0; }
.pub-row dt { color: var(--pub-muted); font-size: 13px; }
.pub-row dd { margin: 0; font-size: 14px; white-space: pre-wrap; word-break: break-word; }
.pub-rows-empty { padding: 16px 0; color: var(--pub-muted); font-size: 14px; }

/* ---- motion ----------------------------------------------------------
   Everything below is CSS-only. Most of these pages ship no JavaScript at all —
   the 404, the expired invitation, the two-step challenge — so the entrance cannot
   depend on a script having run.

   One rule governs the whole section: opacity: 0 is only ever written inside a
   @keyframes block, never as a static declaration. A browser that does not run the
   animation (reduced motion, an old engine, a stylesheet that arrives half-parsed)
   ignores the animation property entirely and renders the element at its natural
   opacity. The content is therefore visible by default and the motion is additive,
   which is the only safe way to fade something in from nothing. */

@keyframes pub-panel-in {
  from { opacity: 0; transform: translateY(12px) scale(.985); }
  to   { opacity: 1; transform: none; }
}
@keyframes pub-rise {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: none; }
}
@keyframes pub-step-in {
  from { opacity: 0; transform: translateY(6px); }
  to   { opacity: 1; transform: none; }
}
@keyframes pub-row-in {
  from { opacity: 0; transform: translateY(5px); }
  to   { opacity: 1; transform: none; }
}
/* Calm: no overshoot. Used for neutral, warning and danger — a bounce on an error
   reads as flippant. */
@keyframes pub-medallion-in {
  from { opacity: 0; transform: scale(.86); }
  to   { opacity: 1; transform: none; }
}
/* One controlled overshoot, success only. */
@keyframes pub-medallion-pop {
  0%   { opacity: 0; transform: scale(.72); }
  58%  { opacity: 1; transform: scale(1.055); }
  100% { opacity: 1; transform: none; }
}
@keyframes pub-label-swap {
  from { opacity: 0; transform: translateY(3px); }
  to   { opacity: 1; transform: none; }
}

/* Page entrance. The panel leads; the brand and the eyebrow start one and two
   stagger steps later on shortened durations, so all three settle together at
   --pub-motion-reveal. A utility page, not a title card. */
.pub-panel {
  animation: pub-panel-in var(--pub-motion-reveal) var(--ease-entrance) both;
}
.pub-brand {
  animation: pub-rise calc(var(--pub-motion-reveal) - var(--pub-stagger)) var(--ease-entrance)
    var(--pub-stagger) both;
}
.pub-eyebrow, .pub-tagline {
  animation: pub-rise calc(var(--pub-motion-reveal) - var(--pub-stagger) * 2) var(--ease-entrance)
    calc(var(--pub-stagger) * 2) both;
}

/* Content stagger. The container class is .pub-panel itself, so every public page —
   including the ones rendered from files this stylesheet does not own — gets the
   sequence without any per-page markup. Heading, lead, then each subsequent child.
   Capped at five steps: a long receipt should not cascade forever. */
.pub-panel > * {
  animation: pub-step-in calc(var(--pub-motion) * 2) var(--ease-entrance) both;
  animation-delay: calc(var(--pub-stagger) * 5);
}
.pub-panel > *:nth-child(1) { animation-delay: calc(var(--pub-stagger) * 1); }
.pub-panel > *:nth-child(2) { animation-delay: calc(var(--pub-stagger) * 2); }
.pub-panel > *:nth-child(3) { animation-delay: calc(var(--pub-stagger) * 3); }
.pub-panel > *:nth-child(4) { animation-delay: calc(var(--pub-stagger) * 4); }

/* The medallion is child one on every notice page, so these must out-rank the
   :nth-child(1) delay above — equal specificity, later in the source. */
.pub-panel > .pub-notice-icon {
  animation: pub-medallion-in calc(var(--pub-motion) * 2) var(--ease-entrance)
    var(--pub-stagger) both;
}
.pub-panel > .pub-notice-icon.pub-notice-success {
  animation-name: pub-medallion-pop;
  animation-duration: var(--pub-motion-reveal);
}

/* Answer rows reveal in sequence, starting once the list container has settled.
   A tighter step than the panel stagger, because there can be a lot of them. The
   --pub-i default caps the cascade: every row past the tenth shares one delay, so a
   fifty-answer receipt does not keep trickling in for four seconds. */
.pub-row {
  --pub-i: 10;
  animation: pub-row-in calc(var(--pub-motion) * 1.6) var(--ease-entrance) both;
  animation-delay: calc(var(--pub-stagger) * 5 + var(--pub-stagger) * .5 * var(--pub-i));
}
.pub-row:nth-child(1) { --pub-i: 0; }
.pub-row:nth-child(2) { --pub-i: 1; }
.pub-row:nth-child(3) { --pub-i: 2; }
.pub-row:nth-child(4) { --pub-i: 3; }
.pub-row:nth-child(5) { --pub-i: 4; }
.pub-row:nth-child(6) { --pub-i: 5; }
.pub-row:nth-child(7) { --pub-i: 6; }
.pub-row:nth-child(8) { --pub-i: 7; }
.pub-row:nth-child(9) { --pub-i: 8; }
.pub-row:nth-child(10) { --pub-i: 9; }

/* The copy button's label swap. guards.js stamps data-copy-label on the button the
   first time it copies and never removes it, so that attribute appearing is the one
   CSS-visible edge of the swap — enough to carry the "Copied" label in on a slide
   rather than snapping it. Deliberately no fill-mode: once it has run the button
   returns to the normal cascade, so :hover and :active transforms keep working. */
[data-copy-link][data-copy-label] {
  animation: pub-label-swap calc(var(--pub-motion) * 1.5) var(--ease-entrance);
}

@media (max-width: 560px) {
  .pub-row { grid-template-columns: 1fr; gap: 4px; }
  .pub-row dt { font-size: 12px; }
}
@media (max-width: 520px) {
  .pub-body { padding: 20px; }
  .pub-body.pub-flow { padding-top: 32px; }
  .pub-panel { padding: 32px 24px 28px; border-radius: 20px; }
  .pub-panel::before { left: 24px; right: 24px; }
  .pub-panel h1 { font-size: 25px; }
  .pub-brand { margin-left: 4px; }
  .pub-eyebrow { margin-left: 4px; }
  .pub-actions .btn-primary, .pub-actions .btn-secondary { flex: 1 1 auto; }
}

/* ---- reduced motion --------------------------------------------------
   Collapsing durations is not enough here. These entrances start from opacity: 0
   inside their keyframes, so an animation that is merely made instant still has to
   *run* to reach opacity 1. The end state is therefore written out directly:
   animation: none drops the keyframes altogether and the element is left visible,
   opaque and untransformed with no frame of motion at all. */
@media (prefers-reduced-motion: reduce) {
  .pub-brand,
  .pub-panel,
  .pub-eyebrow,
  .pub-tagline,
  .pub-panel > *,
  .pub-panel > .pub-notice-icon,
  .pub-panel > .pub-notice-icon.pub-notice-success,
  .pub-row,
  [data-copy-link][data-copy-label] {
    animation: none !important;
    opacity: 1 !important;
    transform: none !important;
  }
  /* !important and the :hover / :active selectors spelled out, because the press rule
     above sets transition-duration at a higher specificity than a bare .btn-primary. */
  .btn-primary, .btn-secondary, .input,
  .btn-primary:hover, .btn-secondary:hover,
  .btn-primary:active, .btn-secondary:active,
  .input:focus {
    transition: none !important;
  }
  .btn-primary:hover, .btn-secondary:hover,
  .btn-primary:active, .btn-secondary:active { transform: none !important; }
}

/* ---- print ----------------------------------------------------------- */
@media print {
  /* A sheet is rendered once, at an unknowable moment — possibly while the entrance
     is still mid-flight, possibly before it starts. Nothing may reach paper faded,
     offset or scaled, so every animation and transition on the page is dropped and
     the final state forced, rather than listing the animated selectors and hoping
     the list stays complete. */
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
    opacity: 1 !important;
    transform: none !important;
    filter: none !important;
  }

  .pub-body { display: block; min-height: 0; padding: 0; background: #fff; }
  .pub-body::before, .pub-body::after { display: none; }
  .pub-card { max-width: none; }
  .pub-panel { border: 0; border-radius: 0; box-shadow: none; background: #fff; padding: 0; backdrop-filter: none; }
  .pub-panel::before { display: none; }
  .pub-no-print { display: none !important; }
  .pub-rows { background: #fff; }
}
`;

/* ---------- icons ----------
   Local rather than imported from ui/icons: those are sized for the 16px admin
   chrome, these anchor a 44px status medallion. */

type PubIcon = FC<{ size?: number }>;

function pubIcon(body: Child): PubIcon {
  return ({ size = 22 }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width={1.8}
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {body}
    </svg>
  );
}

export const PubIconCheck = pubIcon(<path d="M20 6 9 17l-5-5" />);
export const PubIconAlert = pubIcon(
  <path d="M12 9v4M12 17h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
);
export const PubIconClock = pubIcon(<g><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></g>);
export const PubIconSearch = pubIcon(<g><circle cx="11" cy="11" r="7" /><path d="m20 20-3.6-3.6" /></g>);
export const PubIconShield = pubIcon(<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />);
export const PubIconLock = pubIcon(
  <g><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></g>
);

/* ---------- shell ---------- */

export type PublicShellProps = {
  /** Browser title. " · FormRelay" is appended. */
  title: string;
  /** Mono caption under the panel. Pass "" to omit. */
  eyebrow?: string;
  /** Centred line below the eyebrow. */
  tagline?: string;
  /** Widen the panel for content-heavy pages. */
  wide?: boolean;
  /** Top-align rather than centre, for pages whose height varies with content. */
  flow?: boolean;
  /** Keep the page out of search results (receipts, invitations, challenges). */
  noindex?: boolean;
  extraCss?: string;
  bodyEnd?: Child;
};

export const PublicShell: FC<PropsWithChildren<PublicShellProps>> = ({
  title,
  eyebrow = "PRIVATE FORM INFRASTRUCTURE",
  tagline,
  wide,
  flow,
  noindex,
  extraCss,
  bodyEnd,
  children,
}) => (
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      {noindex ? <meta name="robots" content="noindex, nofollow" /> : null}
      <link rel="icon" href="/assets/brand-mark.png" type="image/png" />
      <link rel="apple-touch-icon" href="/assets/brand-mark.png" />
      <title>{title} · FormRelay</title>
      <style>{raw(extraCss ? PUBLIC_CSS + extraCss : PUBLIC_CSS)}</style>
    </head>
    <body>
      <div class={`pub-body${flow ? " pub-flow" : ""}`}>
        <div class={`pub-card${wide ? " pub-wide" : ""}`}>
          <div class="pub-brand">
            <a href="/" aria-label="FormRelay home">
              <img class="brand-lockup brand-lockup-auth" src="/assets/formrelay-logo.png" alt="formrelay" />
            </a>
          </div>
          <div class="pub-panel">{children}</div>
          {eyebrow ? <span class="pub-eyebrow">{eyebrow}</span> : null}
          {tagline ? <p class="pub-muted pub-small pub-mt16 pub-center pub-tagline">{tagline}</p> : null}
        </div>
      </div>
      {bodyEnd}
    </body>
  </html>
);

/* ---------- notice ---------- */

export type NoticeTone = "neutral" | "success" | "warning" | "danger";

const TONE_ICON: Record<NoticeTone, PubIcon> = {
  neutral: PubIconSearch,
  success: PubIconCheck,
  warning: PubIconClock,
  danger: PubIconAlert,
};

/**
 * The one status screen. Every dead end a respondent, invitee, or visitor can reach —
 * a closed form, a spent receipt link, an expired invitation, a 404 — renders through
 * here, so they all carry the same brand instead of a bare line of `c.text()`.
 */
export const NoticePage: FC<
  PropsWithChildren<{
    title: string;
    /** Browser title, when it should differ from the heading. */
    docTitle?: string;
    body?: Child;
    tone?: NoticeTone;
    icon?: Child;
    actions?: Child;
    fine?: Child;
  }>
> = ({ title, docTitle, body, tone = "neutral", icon, actions, fine, children }) => {
  const ToneIcon = TONE_ICON[tone];
  return (
    <PublicShell title={docTitle ?? title} noindex>
      <div class={`pub-notice-icon pub-notice-${tone}`}>{icon ?? <ToneIcon />}</div>
      <h1>{title}</h1>
      {body ? <p class="pub-lead">{body}</p> : null}
      {children}
      {actions ? <div class="pub-actions">{actions}</div> : null}
      {fine ? <p class="pub-fine pub-mt24">{fine}</p> : null}
    </PublicShell>
  );
};
