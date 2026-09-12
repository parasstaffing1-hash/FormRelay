/**
 * Design tokens.
 *
 * Every visual decision in the product resolves to one of these. Components reference
 * tokens, never raw values, so density, rhythm, and colour stay consistent as pages are
 * added. Kept in its own module so the token layer can be read without wading through
 * component CSS.
 *
 * Scales are deliberately short. A long scale is the same as no scale: if there are
 * fourteen font sizes, nobody can pick the right one.
 */
/**
 * Self-hosted webfonts.
 *
 * Instrument Sans and Instrument Serif, SIL OFL 1.1 (licences alongside the files in
 * public/assets/fonts). Self-hosted rather than pulled from a CDN because the CSP
 * declares `font-src 'self'` -- a Google Fonts link would be blocked, and same-origin
 * is faster anyway with no third-party connection to set up.
 *
 * Both are variable, so one file per style covers 400-700 and the UI can use real
 * weights instead of the synthetic ones a static family forces.
 *
 * `swap` over `block`: text is readable in the fallback immediately and reflows once,
 * which beats a flash of nothing on a slow connection. The fallback stack is metric-
 * adjacent so that reflow stays small.
 *
 * The unicode-range split is Google's own: a page of English never downloads the
 * latin-ext file at all, and a name with an accent in it pulls the extra 11KB only
 * when one actually appears.
 */
export const FONT_FACES = String.raw`
@font-face {
  font-family: "Instrument Sans";
  font-style: normal;
  font-weight: 400 700;
  font-display: swap;
  src: url("/assets/fonts/instrument-sans-normal-latin.woff2") format("woff2");
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
@font-face {
  font-family: "Instrument Sans";
  font-style: normal;
  font-weight: 400 700;
  font-display: swap;
  src: url("/assets/fonts/instrument-sans-normal-latin-ext.woff2") format("woff2");
  unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF;
}
@font-face {
  font-family: "Instrument Sans";
  font-style: italic;
  font-weight: 400 700;
  font-display: swap;
  src: url("/assets/fonts/instrument-sans-italic-latin.woff2") format("woff2");
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
@font-face {
  font-family: "Instrument Sans";
  font-style: italic;
  font-weight: 400 700;
  font-display: swap;
  src: url("/assets/fonts/instrument-sans-italic-latin-ext.woff2") format("woff2");
  unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF;
}
@font-face {
  font-family: "Instrument Serif";
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url("/assets/fonts/instrument-serif-normal-latin.woff2") format("woff2");
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
@font-face {
  font-family: "Instrument Serif";
  font-style: italic;
  font-weight: 400;
  font-display: swap;
  src: url("/assets/fonts/instrument-serif-italic-latin.woff2") format("woff2");
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
`;

export const TOKENS = String.raw`
:root {
  /* ---- spacing: 4px grid ---------------------------------------------- */
  --space-0: 0px;
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;
  --space-16: 64px;

  /* ---- typography ------------------------------------------------------
     One family, four real weights. Synthetic weights (450, 550, 650) are not
     present in system UI fonts and get faked inconsistently per platform. */
  --font-ui: "Instrument Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
  --font-display: "Instrument Serif", Georgia, "Times New Roman", serif;
  --font-mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;

  --weight-normal: 400;
  --weight-medium: 500;
  --weight-semibold: 600;
  --weight-bold: 700;

  --text-display: 28px;   --leading-display: 34px;
  --text-h1: 22px;        --leading-h1: 28px;
  --text-h2: 17px;        --leading-h2: 24px;
  --text-h3: 15px;        --leading-h3: 22px;
  --text-h4: 14px;        --leading-h4: 20px;
  --text-body: 14px;      --leading-body: 21px;
  --text-body-sm: 13px;   --leading-body-sm: 19px;
  --text-label: 12px;     --leading-label: 16px;
  --text-caption: 12px;   --leading-caption: 16px;
  --text-meta: 11px;      --leading-meta: 15px;

  --tracking-tight: -0.02em;
  --tracking-snug: -0.01em;
  --tracking-normal: 0;

  /* ---- radius ---------------------------------------------------------- */
  --radius-sm: 3px;
  --radius-md: 4px;
  --radius-lg: 6px;
  --radius-xl: 8px;
  --radius-full: 999px;

  /* ---- control sizing -------------------------------------------------- */
  --control-sm: 28px;
  --control-md: 32px;
  --control-lg: 38px;
  --icon-sm: 14px;
  --icon-md: 16px;
  --icon-lg: 20px;

  /* ---- layout ---------------------------------------------------------- */
  --page-max: 1040px;
  --page-max-wide: 1400px;
  --page-gutter: 32px;
  --sidebar-width: 240px;
  --topbar-height: 48px;

  /* ---- colour: one ink, composed at different strengths ----------------
     A Notion-style ramp: a single warm near-black (#37352F) laid over white at
     varying alpha, rather than a set of independently chosen greys. Everything
     tints toward the same hue, which is what stops a neutral UI looking muddy.

     The alphas are not Notion's own. Notion's secondary text sits at .65 (4.18:1)
     and its tertiary at .5 (2.81:1) — both under the 4.5:1 floor for normal text.
     The tiers here are set at .84 and .72, measured on BOTH the white page and the
     #F7F6F3 panel, so hierarchy comes from weight and size rather than from text
     nobody can read. */
  --background: #ffffff;
  --foreground: #37352f;
  --surface: #ffffff;
  --surface-subtle: #f7f6f3;
  --surface-raised: #ffffff;
  --muted: rgba(55, 53, 47, 0.055);
  --muted-hover: rgba(55, 53, 47, 0.08);
  --muted-foreground: rgba(55, 53, 47, 0.84);   /* 7.45:1 on white, 7.01 on panel */
  --subtle-foreground: rgba(55, 53, 47, 0.72);  /* 5.11:1 on white, 4.93 on panel */
  --border: rgba(55, 53, 47, 0.09);
  --border-subtle: rgba(55, 53, 47, 0.055);
  --border-strong: rgba(55, 53, 47, 0.16);

  /* Notion's blue is #2383E2, which is 3.88:1 on white — fine as a fill behind
     white text, short of AA as text on the page. Text uses the deeper tone; the
     bright one stays for fills and rings, where the 3:1 non-text floor applies. */
  --primary: #2383e2;
  --primary-hover: #1a6dbe;
  --primary-active: #155a9d;
  --primary-foreground: #ffffff;
  --primary-subtle: rgba(35, 131, 226, 0.09);
  --primary-ring: rgba(35, 131, 226, 0.36);

  --success: #0f7b55;
  --success-foreground: #0b6647;
  --success-subtle: rgba(15, 123, 85, 0.10);
  --warning-foreground: #8a5a00;
  --warning-subtle: rgba(203, 145, 47, 0.13);
  --danger: #c4453d;
  --danger-hover: #a83a33;
  --danger-foreground: #a8392f;
  --danger-subtle: rgba(196, 69, 61, 0.10);

  /* ---- elevation -------------------------------------------------------
     Flat by default. Depth is reserved for surfaces that float above the page. */
  --shadow-xs: 0 0 0 1px rgba(15, 15, 15, 0.04);
  --shadow-sm: 0 0 0 1px rgba(15, 15, 15, 0.05), 0 2px 4px rgba(15, 15, 15, 0.06);
  --shadow-md: 0 0 0 1px rgba(15, 15, 15, 0.05), 0 3px 6px rgba(15, 15, 15, 0.10), 0 9px 24px rgba(15, 15, 15, 0.10);
  --shadow-lg: 0 0 0 1px rgba(15, 15, 15, 0.05), 0 8px 16px rgba(15, 15, 15, 0.10), 0 20px 48px rgba(15, 15, 15, 0.16);
  --glass-border: rgba(55, 53, 47, 0.09);
  --glass-highlight: rgba(255, 255, 255, 0.70);

  /* ---- motion ----------------------------------------------------------
     Transform and opacity only, so nothing triggers layout.

     Two registers. UI motion is short and functional — a menu opening owes the
     user speed, not choreography. Expressive motion (scroll-linked scenes, first
     reveals, hero entrances) is slower and decelerates hard, which is what reads
     as "settling into place" rather than "arriving".

     The curves are asymmetric on purpose: things leave faster than they enter,
     because an exit the user already asked for should not make them wait. */
  --ease: cubic-bezier(0.2, 0, 0.13, 1);
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in-out: ease-in-out;
  --motion-fast: 120ms;
  --motion: 180ms;
  --motion-slow: 240ms;

  /* Expressive register. */
  --ease-entrance: cubic-bezier(0.22, 1, 0.36, 1);   /* deceleration, for things arriving */
  --ease-exit: cubic-bezier(0.4, 0, 1, 1);           /* acceleration, for things leaving */
  --ease-emphasis: cubic-bezier(0.65, 0, 0.35, 1);   /* symmetric, for A-to-B moves */
  /* One controlled overshoot. Used for confirmations, never for anything the
     user repeats often — a bounce is charming once and irritating on the tenth try. */
  --ease-spring: linear(
    0, 0.006, 0.025, 0.101, 0.539 0.35, 0.826 0.45, 0.94, 1.007, 1.033,
    1.035, 1.026, 1.014 0.8, 1.001, 0.998, 1
  );

  --motion-reveal: 640ms;
  --motion-scene: 900ms;
  /* Stagger between siblings in a revealing group. Long enough to read as a
     sequence, short enough that the last item is not still waiting. */
  --motion-stagger: 70ms;

  --focus-ring: 0 0 0 2px var(--background), 0 0 0 4px var(--primary-ring);

  color-scheme: light;
}

[data-theme="dark"] {
  --background: #191919;
  --foreground: rgba(255, 255, 255, 0.81);     /* 11.7:1 on the ground */
  --surface: #202020;
  --surface-subtle: #1e1e1e;
  --surface-raised: #252525;
  --muted: rgba(255, 255, 255, 0.055);
  --muted-hover: rgba(255, 255, 255, 0.09);
  --muted-foreground: rgba(255, 255, 255, 0.65);  /* 8.0:1 */
  --subtle-foreground: rgba(255, 255, 255, 0.52); /* 5.5:1 */
  --border: rgba(255, 255, 255, 0.094);
  --border-subtle: rgba(255, 255, 255, 0.055);
  --border-strong: rgba(255, 255, 255, 0.16);

  --primary: #4b8bf5;
  --primary-hover: #5d97f7;
  --primary-active: #3f7de0;
  --primary-foreground: #0d1220;
  --primary-subtle: rgba(75, 139, 245, 0.16);
  --primary-ring: rgba(75, 139, 245, 0.40);

  --success-foreground: #6fc394;
  --success-subtle: rgba(111, 195, 148, 0.14);
  --warning-foreground: #dcae62;
  --warning-subtle: rgba(220, 174, 98, 0.14);
  --danger: #e0796f;
  --danger-hover: #e88a80;
  --danger-foreground: #e0796f;
  --danger-subtle: rgba(224, 121, 111, 0.14);

  --shadow-xs: 0 1px 2px rgba(0, 0, 0, 0.30);
  --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.40), 0 1px 2px rgba(0, 0, 0, 0.30);
  --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.45), 0 2px 4px rgba(0, 0, 0, 0.30);
  --shadow-lg: 0 12px 32px rgba(0, 0, 0, 0.55), 0 4px 8px rgba(0, 0, 0, 0.35);
  --glass-border: rgba(255, 255, 255, 0.10);
  --glass-highlight: rgba(255, 255, 255, 0.05);

  color-scheme: dark;
}

@media (max-width: 900px) {
  :root { --page-gutter: 20px; }
}
@media (max-width: 420px) {
  :root { --page-gutter: 16px; }
}

/* One place to honour the OS setting. Durations collapse rather than animations
   being removed, so anything that depends on a transitionend still fires and no
   element is left stranded mid-state. Scroll-linked scenes read this flag in JS
   and cut to their end positions instead of scrubbing. */
@media (prefers-reduced-motion: reduce) {
  :root {
    --motion-fast: 1ms;
    --motion: 1ms;
    --motion-slow: 1ms;
    --motion-reveal: 1ms;
    --motion-scene: 1ms;
    --motion-stagger: 0ms;
    --ease-spring: linear(0, 1);
  }
  *, *::before, *::after {
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 1ms !important;
    scroll-behavior: auto !important;
  }
}
`;
