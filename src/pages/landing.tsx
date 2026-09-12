import type { FC } from "hono/jsx";
import { FONT_FACES } from "../ui/tokens";
import { raw } from "hono/html";

/* ================= public landing =================
   The page is a single scroll instrument. A pinned four-scene story carries the
   pitch, then the flow opens into product detail: how it works, the paste-this
   integration moment, the exact payload a webhook receives, capabilities, who it
   suits, and answers to the questions people actually ask.

   Motion rules that keep it from feeling mechanical:
     - every scroll-linked value is damped (a rAF loop lerps `current` toward
       `target`), so the page glides rather than snapping to the scrollbar;
     - one rAF loop, one passive scroll listener, all layout reads batched into
       measureLayout() and never performed during the write phase;
     - IntersectionObserver gates the expensive per-section work;
     - every animated property is transform / opacity / filter / clip-path.

   The page is readable with JS off: the story is a plain vertical stack and every
   reveal starts visible. JS opts into the motion layer by adding `motion-ready`
   to <html>; `prefers-reduced-motion` opts back out to `motion-static`. */

/** A syntax-coloured run: [className, text]. An empty class renders as bare text. */
type Tok = [string, string];

const P = (s: string): Tok => ["tok-p", s];
const T = (s: string): Tok => ["tok-t", s];
const A = (s: string): Tok => ["tok-a", s];
const K = (s: string): Tok => ["tok-k", s];
const S = (s: string): Tok => ["tok-s", `"${s}"`];
const X = (s: string): Tok => ["", s];
const C = (s: string): Tok => ["tok-c", s];

/* Tokens render as ordinary JSX text nodes, so the renderer does the escaping and
   `origin` can never inject markup. Lines are joined with explicit newlines rather
   than relying on JSX to preserve source whitespace inside <pre>. */
const htmlSnippet = (origin: string): Tok[][] => [
  [P("<"), T("form"), X(" "), A("action"), P("="), S(`${origin}/f/XXXXXX`), X(" "), A("method"), P("="), S("POST"), P(">")],
  [X("  "), P("<"), T("input"), X(" "), A("name"), P("="), S("email"), X(" "), A("type"), P("="), S("email"), X(" "), A("required"), P(">")],
  [X("  "), P("<"), T("textarea"), X(" "), A("name"), P("="), S("message"), P("></"), T("textarea"), P(">")],
  [],
  [X("  "), P("<"), T("input"), X(" "), A("name"), P("="), S("_gotcha"), X(" "), A("hidden"), P(">")],
  [],
  [X("  "), P("<"), T("button"), P(">"), X("Send"), P("</"), T("button"), P(">")],
  [P("</"), T("form"), P(">")],
];

const fetchSnippet = (origin: string): Tok[][] => [
  [K("const"), X(" res "), P("="), X(" "), K("await"), X(" "), T("fetch"), P("("), S(`${origin}/f/XXXXXX`), P(", {")],
  [X("  "), A("method"), P(":"), X(" "), S("POST"), P(",")],
  [X("  "), A("headers"), P(":"), X(" { "), S("Content-Type"), P(":"), X(" "), S("application/json"), X(" }"), P(",")],
  [X("  "), A("body"), P(":"), X(" JSON"), P("."), T("stringify"), P("({"), X(" email"), P(","), X(" message "), P("}),")],
  [P("});")],
  [],
  [C('// { ok: true, receipt: "…/r/<token>" }')],
  [K("const"), X(" "), P("{"), X(" ok"), P(","), X(" receipt "), P("}"), X(" "), P("="), X(" "), K("await"), X(" res"), P("."), T("json"), P("();")],
];

/* The JSON response is selected by Content-Type, not by Accept -- posting form
   fields with an Accept header still returns the thank-you page, so this example
   sends a JSON body like the fetch one above. */
const curlSnippet = (origin: string): Tok[][] => [
  [T("curl"), X(" "), A("-X"), X(" POST "), S(`${origin}/f/XXXXXX`), X(" "), P("\\")],
  [X("  "), A("-H"), X(" "), S("Content-Type: application/json"), X(" "), P("\\")],
  [X("  "), A("-d"), X(" "), S('{"email":"ada@example.com","message":"Looks good"}')],
  [],
  [C('# {"ok":true,"receipt":"…/r/<token>"}')],
];

const payloadSnippet = (): Tok[][] => [
  [P("{")],
  [X("  "), A('"event"'), P(":"), X(" "), S("submission.created"), P(",")],
  [X("  "), A('"sent_at"'), P(":"), X(" "), S("2026-09-11T10:24:05.118Z"), P(",")],
  [X("  "), A('"form"'), P(": {")],
  [X("    "), A('"id"'), P(":"), X(" "), S("XXXXXX"), P(","), X(" "), A('"name"'), P(":"), X(" "), S("Contact us")],
  [X("  "), P("},")],
  [X("  "), A('"submission"'), P(": {")],
  [X("    "), A('"id"'), P(":"), X(" "), K("1042"), P(",")],
  [X("    "), A('"data"'), P(": {")],
  [X("      "), A('"email"'), P(":"), X(" "), S("ada@example.com"), P(",")],
  [X("      "), A('"message"'), P(":"), X(" "), S("Looks good")],
  [X("    "), P("},")],
  [X("    "), A('"created_at"'), P(":"), X(" "), K("1757586245118")],
  [X("  "), P("}")],
  [P("}")],
];

const STEPS: [string, string, string][] = [
  ["01", "Create an endpoint", "Name a form in the dashboard. You get back a URL — that is the whole setup."],
  ["02", "Point HTML at it", "Any form, any framework, any static host. No client library, no build step."],
  ["03", "Own what arrives", "Every response is searchable in your inbox, deliverable to your webhooks, and exportable as CSV or JSON whenever you want it."],
];

const SPECS: [string, string][] = [
  ["Spam control", "Honeypot traps, per-IP rate limiting, a bot challenge, and an optional CAPTCHA."],
  ["Delivery", "Email notifications and HMAC-signed webhooks with a full delivery log."],
  ["Form building", "Multi-page flows, conditional logic, save and resume, and custom themes."],
  ["Data out", "JSON API, CSV export, and a shared inbox your team can actually work from."],
  ["Integrity", "Every response gets a tamper-evident receipt, so a stored record can be proven unchanged later."],
  ["Access", "Invite your team with roles, hide sensitive fields from whoever should not see them, and keep a record of who changed what."],
];

/* Mirrors the real sidebar, in the real order. */
const APP_NAV: [string, boolean][] = [
  ["Home", false], ["Forms", false], ["Submissions", true], ["Contacts", false],
  ["Workflows", false], ["Webhooks", false], ["Files", false], ["Recovery", false],
  ["Members", false], ["Settings", false],
];

/* Status words are the ones the product actually uses. */
const APP_ROWS: [string, string, string, string, string, string][] = [
  ["Ada Lovelace", "ada@example.com", "Contact us", "2m", "Delivered", "ok"],
  ["Noah Price", "noah@example.com", "Product feedback", "14m", "Delivered", "ok"],
  ["Maya Okafor", "maya@example.com", "Job application", "1h", "File saved", "info"],
  ["Jordan Wu", "jordan@example.com", "Contact us", "3h", "Spam", "bad"],
  ["Priya Raman", "priya@example.com", "Product feedback", "5h", "Delivered", "ok"],
];

const PRODUCT_NOTES: [string, string][] = [
  ["Filter and search", "Narrow by form, date, or field value. Saved as a URL you can send to someone."],
  ["Delivery log", "Every webhook attempt, its response code, and a replay button for the ones that failed."],
  ["Export", "CSV for a spreadsheet, JSON for a script. The same rows the API returns."],
];

const PAYLOAD_FIELDS: [string, string][] = [
  ["event", "What happened. A submission arrives as submission.created; a test send from the dashboard uses webhook.test."],
  ["form", "The id and name of the form the response belongs to, so one receiver can serve many forms."],
  ["submission.id", "The row id — the same one the inbox, the CSV export, and the JSON API use."],
  ["submission.data", "Every field your form posted, keyed by its name attribute. Nothing is renamed or reshaped."],
  ["submission.created_at", "When the response was received, in milliseconds since the Unix epoch. Note milliseconds, not seconds — parsing it as seconds lands you in 1970."],
];

const PAYLOAD_HEADERS: [string, string][] = [
  ["Content-Type", "application/json"],
  ["X-FormRelay-Event", "submission.created"],
  ["X-FormRelay-Signature", "sha256=<signature of the request body>"],
];

const AUDIENCE: [string, string, string][] = [
  ["01", "Static sites", "Astro, Hugo, Eleventy, or hand-written HTML. Point the action at your endpoint and deploy — there is no server to run alongside it."],
  ["02", "Marketing pages", "Contact, waitlist, and demo-request forms that need spam control and a notification, not a whole CRM."],
  ["03", "Internal tools", "Requests, approvals, and intake queues with a shared inbox, tagging workflows, and an append-only audit log."],
  ["04", "Client work", "Hand the client a dashboard they can log into themselves, with CSV export and API access from day one."],
];

const FAQ: [string, string][] = [
  [
    "Do I need a client library?",
    "No. FormRelay accepts a normal HTML form post, so the integration is an action attribute. If you would rather submit with JavaScript, send JSON or FormData to the same URL and it answers with JSON instead of a redirect.",
  ],
  [
    "Where does the data actually live?",
    "In your workspace, which only your team can reach. Every response is exportable as CSV or JSON at any time and deletable at any time — including by the person who submitted it, through the receipt link they are given. There is no export fee and no lock-in period.",
  ],
  [
    "How is spam handled?",
    "Four layers, on by default: hidden honeypot fields, per-IP rate limiting, a browser challenge that costs bots more than it costs people, and an optional CAPTCHA. Flagged responses are filed and labelled rather than silently dropped, so you can see what was stopped and why — and rescue anything caught by mistake.",
  ],
  [
    "Can I verify a webhook really came from my endpoint?",
    "Yes. Every delivery carries X-FormRelay-Signature, an HMAC-SHA256 of the exact request body signed with that webhook's secret. Failed deliveries retry on a backoff, and the whole delivery log is visible in the dashboard.",
  ],
  [
    "What does it cost?",
    "Nothing while you are trying it. Create a workspace, connect a form, and use it for real — there is no card at signup and no trial clock. If your volume grows past the free tier we will tell you before anything changes, and your export works the same either way.",
  ],
  [
    "How do I get responses back out?",
    "CSV export, the JSON API under /api/v1 with a bearer token, or a webhook to your own service. Every response also has a tamper-evident receipt backed by a hash chain, so a stored record can be checked later.",
  ],
];

const ArrowRight = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13" /><path d="m12 5 7 7-7 7" /></svg>
);

/* ================= self-playing product demos =================
   Four small loops that show the product doing a thing rather than describing it.
   Two rules hold all of them together:

     1. The RESTING styles are the finished frame. Nothing here depends on a
        keyframe having run: a browser that never animates, and anyone on
        prefers-reduced-motion, gets a still of the outcome instead of an empty
        box. The keyframes start somewhere else and come back.
     2. Nothing animates while its card is off screen. landing.js toggles
        `is-playing` from an IntersectionObserver and the CSS parks every
        animation in a card that does not have it.

   The stages are aria-hidden -- they are illustrations of what the caption says,
   and a screen reader walking a fake inbox row by row learns nothing. */

/** Index 2 is the row that gets dragged; 0 and 1 part to make room for it. */
const FX_QUEUE: [string, string, string, string, string][] = [
  ["AL", "Ada Lovelace", "Contact us", "new", ""],
  ["NP", "Noah Price", "Product feedback", "tagged", "mute"],
  ["PR", "Priya Raman", "Demo request", "priority", ""],
  ["JW", "Jordan Wu", "Contact us", "spam", "mute"],
];

/** The slash menu. The match sits third so filtering has somewhere to travel from. */
const FX_MENU: [string, boolean][] = [
  ["Tag as lead", false],
  ["Export CSV", false],
  ["Send to webhook", true],
  ["Mark as spam", false],
  ["Email the team", false],
];

const FX_PICKS: [string, string][] = [
  ["ada@example.com", "2m"],
  ["noah@example.com", "14m"],
  ["maya@example.com", "1h"],
  ["priya@example.com", "5h"],
];

const CursorArrow = () => (
  <svg width="13" height="16" viewBox="0 0 13 16" aria-hidden="true"><path d="M1 1.1 11.6 8.6 6.6 9.2 4.5 13.9z" fill="currentColor" stroke="#fff" stroke-width="1.1" stroke-linejoin="round" /></svg>
);

/* 1. Blocks assembling. The signature Notion motion, doing the one thing an inbox
      queue is actually for: the third response is picked up by its handle, the two
      above it part to open a slot, it drops in at the top, and after a beat the
      whole move runs backwards. Out-and-back is what makes the loop seamless --
      teleporting the row home at 100% would read as a glitch every cycle. */
const DemoDrag = () => (
  <div class="fx-stage fx-drag" aria-hidden="true">
    <div class="fx-rows">
      {FX_QUEUE.map(([ini, who, form, chip, tone], i) => (
        <div class={`fx-row${i === 2 ? " fx-row-lift" : ""}${i < 2 ? " fx-row-part" : ""}`}>
          <span class="fx-plus">+</span>
          <span class="fx-grip">⠿</span>
          <span class="fx-av">{ini}</span>
          <span class="fx-who"><b>{who}</b><i>{form}</i></span>
          <span class={`fx-chip ${tone}`}>{chip}</span>
        </div>
      ))}
    </div>
  </div>
);

/* 2. A slash command typing itself in and the menu filtering down to the match.
      The "typing" is an opaque cover sliding right in eight steps with the caret
      riding its left edge -- a transform, not an animated width. */
const DemoSlash = () => (
  <div class="fx-stage fx-slash" aria-hidden="true">
    <div class="fx-line">
      <span class="fx-plus">+</span>
      <span class="fx-grip">⠿</span>
      <span class="fx-typed">/webhook<i class="fx-cover"></i></span>
    </div>
    <div class="fx-menu">
      <span class="fx-menu-h">Actions</span>
      {FX_MENU.map(([label, hit]) => <span class={`fx-item ${hit ? "fx-item-hit" : "fx-item-out"}`}>{label}</span>)}
    </div>
    <div class="fx-result"><i class="fx-tick">✓</i>Signed POST delivered · 200</div>
  </div>
);

/* 3. Multiplayer cursors. Two teammates in the same shared inbox: one drifts off
      and comes back to the row it was holding, the other stays on its row and
      tags it while you watch. */
const DemoCursors = () => (
  <div class="fx-stage fx-crowd" aria-hidden="true">
    <div class="fx-mini">
      <span class="fx-mini-h">Shared inbox · unread</span>
      <div class="fx-mini-row"><i class="fx-sel fx-sel-a"></i><b>Ada Lovelace</b><em>Contact us</em></div>
      <div class="fx-mini-row"><i class="fx-sel fx-sel-b"></i><b>Noah Price</b><em>Product feedback</em><span class="fx-tagged">lead</span></div>
      <div class="fx-mini-row"><b>Jordan Wu</b><em>Contact us</em></div>
    </div>
    <span class="fx-cur fx-cur-a"><CursorArrow /><b>Ivy</b></span>
    <span class="fx-cur fx-cur-b"><CursorArrow /><b>Sam</b></span>
  </div>
);

/* 4. Checkboxes ticking themselves, then the export. Each row carries its own
      --d so one keyframe set staggers across all four. */
const DemoExport = () => (
  <div class="fx-stage fx-export" aria-hidden="true">
    {FX_PICKS.map(([mail, when]) => (
      <div class="fx-pick">
        <span class="fx-box"><i class="fx-fill"></i><b class="fx-check">✓</b></span>
        <span class="fx-mail">{mail}</span>
        <span class="fx-when-s">{when}</span>
      </div>
    ))}
    <div class="fx-bar">
      <span class="fx-count">4 selected</span>
      <span class="fx-btn">Export CSV</span>
    </div>
    <div class="fx-file"><span class="fx-file-i">CSV</span>submissions-2026-09.csv</div>
  </div>
);

/* 5. The notification going out. A response lands, the envelope takes its fields,
      the flap folds over, it is stamped and thrown, and the inbox ticks up by one.
      Everything is transform and opacity on six small elements -- no path drawing,
      no SVG morphing, nothing that would make the compositor re-rasterise. */
const DemoMail = () => (
  <div class="fx-stage fx-post" aria-hidden="true">
    <div class="fx-letter">
      <span class="fx-letter-lines">
        <i>ada@example.com</i>
        <i>Looks good — when can we start?</i>
      </span>
      <span class="fx-flap"></span>
      <span class="fx-stamp">✓</span>
    </div>
    <span class="fx-arc"></span>
    <div class="fx-mailbox">
      <span class="fx-mailbox-i">✉</span>
      <span class="fx-mailbox-t">you@yourteam.com</span>
      <span class="fx-badge">1</span>
    </div>
  </div>
);

const FX_CARDS: [string, string, FC][] = [
  ["Drag it where it belongs", "Grab a response by its handle and the queue parts to make room. The order is yours.", DemoDrag],
  ["Slash to act on it", "Type a slash on any response to tag it, export it, or push it straight to your webhook.", DemoSlash],
  ["Two people, one inbox", "Your team shows up live, so nobody answers the same response twice.", DemoCursors],
  ["Take the whole set", "Tick what you need and leave with it — CSV for a spreadsheet, JSON for a script.", DemoExport],
  ["And the email goes out", "The moment a response lands, the notification is on its way to whoever needs to see it.", DemoMail],
];

const Chevron = () => (
  <svg class="faq-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
);

/** Masked per-line headline. landing.js stamps a stagger delay onto each `.ln`. */
const Lines: FC<{ rows: (string | [string, string])[] }> = ({ rows }) => (
  <span class="lines">
    {rows.map((row) => {
      const text = typeof row === "string" ? row : row[0];
      const cls = typeof row === "string" ? "" : row[1];
      return <span class="ln"><span class={cls}>{text}</span></span>;
    })}
  </span>
);

const CodeBlock: FC<{ lines: Tok[][] }> = ({ lines }) => (
  <pre class="code"><code>{lines.map((line) => (
    <span class="cl">{line.map(([cls, text]) => (cls ? <span class={cls}>{text}</span> : text))}{"\n"}</span>
  ))}</code></pre>
);

export const LandingPage: FC<{ origin: string }> = ({ origin }) => (
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <link rel="icon" href="/assets/brand-mark.png" type="image/png" />
      <link rel="apple-touch-icon" href="/assets/brand-mark.png" />
      <link rel="manifest" href="/manifest.webmanifest" />
      <title>FormRelay — a backend for your forms</title>
      <meta name="description" content="Turn any HTML form into a spam-filtered inbox with email notifications, signed webhooks, and one-click export. No server to run." />
      <style>{raw(LAND_CSS)}</style>
    </head>
    <body>
      <a class="skip" href="#how">Skip to content</a>

      <header class="nav" data-nav>
        <div class="wrap nav-in">
          <a class="brand" href="/">
            <img class="brand-lockup" src="/assets/formrelay-logo.png" alt="FormRelay" />
          </a>
          <nav class="nav-links" aria-label="Primary navigation">
            <a href="#how">How it works</a>
            <a href="#integrate">Integrate</a>
            <a href="#features">Capabilities</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div class="nav-actions">
            <a class="btn btn-quiet btn-sm" href="/admin/login">Sign in</a>
            <a class="btn btn-ink btn-sm" href="/admin">Open dashboard <ArrowRight /></a>
          </div>
          <details class="nav-mobile">
            <summary class="nav-menu-toggle" aria-label="Open navigation">
              <span class="nav-menu-label">Menu</span>
              <span class="nav-menu-icon" aria-hidden="true"><i></i><i></i><i></i></span>
            </summary>
            <div class="nav-mobile-panel">
              <nav class="nav-mobile-links" aria-label="Mobile navigation">
                <a href="#how">How it works</a>
                <a href="#integrate">Integrate</a>
                <a href="#features">Capabilities</a>
                <a href="#faq">FAQ</a>
              </nav>
              <div class="nav-mobile-actions">
                <a class="btn btn-quiet" href="/admin/login">Sign in</a>
                <a class="btn btn-ink" href="/admin">Open dashboard <ArrowRight /></a>
              </div>
            </div>
          </details>
        </div>
        <span class="nav-progress" data-nav-progress aria-hidden="true"></span>
      </header>

      <main>
        <section id="story" class="motion-story" data-story aria-label="How FormRelay works">
          <div class="story-stage">
            <div class="story-mark mark-one" data-depth="0.55" aria-hidden="true"></div>
            <div class="story-mark mark-two" data-depth="0.9" aria-hidden="true"></div>

            <div class="story-scene scene-question" data-scene="question">
              <h1 class="question-lockup">
                <span>Got</span>
                <span class="paper-burst" aria-hidden="true">
                  <i class="paper paper-a">name</i><i class="paper paper-b">email</i><i class="paper paper-c">message</i><i class="paper paper-d">submit</i><i class="paper paper-e">✓</i>
                  <b>↗</b>
                </span>
                <span>forms?</span>
              </h1>
              <p>One endpoint catches the response, screens it for spam, and delivers it. No server to run, nothing to deploy.</p>
              <div class="hero-cta">
                <a class="btn btn-brand btn-lg" href="/signup">Get FormRelay free</a>
                <a class="btn btn-soft btn-lg" href="#how">See how it works</a>
              </div>
              <ul class="hero-assure" aria-label="What you get">
                <li>No client library</li>
                <li>No build step</li>
                <li>Nothing to deploy</li>
              </ul>
            </div>

            <div class="story-scene scene-inbox" data-scene="inbox">
              <div class="scene-caption"><strong>Capture</strong><span>Every response arrives organized, protected, and ready to act on.</span></div>
              <div class="inbox-sheet" data-sheet>
                <div class="sheet-rail"><i></i><i></i><i></i><i></i><i></i></div>
                <div class="sheet-head"><span class="sheet-label">NEW RESPONSES</span><span class="sheet-endpoint">POST {origin}/f/FORM</span></div>
                <div class="response-row"><span class="avatar-dot peach">AS</span><strong>Alex submitted “Project request”</strong><em>Just now</em><span class="row-tag green">qualified</span></div>
                <div class="response-row"><span class="avatar-dot blue">MK</span><strong>Maya completed “Contact us”</strong><em>1 min</em><span class="row-tag blue-tag">notified</span></div>
                <div class="response-row"><span class="avatar-dot yellow">JL</span><strong>Jordan uploaded an application</strong><em>4 min</em><span class="row-tag amber">file saved</span></div>
                <div class="response-row"><span class="avatar-dot lilac">NP</span><strong>Noah sent product feedback</strong><em>12 min</em><span class="row-tag lilac-tag">webhook</span></div>
                <div class="sheet-summary"><span>4 new submissions</span><span>Spam blocked · 7</span><span>Delivery health · 100%</span></div>
                <div class="sheet-note note-a">Reply notification sent ✓</div>
                <div class="sheet-note note-b">Attachment stored securely</div>
              </div>
            </div>

            <div class="story-scene scene-route" data-scene="route">
              <div class="scene-caption"><strong>Route</strong><span>Sort submissions, trigger workflows, and surface the next action automatically.</span></div>
              <div class="route-board" data-route-board>
                {[
                  ["Priority", "4", "#f7d8d0"], ["Sales lead", "9", "#dcece2"], ["Application", "12", "#dfeaf7"],
                  ["Feedback", "7", "#f6edbd"], ["Files", "18", "#e7ddf2"], ["Webhook", "6", "#d9ecec"],
                ].map(([label, count, color], i) => (
                  <div class={`route-drawer drawer-${i + 1}`} style={`--drawer-color:${color}`}>
                    <div class="drawer-tab">{label}</div><div class="drawer-key">○</div><strong>{count}</strong><span>responses</span>
                    {i === 1 ? <div class="drawer-papers"><i>New lead</i><i>Enterprise</i><i>Follow up</i></div> : null}
                  </div>
                ))}
              </div>
            </div>

            <div class="story-scene scene-deliver" data-scene="deliver">
              <div class="scene-caption"><strong>Deliver</strong><span>Push each response onward the moment it lands — or keep it and pull later.</span></div>
              <div class="deliver-rail">
                <article class="lane" data-lane>
                  <header><i class="lane-dot dot-email"></i>Email</header>
                  <p>A notification to the addresses you choose, with the full response inline.</p>
                  <code>notify · inbox</code>
                </article>
                <article class="lane" data-lane>
                  <header><i class="lane-dot dot-hook"></i>Webhook</header>
                  <p>An HMAC-signed POST to your endpoint, retried on a backoff until it lands.</p>
                  <code>X-FormRelay-Signature</code>
                </article>
                <article class="lane" data-lane>
                  <header><i class="lane-dot dot-export"></i>Export</header>
                  <p>CSV download or the JSON API, whenever you want the whole set at once.</p>
                  <code>GET /api/v1/forms</code>
                </article>
              </div>
            </div>

            <div class="story-progress" aria-hidden="true"><span data-story-progress></span></div>
          </div>
        </section>

        <div class="wrap content-after-story">
          <section id="how" class="band how-band reveal">
            <div class="section-intro">
              <div>
                <p class="band-label">How it works</p>
                <h2><Lines rows={["A form backend that", ["stays out of the way.", "em"]]} /></h2>
              </div>
              <p class="intro-note">Use the HTML you already have. FormRelay receives every response, screens it for spam, stores it, and delivers it where you want it.</p>
            </div>
            <ol class="steps" data-stagger>{STEPS.map(([n, title, body]) => <li class="step reveal"><span class="step-n">{n}</span><h3>{title}</h3><p>{body}</p></li>)}</ol>
          </section>

          {/* The product itself, at full width and on a dark ground.
              Every other section describes FormRelay; this one shows it. The rows,
              the sidebar, and the status language are the real dashboard's, not
              invented -- a mock that flatters a product it does not resemble is the
              fastest way to lose the visitor twice. */}
          <section id="product" class="product-band reveal" aria-labelledby="product-h">
            <div class="product-head">
              <p class="band-label">The dashboard</p>
              <h2 id="product-h"><Lines rows={["Every response,", ["in one place.", "em"]]} /></h2>
              <p class="intro-note">A shared inbox for what arrives: filter it, tag it, export it, replay a delivery that failed. No spreadsheet in the middle.</p>
            </div>

            <div class="app-shot" data-depth="0.06" aria-hidden="true">
              <div class="app-chrome">
                <span class="dot"></span><span class="dot"></span><span class="dot"></span>
                <span class="app-url">app.formrelay.com/submissions</span>
              </div>
              <div class="app-body">
                <aside class="app-side">
                  <div class="app-brand"><i></i>formrelay</div>
                  {APP_NAV.map(([label, on]) => <span class={`app-nav${on ? " on" : ""}`}><i></i>{label}</span>)}
                </aside>
                <div class="app-main">
                  <div class="app-bar">
                    <strong>Submissions</strong>
                    <span class="app-chip">All forms</span>
                    <span class="app-chip">Last 30 days</span>
                    <span class="app-spacer"></span>
                    <span class="app-chip ghost">Export CSV</span>
                  </div>
                  <div class="app-rows">
                    {APP_ROWS.map(([who, mail, form, when, tag, tone]) => (
                      <div class="app-row">
                        <span class="app-av">{who.slice(0, 1)}</span>
                        <span class="app-who"><b>{who}</b><i>{mail}</i></span>
                        <span class="app-form">{form}</span>
                        <span class={`app-tag ${tone}`}>{tag}</span>
                        <span class="app-when">{when}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <dl class="product-notes">
              {PRODUCT_NOTES.map(([term, body]) => <div><dt>{term}</dt><dd>{body}</dd></div>)}
            </dl>
          </section>

          <section id="in-motion" class="band reveal" aria-labelledby="in-motion-h">
            <div class="section-intro">
              <div>
                <p class="band-label">In motion</p>
                <h2 id="in-motion-h"><Lines rows={["Handling a response,", ["end to end.", "em"]]} /></h2>
              </div>
            </div>
            <div class="fx-grid" data-stagger>
              {FX_CARDS.map(([title, note, Stage]) => (
                <figure class="fx-card reveal" data-fx>
                  <figcaption class="fx-cap"><strong>{title}</strong><span>{note}</span></figcaption>
                  <Stage />
                </figure>
              ))}
            </div>
          </section>

          <section id="integrate" class="band reveal">
            <div class="section-intro">
              <div>
                <p class="band-label">Integrate</p>
                <h2><Lines rows={["Three lines of HTML,", ["or one fetch.", "em"]]} /></h2>
              </div>
              <p class="intro-note">Same endpoint either way. Post a normal form and you get a thank-you page or your redirect; post JSON and you get JSON back.</p>
            </div>

            <div class="tabs" data-tabs>
              <div class="tab-rail" role="tablist" aria-label="Integration examples">
                <button type="button" class="tab is-active" role="tab" data-tab="html" id="tab-html" aria-controls="pane-html" aria-selected="true" tabindex={0}>HTML</button>
                <button type="button" class="tab" role="tab" data-tab="fetch" id="tab-fetch" aria-controls="pane-fetch" aria-selected="false" tabindex={-1}>fetch</button>
                <button type="button" class="tab" role="tab" data-tab="curl" id="tab-curl" aria-controls="pane-curl" aria-selected="false" tabindex={-1}>cURL</button>
                <span class="tab-ink" data-tab-ink aria-hidden="true"></span>
              </div>

              <div class="panel-shell" data-tilt data-parallax="0.05" data-parallax-max="18">
                <div class="panel">
                  <div class="panel-bar">
                    <span class="traffic" aria-hidden="true"><i></i><i></i><i></i></span>
                    <span class="verb">POST</span>
                    <span class="panel-path">{origin}/f/XXXXXX</span>
                  </div>
                  <div class="tab-panes">
                    <div class="tab-pane is-active" role="tabpanel" data-pane="html" id="pane-html" aria-labelledby="tab-html"><CodeBlock lines={htmlSnippet(origin)} /></div>
                    <div class="tab-pane" role="tabpanel" data-pane="fetch" id="pane-fetch" aria-labelledby="tab-fetch"><CodeBlock lines={fetchSnippet(origin)} /></div>
                    <div class="tab-pane" role="tabpanel" data-pane="curl" id="pane-curl" aria-labelledby="tab-curl"><CodeBlock lines={curlSnippet(origin)} /></div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section id="payload" class="band reveal">
            <div class="section-intro">
              <div>
                <p class="band-label">What arrives</p>
                <h2><Lines rows={["No surprises in", ["the payload.", "em"]]} /></h2>
              </div>
              <p class="intro-note">A webhook delivery is one JSON body with a stable shape. Your field names stay your field names.</p>
            </div>

            <div class="payload-grid">
              <div class="payload-panel panel" data-parallax="0.03" data-parallax-max="14">
                <div class="panel-bar">
                  <span class="verb">POST</span>
                  <span class="panel-path">https://your-service.example/hooks/formrelay</span>
                </div>
                <CodeBlock lines={payloadSnippet()} />
              </div>

              <div class="payload-side">
                <dl class="payload-rows" data-stagger>
                  {PAYLOAD_FIELDS.map(([field, body]) => (
                    <div class="payload-row reveal"><dt>{field}</dt><dd>{body}</dd></div>
                  ))}
                </dl>
                <div class="hdr-block reveal">
                  <p class="hdr-title">Headers on every delivery</p>
                  <ul class="hdr-list">
                    {PAYLOAD_HEADERS.map(([name, value]) => (
                      <li><b>{name}</b><span>{value}</span></li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>

          <section id="features" class="band feature-band reveal">
            <div class="section-intro">
              <div>
                <p class="band-label">Capabilities</p>
                <h2><Lines rows={["Everything after submit,", ["handled.", "em"]]} /></h2>
              </div>
            </div>
            <dl class="specs" data-stagger>{SPECS.map(([term, body]) => <div class="spec reveal"><dt>{term}</dt><dd>{body}</dd></div>)}</dl>
          </section>

          <section id="built-for" class="band reveal">
            <div class="section-intro">
              <div>
                <p class="band-label">Built for</p>
                <h2><Lines rows={["Wherever a form", ["needs a backend.", "em"]]} /></h2>
              </div>
            </div>
            <div class="audience" data-stagger>
              {AUDIENCE.map(([n, title, body]) => (
                <article class="aud-card reveal"><span class="aud-n">{n}</span><h3>{title}</h3><p>{body}</p></article>
              ))}
            </div>
          </section>

          <section id="faq" class="band reveal">
            <div class="section-intro">
              <div>
                <p class="band-label">Questions</p>
                <h2><Lines rows={["The things people", ["ask first.", "em"]]} /></h2>
              </div>
            </div>
            <div class="faq" data-stagger>
              {FAQ.map(([q, a], i) => (
                <details class="faq-item reveal" data-faq>
                  <summary class="faq-q" aria-expanded="false" aria-controls={`faq-body-${i}`}>{q}<Chevron /></summary>
                  <div class="faq-body" id={`faq-body-${i}`}><p>{a}</p></div>
                </details>
              ))}
            </div>
          </section>

          <section class="final-cta reveal">
            <div>
              <p class="band-label">Start with one form</p>
              <h2><Lines rows={["Make submit", ["feel effortless.", "em"]]} /></h2>
              <p class="cta-note">Create an endpoint, paste it into your form, and watch the first response land. Free while you try it, and your data leaves as CSV or JSON whenever you want.</p>
            </div>
            <a class="btn btn-ink btn-lg" href="/signup">Start free <ArrowRight /></a>
          </section>
        </div>
      </main>

      <footer class="foot">
        <div class="wrap foot-in">
          <div class="foot-brand">
            <img class="brand-lockup" src="/assets/formrelay-logo.png" alt="FormRelay" />
            <p>A backend for your forms. Every response searchable, exportable, and yours to delete.</p>
          </div>
          <nav class="foot-col" aria-label="Product links">
            <p class="foot-h">Product</p>
            <a href="#how">How it works</a>
            <a href="#integrate">Integrate</a>
            <a href="#payload">What arrives</a>
            <a href="#features">Capabilities</a>
          </nav>
          <nav class="foot-col" aria-label="Account links">
            <p class="foot-h">Account</p>
            <a href="/admin">Open dashboard</a>
            <a href="/admin/login">Sign in</a>
            <a href="#faq">FAQ</a>
            <a href="/">Home</a>
          </nav>
        </div>
        <div class="wrap foot-base">
          <span>FormRelay — a backend for your forms.</span>
          <span>Your endpoint, your database, your storage.</span>
        </div>
      </footer>
      <script src="/assets/landing.js" defer></script>
    </body>
  </html>
);

export const LAND_MOTION_JS = String.raw`
(function(){
  'use strict';
  var root=document.documentElement;
  var mqReduce=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
  var mqFine=window.matchMedia?window.matchMedia('(hover: hover) and (pointer: fine)'):null;
  var hasIO=('IntersectionObserver' in window);

  function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
  function range(v,a,b){ return (b===a)?(v>=b?1:0):clamp((v-a)/(b-a),0,1); }
  function ease(t){ return t*t*(3-2*t); }
  function scrollTop(){ return window.pageYOffset||document.documentElement.scrollTop||0; }

  /* ---------- element lookups: one pass, cached for the life of the page ---------- */
  var nav=document.querySelector('[data-nav]');
  var navProgress=document.querySelector('[data-nav-progress]');
  var mobileMenu=document.querySelector('.nav-mobile');
  if(mobileMenu){
    var mobileLinks=mobileMenu.querySelectorAll('a');
    for(var ml=0;ml<mobileLinks.length;ml++) mobileLinks[ml].addEventListener('click',function(){ mobileMenu.removeAttribute('open'); });
    mobileMenu.addEventListener('keydown',function(e){
      if(e.key!=='Escape') return;
      mobileMenu.removeAttribute('open');
      var toggle=mobileMenu.querySelector('.nav-menu-toggle');
      if(toggle) toggle.focus();
    });
  }
  var story=document.querySelector('[data-story]');
  var progressFill=document.querySelector('[data-story-progress]');
  var indexNow=document.querySelector('[data-story-now]');
  var scrollCue=document.querySelector('[data-scroll-cue]');
  var papers=Array.prototype.slice.call(document.querySelectorAll('.paper'));
  var inboxSheet=document.querySelector('[data-sheet]');
  var routeBoard=document.querySelector('[data-route-board]');
  var drawers=Array.prototype.slice.call(document.querySelectorAll('.route-drawer'));
  var drawerPapers=document.querySelector('.drawer-papers');
  var lanes=Array.prototype.slice.call(document.querySelectorAll('[data-lane]'));
  var depths=Array.prototype.slice.call(document.querySelectorAll('[data-depth]'));
  var tiltEl=document.querySelector('[data-tilt]');
  var reveals=Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  /* Safety net for the observer.
     IntersectionObserver only reports a CHANGE in intersection state. Scroll fast
     enough -- a flick, a jump to an anchor, a restored scroll position on reload --
     and a block can go from below the fold to above it without ever being reported
     as intersecting, leaving its content stuck at opacity 0 until the user happens
     to scroll back up. Each entry caches its document offset during the measure
     pass, so the sweep below is pure arithmetic and costs the render loop nothing. */
  var pending=reveals.slice();
  function showReveal(el){
    el.classList.add('is-visible');
    var i=pending.indexOf(el);
    if(i>-1) pending.splice(i,1);
  }
  /* Measured live rather than from a cached offset. This page's height moves while it
     is being read -- webfonts settle, the pinned story section resizes, revealing a
     block changes its own height -- so an offset captured at load is wrong by the time
     it matters. The list only ever shrinks, and this runs on the scroll event rather
     than inside the rAF write phase, so the reads cost nothing the frame depends on.
     0.92 mirrors the observer's -8% bottom rootMargin, so a block reveals at the same
     point whichever path reaches it first. */
  function sweepReveals(){
    if(!pending.length) return;
    var limit=(window.innerHeight||1)*0.92;
    for(var i=pending.length-1;i>=0;i--){
      if(pending[i].getBoundingClientRect().top<limit){
        pending[i].classList.add('is-visible');
        pending.splice(i,1);
      }
    }
  }

  var PAPER_BASE=['rotate(-10deg) translate(-9px,-10px)','rotate(7deg) translate(10px,-5px)','rotate(-3deg) translate(-3px,11px)','rotate(13deg) translate(14px,13px)','rotate(-15deg) translate(-19px,20px)'];
  var PAPER_MOVE=[[-178,-152,-26],[86,-196,18],[-110,160,13],[196,116,28],[-228,68,-38]];

  /* Scene bands overlap on purpose: the outgoing scene is still fading out while the
     next one is already rising, which is what reads as a cross-dissolve rather than
     a cut. Everything here is driven by the DAMPED progress, never raw scroll. */
  var SCENE_CFG={
    question:{inA:-1,inB:-1,outA:0.07,outB:0.22,rise:0,lift:34,zoomIn:0,zoomOut:0.62,blurIn:0,blurOut:2},
    inbox:{inA:0.11,inB:0.27,outA:0.36,outB:0.50,rise:120,lift:78,zoomIn:0.17,zoomOut:0.10,blurIn:2,blurOut:1.5},
    route:{inA:0.40,inB:0.55,outA:0.64,outB:0.77,rise:128,lift:82,zoomIn:0.18,zoomOut:0.10,blurIn:2,blurOut:1.5},
    deliver:{inA:0.68,inB:0.83,outA:-1,outB:-1,rise:128,lift:0,zoomIn:0.18,zoomOut:0,blurIn:2,blurOut:0}
  };
  var scenes=[];
  var sceneByName={};
  (function(){
    var els=document.querySelectorAll('[data-scene]');
    for(var i=0;i<els.length;i++){
      var name=els[i].getAttribute('data-scene');
      var cfg=SCENE_CFG[name];
      if(!cfg) continue;
      /* lo/lt/lf are the last opacity, transform and filter written. Declared here
         rather than assigned on first use so the object keeps one shape. */
      var s={el:els[i],cfg:cfg,vis:null,pe:null,lo:'',lt:'',lf:''};
      scenes.push(s);
      sceneByName[name]=s;
    }
  })();

  /* ---------- damped channels: current chases target once per frame ----------
     This single idea is what makes the scroll feel weighted instead of mechanical.
     k is the catch-up fraction; the loop parks itself once the delta stops mattering. */
  var sy={t:0,c:0,k:0.16};
  var tx={t:0,c:0,k:0.13};
  var ty={t:0,c:0,k:0.13};

  var running=false, rafId=0, reduced=false;
  var vh=1, docScroll=1, storyTop=0, storyTravel=1, storyActive=!hasIO;
  var navCond=null, lastIndex=null;
  var tiltRect=null, tiltOn=false, tiltHover=false;
  var parallax=[];

  /* ---------- READ phase: every layout read on this page lives in here ---------- */
  function measureLayout(){
    var raw=scrollTop();
    vh=window.innerHeight||1;
    docScroll=Math.max(1,(document.documentElement.scrollHeight||0)-vh);
    if(story){
      var r=story.getBoundingClientRect();
      storyTop=r.top+raw;
      storyTravel=Math.max(1,story.offsetHeight-vh);
    }
    for(var i=0;i<parallax.length;i++){
      if(!parallax[i].active) continue;
      var pr=parallax[i].el.getBoundingClientRect();
      parallax[i].center=pr.top+raw+pr.height/2;
    }
    if(tiltEl) tiltRect=tiltEl.getBoundingClientRect();
    measureTabInk();
  }

  /* ---------- WRITE phase: transform / opacity / filter / clip-path only ---------- */
  var lastQOut=-1, lastEdge='';
  function renderStory(p){
    var i;
    for(i=0;i<scenes.length;i++){
      var s=scenes[i], c=s.cfg;
      var inP=c.inA<0?1:ease(range(p,c.inA,c.inB));
      var outP=c.outA<0?0:ease(range(p,c.outA,c.outB));
      var o=inP*(1-outP);
      var vis=o>0.008;
      if(vis!==s.vis){ s.vis=vis; s.el.style.visibility=vis?'visible':'hidden'; }
      if(!vis) continue;
      var shift=(1-inP)*c.rise-outP*c.lift;
      var sc=1-c.zoomIn+c.zoomIn*inP+c.zoomOut*outP;
      var bl=(1-inP)*c.blurIn+outP*c.blurOut;
      /* Every write below is compared against the last one first. At 120Hz the frame
         budget is 8.3ms, and the cheapest work is the work not done: a scene that has
         finished moving keeps getting rendered while its neighbour animates, and
         re-assigning an identical string still costs the concatenation that built it. */
      var os=o.toFixed(3);
      if(os!==s.lo){ s.lo=os; s.el.style.opacity=os; }
      var ts='translate3d(0,'+shift.toFixed(2)+'px,0) scale('+sc.toFixed(4)+')';
      if(ts!==s.lt){ s.lt=ts; s.el.style.transform=ts; }
      /* Blur is quantised to quarter-pixels. Changing the radius re-rasterises the
         layer, which is the most expensive thing in this loop, and a 0.01px step is
         invisible -- so this trades ~40 distinct radii for the same apparent ramp. */
      var fs=bl>0.05?'blur('+(Math.round(bl*2)/2).toFixed(1)+'px)':'none';
      if(fs!==s.lf){ s.lf=fs; s.el.style.filter=fs; }
      var pe=o>0.55;
      if(pe!==s.pe){ s.pe=pe; s.el.style.pointerEvents=pe?'auto':'none'; }
    }

    if(sceneByName.question&&sceneByName.question.vis){
      var qOut=ease(range(p,0.07,0.22));
      /* The five papers share one driver, so when it has not moved enough to change
         a single rounded value, none of them need touching. */
      if(qOut!==lastQOut){
        lastQOut=qOut;
        var po=(1-qOut*0.92).toFixed(3);
        for(i=0;i<papers.length;i++){
          var m=PAPER_MOVE[i]||[0,0,0];
          var base=PAPER_BASE[i]||'';
          papers[i].style.transform=base+' translate3d('+(m[0]*qOut).toFixed(1)+'px,'+(m[1]*qOut).toFixed(1)+'px,'+(qOut*90).toFixed(1)+'px) rotate('+(m[2]*qOut).toFixed(1)+'deg)';
          papers[i].style.opacity=po;
        }
      }
    }

    if(inboxSheet&&sceneByName.inbox&&sceneByName.inbox.vis){
      var edge=((1-ease(range(p,0.15,0.33)))*46).toFixed(2);
      if(edge!==lastEdge){ lastEdge=edge; inboxSheet.style.clipPath='inset(0 '+edge+'% 0 '+edge+'%)'; }
    }

    if(sceneByName.route&&sceneByName.route.vis){
      for(i=0;i<drawers.length;i++){
        var open=ease(range(p,0.50+i*0.018,0.62+i*0.018));
        drawers[i].style.transform='translate3d(0,'+((1-open)*56).toFixed(2)+'px,0)';
        drawers[i].style.opacity=(0.16+open*0.84).toFixed(3);
      }
      if(routeBoard){
        var rin=ease(range(p,0.40,0.55));
        routeBoard.style.transform='perspective(1200px) rotateX('+((1-rin)*-2.6).toFixed(2)+'deg)';
      }
      if(drawerPapers){
        var po=ease(range(p,0.58,0.71));
        drawerPapers.style.transform='perspective(500px) rotateX('+(-8+po*7).toFixed(2)+'deg) translateY('+(62-po*62).toFixed(2)+'%)';
      }
    }

    if(sceneByName.deliver&&sceneByName.deliver.vis){
      for(i=0;i<lanes.length;i++){
        var lo=ease(range(p,0.72+i*0.030,0.85+i*0.030));
        lanes[i].style.transform='translate3d(0,'+((1-lo)*48).toFixed(2)+'px,0) scale('+(0.965+lo*0.035).toFixed(4)+')';
        lanes[i].style.opacity=lo.toFixed(3);
      }
    }

    /* layered depth planes: one progress, different rates, clamped so the layout
       never drifts out from under the content. */
    for(i=0;i<depths.length;i++){
      var rate=Number(depths[i].getAttribute('data-depth'))||0;
      depths[i].style.transform='translate3d(0,'+clamp(p*rate*-170,-180,180).toFixed(2)+'px,0)';
    }

    if(progressFill) progressFill.style.transform='scaleY('+p.toFixed(4)+')';
    if(scrollCue) scrollCue.style.opacity=(1-ease(range(p,0.01,0.06))).toFixed(3);
    if(indexNow){
      var idx=p<0.22?1:(p<0.50?2:(p<0.77?3:4));
      if(idx!==lastIndex){ lastIndex=idx; indexNow.textContent='0'+idx; }
    }
  }

  function render(){
    var y=sy.c;
    if(nav){
      var cond=y>18;
      if(cond!==navCond){ navCond=cond; nav.classList.toggle('is-condensed',cond); }
    }
    if(navProgress) navProgress.style.transform='scaleX('+clamp(y/docScroll,0,1).toFixed(4)+')';
    for(var i=0;i<parallax.length;i++){
      var pl=parallax[i];
      if(!pl.active) continue;
      var off=clamp(((pl.center-y)-vh*0.5)*pl.amount,-pl.max,pl.max);
      pl.el.style.setProperty('--par',off.toFixed(2)+'px');
    }
    if(story&&storyActive) renderStory(clamp((y-storyTop)/storyTravel,0,1));
    if(tiltEl&&tiltOn){
      tiltEl.style.setProperty('--tilt-x',(tx.c*7).toFixed(2)+'deg');
      tiltEl.style.setProperty('--tilt-y',(ty.c*-5.5).toFixed(2)+'deg');
    }
  }

  /* ---------- the one rAF loop ----------
     rAF runs at the display's refresh rate -- 60Hz, 120Hz on ProMotion, 144Hz and up
     on a gaming panel -- and a page cannot choose. What a page CAN get wrong is
     assuming 60, which this used to: advancing the damped value by a fixed fraction
     of the remaining distance ON EVERY FRAME makes convergence twice as fast, in
     wall-clock terms, on a 120Hz screen as on a 60Hz one. The scrub was a different
     animation depending on the monitor.

     So the smoothing is normalised against elapsed time instead. k keeps its old
     meaning -- the fraction closed per 16.67ms -- and the exponent rescales it to
     whatever the frame actually took, which is the standard fix for framerate-
     dependent lerps. The feel at 60Hz is unchanged; 120Hz now matches it with twice
     the resolution, which is the whole point of the faster panel. */
  var FRAME=1000/60;
  function step(ch,eps,dt){
    var d=ch.t-ch.c;
    if((d<0?-d:d)<eps){ ch.c=ch.t; return false; }
    ch.c+=d*(1-Math.pow(1-ch.k,dt/FRAME));
    return true;
  }
  var lastT=0;
  function tick(now){
    /* First frame has no predecessor; a tab returning from the background has one
       that is minutes old. Both would otherwise jump the animation. */
    var dt=lastT?now-lastT:FRAME;
    lastT=now;
    if(dt<=0) dt=FRAME; else if(dt>100) dt=100;

    sy.t=scrollTop();
    var moving=step(sy,0.08,dt);
    if(tiltOn){
      if(step(tx,0.0006,dt)) moving=true;
      if(step(ty,0.0006,dt)) moving=true;
    }
    render();
    if(moving){ rafId=window.requestAnimationFrame(tick); return; }
    running=false;
    lastT=0;
    root.classList.remove('is-animating');
  }
  /* Scroll fires far more often than the screen refreshes, and the sweep reads a rect
     per pending block. Coalescing to one run per frame keeps that bounded without
     moving it into the render path, where it would force layout mid-write. Once every
     block has revealed, sweepReveals itself returns immediately and this costs nothing. */
  var sweepQueued=false;
  function queueSweep(){
    if(sweepQueued||!pending.length) return;
    sweepQueued=true;
    window.requestAnimationFrame(function(){ sweepQueued=false; sweepReveals(); });
  }

  function kick(){
    /* Driven by the scroll event rather than the damped rAF value: whether a block is
       visible is a content question, not a motion question, and tying it to the loop
       would hide content whenever that loop is throttled -- a background tab, a
       low-power device, or a browser that decided this frame could wait. */
    queueSweep();
    if(reduced||running) return;
    running=true;
    lastT=0;
    root.classList.add('is-animating');
    rafId=window.requestAnimationFrame(tick);
  }

  /* ---------- reveals: masked lines + staggered blocks ---------- */
  (function(){
    var groups=document.querySelectorAll('[data-stagger]');
    for(var g=0;g<groups.length;g++){
      var kids=groups[g].children;
      for(var k=0;k<kids.length;k++) kids[k].style.setProperty('--reveal-delay',(k*72)+'ms');
    }
    var lineSets=document.querySelectorAll('.lines');
    for(var l=0;l<lineSets.length;l++){
      var lns=lineSets[l].querySelectorAll('.ln');
      for(var n=0;n<lns.length;n++) lns[n].style.setProperty('--ln-delay',(60+n*110)+'ms');
    }
  })();

  if(hasIO){
    var revealObserver=new IntersectionObserver(function(entries){
      for(var i=0;i<entries.length;i++){
        if(!entries[i].isIntersecting) continue;
        showReveal(entries[i].target);
        revealObserver.unobserve(entries[i].target);
      }
    },{rootMargin:'0px 0px -8% 0px',threshold:0.12});
    for(var r=0;r<reveals.length;r++) revealObserver.observe(reveals[r]);
  }else{
    for(var r2=0;r2<reveals.length;r2++) reveals[r2].classList.add('is-visible');
    pending.length=0;
  }

  /* ---------- IO gating: an offscreen story costs nothing per frame ---------- */
  if(story&&hasIO){
    new IntersectionObserver(function(entries){
      storyActive=entries[0].isIntersecting;
      if(storyActive){ measureLayout(); kick(); }
    },{rootMargin:'25% 0px 25% 0px',threshold:0}).observe(story);
  }

  (function(){
    var els=document.querySelectorAll('[data-parallax]');
    for(var i=0;i<els.length;i++){
      parallax.push({
        el:els[i],
        amount:Number(els[i].getAttribute('data-parallax'))||0,
        max:Number(els[i].getAttribute('data-parallax-max'))||26,
        center:0,
        active:!hasIO
      });
    }
    if(!hasIO||!parallax.length) return;
    var po=new IntersectionObserver(function(entries){
      for(var e=0;e<entries.length;e++){
        for(var j=0;j<parallax.length;j++){
          if(parallax[j].el!==entries[e].target) continue;
          parallax[j].active=entries[e].isIntersecting;
          if(parallax[j].active){
            /* IO hands us the rect, so activation costs no extra layout read */
            var b=entries[e].boundingClientRect;
            parallax[j].center=b.top+scrollTop()+b.height/2;
          }else{
            parallax[j].el.style.removeProperty('--par');
          }
          break;
        }
      }
      kick();
    },{rootMargin:'20% 0px 20% 0px',threshold:0});
    for(var o=0;o<parallax.length;o++) po.observe(parallax[o].el);
  })();

  /* ---------- pointer tilt on the integration panel (fine pointers only) ---------- */
  if(tiltEl){
    tiltEl.addEventListener('pointerenter',function(e){
      if(reduced||!mqFine||!mqFine.matches||e.pointerType==='touch') return;
      tiltRect=tiltEl.getBoundingClientRect();
      tiltHover=true; tiltOn=true;
      tiltEl.classList.add('is-tilting');
      kick();
    });
    tiltEl.addEventListener('pointermove',function(e){
      if(!tiltOn||!tiltRect||!tiltRect.width||!tiltRect.height) return;
      tx.t=clamp(((e.clientX-tiltRect.left)/tiltRect.width-0.5)*2,-1,1);
      ty.t=clamp(((e.clientY-tiltRect.top)/tiltRect.height-0.5)*2,-1,1);
      kick();
    });
    tiltEl.addEventListener('pointerleave',function(){
      tiltHover=false; tx.t=0; ty.t=0; kick();
      window.setTimeout(function(){
        if(tiltHover) return;
        tiltOn=false;
        tiltEl.classList.remove('is-tilting');
        tiltEl.style.removeProperty('--tilt-x');
        tiltEl.style.removeProperty('--tilt-y');
      },720);
    });
  }

  /* ---------- integration tabs ---------- */
  var tabRoot=document.querySelector('[data-tabs]');
  var tabBtns=[], tabPanes=[], tabInk=null;
  function measureTabInk(){
    if(!tabInk) return;
    for(var i=0;i<tabBtns.length;i++){
      if(tabBtns[i].getAttribute('aria-selected')!=='true') continue;
      tabInk.style.setProperty('--ink-x',tabBtns[i].offsetLeft+'px');
      tabInk.style.setProperty('--ink-w',String(tabBtns[i].offsetWidth));
      return;
    }
  }
  function selectTab(name,moveFocus){
    if(!name) return;
    for(var i=0;i<tabBtns.length;i++){
      var on=tabBtns[i].getAttribute('data-tab')===name;
      tabBtns[i].setAttribute('aria-selected',on?'true':'false');
      tabBtns[i].setAttribute('tabindex',on?'0':'-1');
      tabBtns[i].classList.toggle('is-active',on);
      if(on&&moveFocus) tabBtns[i].focus();
    }
    for(var j=0;j<tabPanes.length;j++){
      var active=tabPanes[j].getAttribute('data-pane')===name;
      tabPanes[j].classList.toggle('is-active',active);
      tabPanes[j].setAttribute('aria-hidden',active?'false':'true');
    }
    measureTabInk();
  }
  if(tabRoot){
    tabBtns=Array.prototype.slice.call(tabRoot.querySelectorAll('[data-tab]'));
    tabPanes=Array.prototype.slice.call(tabRoot.querySelectorAll('[data-pane]'));
    tabInk=tabRoot.querySelector('[data-tab-ink]');
    tabRoot.addEventListener('click',function(e){
      var node=e.target;
      while(node&&node!==tabRoot&&(!node.getAttribute||!node.getAttribute('data-tab'))) node=node.parentNode;
      if(!node||node===tabRoot||!node.getAttribute) return;
      selectTab(node.getAttribute('data-tab'),false);
    });
    tabRoot.addEventListener('keydown',function(e){
      var i=tabBtns.indexOf(document.activeElement);
      if(i<0) return;
      var next=-1;
      if(e.key==='ArrowRight') next=(i+1)%tabBtns.length;
      else if(e.key==='ArrowLeft') next=(i-1+tabBtns.length)%tabBtns.length;
      else if(e.key==='Home') next=0;
      else if(e.key==='End') next=tabBtns.length-1;
      if(next<0) return;
      e.preventDefault();
      selectTab(tabBtns[next].getAttribute('data-tab'),true);
    });
    if(tabBtns.length) selectTab(tabBtns[0].getAttribute('data-tab'),false);
  }

  /* ---------- FAQ: opening one changes page height, so remeasure ---------- */
  (function(){
    var items=document.querySelectorAll('[data-faq]');
    for(var i=0;i<items.length;i++){
      items[i].addEventListener('toggle',function(){ measureLayout(); kick(); });
    }
  })();

  /* ---------- mode switching ---------- */
  function clearInline(){
    /* The render path skips a write whose value matches what it last wrote. Wiping the
       inline styles without wiping that record would leave the two disagreeing, and the
       next render would skip the very writes needed to put the scenes back -- visible
       as a story stuck blank after toggling reduced motion off. */
    for(var r=0;r<scenes.length;r++){
      scenes[r].vis=null; scenes[r].pe=null;
      scenes[r].lo=''; scenes[r].lt=''; scenes[r].lf='';
    }
    lastQOut=-1; lastEdge='';

    var all=[];
    for(var i=0;i<scenes.length;i++) all.push(scenes[i].el);
    all=all.concat(papers,drawers,lanes,depths);
    if(inboxSheet) all.push(inboxSheet);
    if(routeBoard) all.push(routeBoard);
    if(drawerPapers) all.push(drawerPapers);
    if(progressFill) all.push(progressFill);
    if(scrollCue) all.push(scrollCue);
    if(navProgress) all.push(navProgress);
    for(var j=0;j<all.length;j++){
      var st=all[j].style;
      st.transform=''; st.opacity=''; st.filter='';
      st.visibility=''; st.pointerEvents=''; st.clipPath='';
    }
    for(var k=0;k<parallax.length;k++) parallax[k].el.style.removeProperty('--par');
    if(tiltEl){
      tiltEl.style.removeProperty('--tilt-x');
      tiltEl.style.removeProperty('--tilt-y');
      tiltEl.classList.remove('is-tilting');
    }
    for(var s=0;s<scenes.length;s++){ scenes[s].vis=null; scenes[s].pe=null; }
    navCond=null; lastIndex=null;
    tiltOn=false; tiltHover=false;
    tx.t=tx.c=0; ty.t=ty.c=0;
  }
  function setMode(isReduced){
    reduced=!!isReduced;
    if(reduced){
      if(rafId) window.cancelAnimationFrame(rafId);
      running=false;
      root.classList.remove('motion-ready');
      root.classList.remove('is-animating');
      root.classList.add('motion-static');
      clearInline();
      if(nav) nav.classList.remove('is-condensed');
      for(var i=0;i<reveals.length;i++) reveals[i].classList.add('is-visible');
      pending.length=0;
      return;
    }
    root.classList.remove('motion-static');
    root.classList.add('motion-ready');
    sy.c=sy.t=scrollTop();
    measureLayout();
    sweepReveals();
    kick();
  }

  var resizeTimer=0;
  function onResize(){
    window.clearTimeout(resizeTimer);
    resizeTimer=window.setTimeout(function(){ measureLayout(); kick(); },120);
  }

  root.classList.add('has-js');
  window.addEventListener('scroll',kick,{passive:true});
  /* The scroll event is not the only way a block can end up on screen: content above
     it can grow, or the page can finish loading, while the viewport never moves. Both
     leave a reveal stranded if scroll is the only trigger. */
  /* Demo cards only animate while they are on screen. The CSS parks every
     animation in a card without is-playing, so this observer is the whole
     on/off switch -- and unlike the reveal sweep it toggles BOTH ways, because
     a card scrolled past should stop, not stay running for the rest of the
     session. Without JS the class never lands and the cards sit on their
     finished frame, which is the correct still. */
  if(hasIO){
    var fxCards=Array.prototype.slice.call(document.querySelectorAll('[data-fx]'));
    if(fxCards.length){
      var fxObserver=new IntersectionObserver(function(entries){
        for(var i=0;i<entries.length;i++){
          entries[i].target.classList.toggle('is-playing',entries[i].isIntersecting);
        }
      },{rootMargin:'80px 0px',threshold:0.2});
      for(var f=0;f<fxCards.length;f++) fxObserver.observe(fxCards[f]);
    }
  }

  /* ---------- FAQ ----------
     details/summary already gives real button semantics, Enter/Space, and focus
     handling for free, so none of that is reimplemented here. What the element
     does NOT give is a single-open group, or an aria-expanded that some screen
     readers still want stated explicitly.

     The toggle event does not bubble, so this listens in the capture phase --
     the same reason the row menus in the app do. */
  document.addEventListener('toggle',function(e){
    var item=e.target;
    if(!item||!item.hasAttribute||!item.hasAttribute('data-faq')) return;
    var summary=item.querySelector('.faq-q');
    if(summary) summary.setAttribute('aria-expanded',item.open?'true':'false');
    if(!item.open) return;
    /* Close the others. Setting .open fires their own toggle, which syncs their
       aria-expanded through this same handler rather than duplicating it. */
    var all=document.querySelectorAll('[data-faq]');
    for(var i=0;i<all.length;i++){
      if(all[i]!==item&&all[i].open) all[i].open=false;
    }
  },true);

  window.addEventListener('load',sweepReveals);

  /* The backstop, and the reason this is now reliable.
     Every other trigger is an event that might not come: the last scrollTo of a
     fast scroll fires nothing if the page is already at the bottom, a resize that
     changes no dimension delivers no callback, and the rAF loop stops once motion
     settles. Rather than reason about which of them fires last, poll -- the list only
     shrinks, the interval cancels itself the moment it empties, and until then it is
     a handful of rect reads four times a second. Correctness here is worth more than
     the cycles: the failure it prevents is a section of the page that is simply never
     visible. */
  var sweepTimer=window.setInterval(function(){
    sweepReveals();
    if(!pending.length){ window.clearInterval(sweepTimer); sweepTimer=0; }
  },250);
  if(window.ResizeObserver){
    var ro=new ResizeObserver(function(){ sweepReveals(); });
    ro.observe(document.documentElement);
  }
  window.addEventListener('resize',onResize,{passive:true});
  window.addEventListener('orientationchange',onResize,{passive:true});
  window.addEventListener('load',function(){ measureLayout(); kick(); });
  if(mqReduce){
    if(mqReduce.addEventListener) mqReduce.addEventListener('change',function(e){ setMode(e.matches); });
    else if(mqReduce.addListener) mqReduce.addListener(function(e){ setMode(e.matches); });
  }
  setMode(mqReduce?mqReduce.matches:false);
})();
`;

const LAND_CSS = FONT_FACES + String.raw`
*,*::before,*::after{box-sizing:border-box}

:root{
  /* ---- surface + ink ----
     Pulled colder and deeper than the original cream. The warm paper read as
     craft-fair; infrastructure wants near-black on a neutral ground, with warmth
     kept as a trace rather than the whole personality.

     Measured against the paper, not eyeballed: ink 14.5:1 -> 17.8:1, and the two
     values that were actually failing are fixed. --ink-3 carries every eyebrow and
     caption on the page and sat at 2.5:1; it now clears 4.5:1 against both the paper
     and the panel ground. The accent was 3.3:1 and is now 5.2:1, which is what lets
     it be used as text rather than only as a rule. (--ink-2 was already fine at
     5.0:1 and is simply deeper now.) */
  /* Same ink, same alphas, same blue as the signed-in app (src/ui/tokens.ts).
     The marketing page and the product were two different-looking products --
     a warm cream editorial page in front of a white Notion-style workspace --
     and the seam showed the moment anyone signed up. Variable NAMES are kept so
     the ~1700 lines of component CSS below inherit without being rewritten.

     One ink at varying alpha rather than separately chosen greys: that is what
     stops a neutral palette going muddy, and it is the whole trick of this look.

     Two deliberate departures, both for contrast. Notion's own secondary text
     sits at .65 (4.18:1) and tertiary at .5 (2.81:1); these are .84 and .72, so
     hierarchy comes from weight and size rather than from text nobody can read.
     And #2383E2 is 3.88:1 on white -- fine as a fill behind white text, short of
     AA as text -- so --accent is the deeper tone and --accent-fill is the bright
     one, used only where the 3:1 non-text floor applies. */
  --paper:#ffffff;
  --paper-2:#f7f6f3;
  --veil:rgba(255,255,255,.85);
  --ink:#37352f;
  --ink-hover:#1f1e1b;
  --ink-2:rgba(55,53,47,.84);
  --ink-3:rgba(55,53,47,.72);
  --line:rgba(55,53,47,.09);
  --line-2:rgba(55,53,47,.055);
  --line-strong:rgba(55,53,47,.16);
  --accent:#1a6dbe;
  --accent-fill:#2383e2;
  --accent-2:#0f7b55;
  --panel-edge:rgba(255,255,255,.10);

  --font:"Instrument Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  --font-display:"Instrument Serif",Georgia,"Times New Roman",serif;
  --mono:ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,"Liberation Mono",monospace;

  /* ---- motion vocabulary (mirrors src/ui/tokens.ts; this sheet is standalone) ---- */
  --ease-out:cubic-bezier(0.22,1,0.36,1);
  --ease-in:cubic-bezier(0.4,0,1,1);
  --ease-emph:cubic-bezier(0.65,0,0.35,1);

  --nav-h:76px;
  color-scheme:light;
}

html{-webkit-text-size-adjust:100%}
@media (prefers-reduced-motion:no-preference){ html{scroll-behavior:smooth} }

body{
  margin:0;padding-top:var(--nav-h);
  /* Lining tabular figures everywhere: a stat that changes width as it counts, or a
     column of times that will not align, is the detail that gives a page away. */
  font-variant-numeric:tabular-nums lining-nums;
  background:var(--paper);color:var(--ink);
  font-family:var(--font);font-size:15px;line-height:1.6;
  -webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;
  overflow-x:clip;
}
a{color:inherit}
::selection{background:var(--ink);color:var(--paper)}
img{max-width:100%}

.wrap{max-width:1120px;margin:0 auto;padding:0 clamp(20px,4vw,34px);width:100%}
section[id]{scroll-margin-top:calc(var(--nav-h) + 18px)}

.skip{position:absolute;left:-9999px;top:0;z-index:60;padding:10px 16px;background:var(--ink);color:var(--paper);text-decoration:none;border-radius:0 0 10px 0}
.skip:focus{left:0}

/* ================= nav =================
   Fixed rather than sticky so the condense is free: nothing below it reflows when
   the bar tightens, and the pinned story slides cleanly under the frosted plate. */
.nav{
  position:fixed;top:0;left:0;right:0;z-index:30;
  background:var(--veil);
  backdrop-filter:blur(10px);
  -webkit-backdrop-filter:blur(10px);
  transition:background 420ms var(--ease-out),backdrop-filter 420ms var(--ease-out);
}
.nav::after{
  content:"";position:absolute;left:0;right:0;bottom:0;height:1px;
  background:var(--line-2);opacity:0;
  transition:opacity 420ms var(--ease-out);
}
.nav-in{display:flex;align-items:center;gap:18px;height:var(--nav-h);transition:height 460ms var(--ease-out)}
.nav.is-condensed{background:rgba(251,251,247,.92)}
.nav.is-condensed::after{opacity:1}
.nav.is-condensed .nav-in{height:58px}
.nav.is-condensed .brand-lockup{transform:scale(.88)}
.nav-progress{
  position:absolute;left:0;bottom:0;height:2px;width:100%;
  background:var(--accent);transform:scaleX(0);transform-origin:0 50%;
  opacity:0;transition:opacity 300ms var(--ease-out);
}
.nav.is-condensed .nav-progress{opacity:.85}

.brand{display:inline-flex;align-items:center;text-decoration:none;flex:none}
.brand-lockup{height:34px;max-width:150px;display:block;transform-origin:0 50%;transition:transform 460ms var(--ease-out)}
.nav-links{display:flex;align-items:center;gap:30px;margin-left:auto;font-size:13px;color:var(--ink-2)}
.nav-links a{position:relative;text-decoration:none;padding:4px 0;transition:color 200ms var(--ease-out)}
.nav-links a::after{
  content:"";position:absolute;left:0;right:0;bottom:0;height:1px;background:currentColor;
  transform:scaleX(0);transform-origin:0 50%;
  transition:transform 380ms var(--ease-out);
}
.nav-links a:hover{color:var(--ink)}
.nav-links a:hover::after{transform:scaleX(1)}
.nav-actions{display:flex;align-items:center;gap:10px;margin-left:26px}
.nav-mobile{display:none;position:relative;flex:none}
.nav-menu-toggle{display:flex;align-items:center;justify-content:center;gap:8px;min-height:36px;padding:0 11px;border:1px solid var(--line-strong);border-radius:999px;background:rgba(255,255,255,.72);color:var(--ink);cursor:pointer;font:500 12px/1 var(--font);list-style:none;user-select:none}
.nav-menu-toggle::-webkit-details-marker{display:none}
.nav-menu-toggle::marker{content:""}
.nav-menu-icon{display:grid;gap:3px;width:15px}
.nav-menu-icon i{display:block;height:1.5px;border-radius:2px;background:currentColor;transform-origin:center;transition:transform 260ms var(--ease-out),opacity 180ms var(--ease-out)}
.nav-mobile[open] .nav-menu-icon i:first-child{transform:translateY(4.5px) rotate(45deg)}
.nav-mobile[open] .nav-menu-icon i:nth-child(2){opacity:0}
.nav-mobile[open] .nav-menu-icon i:last-child{transform:translateY(-4.5px) rotate(-45deg)}
.nav-mobile-panel{position:absolute;z-index:40;top:calc(100% + 10px);right:0;width:min(286px,calc(100vw - 28px));padding:10px;border:1px solid var(--line-strong);border-radius:16px;background:rgba(255,255,255,.96);box-shadow:0 18px 46px rgba(38,39,34,.16),0 2px 8px rgba(38,39,34,.06);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
.nav-mobile-links{display:grid;gap:2px;padding-bottom:8px;border-bottom:1px solid var(--line-2)}
.nav-mobile-links a{display:flex;align-items:center;min-height:42px;padding:0 11px;border-radius:9px;color:var(--ink-2);font-size:14px;text-decoration:none}
.nav-mobile-links a:hover,.nav-mobile-links a:focus-visible{background:rgba(38,39,34,.06);color:var(--ink)}
.nav-mobile-actions{display:grid;gap:8px;padding-top:10px}
.nav-mobile-actions .btn{width:100%;min-height:42px}

/* ================= buttons ================= */
.btn{
  display:inline-flex;align-items:center;justify-content:center;gap:8px;
  height:40px;padding:0 18px;border-radius:999px;border:1px solid transparent;
  font-size:14px;font-weight:500;letter-spacing:-.005em;text-decoration:none;white-space:nowrap;
  transition:transform 420ms var(--ease-out),background 260ms var(--ease-out),box-shadow 420ms var(--ease-out),border-color 260ms var(--ease-out),color 260ms var(--ease-out);
}
.btn-sm{height:34px;padding:0 15px;font-size:13.5px}
.btn-lg{height:48px;padding:0 24px;font-size:15px}
.btn-ink{background:var(--ink);color:var(--paper);box-shadow:0 10px 24px rgba(38,39,34,.14)}
.btn-ink:hover{background:var(--ink-hover);transform:translateY(-2px);box-shadow:0 16px 32px rgba(38,39,34,.20)}
.btn-quiet{color:var(--ink-2)}
.btn-quiet:hover{background:rgba(38,39,34,.05);color:var(--ink)}
.btn:active{transform:scale(.97);transition-duration:90ms}
.btn:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
.btn svg{transition:transform 420ms var(--ease-out)}
.btn:hover svg{transform:translateX(3px)}

/* ================= scroll story =================
   DEFAULT (no JS): a plain vertical stack, every scene readable.
   The .motion-ready class -- added by landing.js -- opts into the pinned, scrubbed version. */
.motion-story{position:relative;background:var(--paper)}
.story-stage{
  position:relative;overflow:hidden;
  background:var(--paper);
}
.story-scene{position:relative;display:grid;place-items:center;padding:clamp(54px,8vw,104px) 0}
.story-meta,.story-mark,.story-progress,.story-index,.scroll-cue{display:none}

.motion-ready .motion-story{height:600vh}
.motion-ready .story-stage{position:sticky;top:0;height:100vh;min-height:640px}
.motion-ready .story-stage::before{
  content:"";position:absolute;inset:var(--nav-h) 5.5vw 0;
  border-left:1px solid rgba(55,53,47,.07);border-right:1px solid rgba(55,53,47,.07);
  pointer-events:none;
}
.motion-ready .story-scene{
  position:absolute;inset:var(--nav-h) 0 0;padding:0;
  opacity:0;visibility:hidden;pointer-events:none;
  transform:translate3d(0,0,0);backface-visibility:hidden;
}
.motion-ready .scene-question{opacity:1;visibility:visible;text-align:center;gap:18px}
.motion-ready .story-scene{align-content:center}
.motion-ready .story-meta{display:flex}
.motion-ready .story-mark{display:block}
.motion-ready .story-progress,.motion-ready .story-index{display:flex}
.motion-ready .scroll-cue{display:block}

/* will-change is only paid for while the loop is actually running */
.is-animating .story-scene,
.is-animating .paper,
.is-animating .route-drawer,
.is-animating [data-lane],
.is-animating [data-depth],
.is-animating .panel-shell,
.is-animating [data-parallax]{will-change:transform,opacity}

.story-meta{position:absolute;z-index:8;top:calc(var(--nav-h) + 30px);align-items:center;gap:9px;color:var(--ink-3);font:500 9px/1 var(--mono);letter-spacing:.1em;white-space:nowrap}
.story-meta i{width:4px;height:4px;border-radius:50%;background:var(--accent)}
.story-meta-left{left:7.5vw}.story-meta-right{right:7.5vw}.story-meta-right i{background:var(--accent-2)}
/* Halved in size and weight. They still register as depth when the stage moves,
   which is their job; at the old strength they read as decoration, and decoration
   is the first thing that makes an infrastructure page look small. */
.story-mark{position:absolute;z-index:1;width:7px;height:7px;border:1px solid rgba(20,21,18,.13);border-radius:50%;pointer-events:none}
.story-mark::after{content:"";position:absolute;left:50%;top:-14px;width:1px;height:36px;background:rgba(20,21,18,.06)}
.mark-one{left:18%;top:29%}
.mark-two{right:17%;bottom:24%;border-color:rgba(35,131,226,.38)}
.mark-two::after{top:auto;bottom:-18px;background:rgba(35,131,226,.20)}

.question-overline{margin-bottom:6px;color:var(--ink-3);font:500 10px/1 var(--mono);letter-spacing:.17em;text-transform:uppercase}
.question-footnote{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:20px;color:var(--ink-3);font:500 9px/1 var(--mono);letter-spacing:.1em}
.question-footnote i{display:block;width:34px;height:1px;background:var(--line-strong)}
/* The old lockup, reset in the bold sans. Serif tracking (-.028em) is far too
   loose for a 700-weight grotesque at this size -- it needs -.042em to stop
   reading as spindly, and the weight is a real cut of the variable face. */
.question-lockup{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:14px;margin:0 0 18px;font-family:var(--font);font-size:clamp(44px,7.6vw,104px);font-weight:700;letter-spacing:-.042em;line-height:.94}
.paper-burst{position:relative;display:inline-block;width:150px;height:115px;flex:none;perspective:520px}
/* Keep the hero visibly alive even if the scroll controller is delayed by a mobile
   browser. The motion is decorative and the reduced-motion block below disables it
   for users who have asked the device to minimize animation. */
.scene-question .paper-burst{animation:heroFloat 3.4s ease-in-out infinite}
@media (prefers-reduced-motion:no-preference){
  .motion-ready .scene-question .question-lockup{animation:heroLockupIn 900ms var(--ease-out) both}
  .motion-ready .scene-question>p{animation:heroCopyIn 760ms var(--ease-out) 120ms both}
  .motion-ready .scene-question .hero-cta{animation:heroCopyIn 760ms var(--ease-out) 220ms both}
  .motion-ready .scene-question .hero-assure{animation:heroCopyIn 760ms var(--ease-out) 320ms both}
}
@keyframes heroLockupIn{from{opacity:0;transform:translate3d(0,28px,0) scale(.97);filter:blur(8px)}to{opacity:1;transform:translate3d(0,0,0) scale(1);filter:blur(0)}}
@keyframes heroCopyIn{from{opacity:0;transform:translate3d(0,18px,0)}to{opacity:1;transform:translate3d(0,0,0)}}
@keyframes heroFloat{0%,100%{transform:translate3d(0,0,0) rotate(0deg)}50%{transform:translate3d(0,-28px,0) rotate(-3deg)}}
/* Five pastel hues -- pink, yellow, green, blue, purple -- were the loudest thing
   on the page and the fastest way to read as a hobby project. A real stack of paper
   is not a rainbow: it is one material, and the depth comes from shadow, rotation
   and small shifts in value. So the hues collapse to a tonal near-white set with a
   single accent card, and the shadow does the work the colour was doing. */
.paper{position:absolute;left:50%;top:50%;display:grid;place-items:center;width:96px;height:52px;margin:-26px 0 0 -48px;border-radius:3px;border:1px solid rgba(20,21,18,.09);font:500 11px/1 var(--mono);letter-spacing:.02em;color:#6d6f63;background:#fff;box-shadow:0 1px 2px rgba(55,53,47,.07),0 3px 8px rgba(55,53,47,.05);transform-origin:50% 80%}
.paper-a{background:#ffffff;transform:rotate(-10deg) translate(-9px,-10px)}
.paper-b{background:#fbfaf6;transform:rotate(7deg) translate(10px,-5px)}
.paper-c{background:#f5f4ef;transform:rotate(-3deg) translate(-3px,11px)}
/* The one card that carries colour, so the eye has somewhere to land. */
.paper-d{background:#f7e7e3;border-color:rgba(180,71,58,.18);color:#96382d;transform:rotate(13deg) translate(14px,13px)}
.paper-e{width:54px;background:#efeee9;transform:rotate(-15deg) translate(-19px,20px)}
.paper-burst b{position:absolute;right:-8px;bottom:2px;display:grid;place-items:center;width:31px;height:31px;border-radius:50%;background:var(--ink);color:#fff;font-size:16px;box-shadow:0 2px 4px rgba(20,21,18,.18),0 10px 22px rgba(20,21,18,.22)}
.scene-question>p{margin:0;max-width:44ch;color:var(--ink-2);font-size:clamp(16px,1.5vw,19px);line-height:1.5;letter-spacing:-.012em;text-wrap:pretty}
/* The hero used to end on a single underlined text link. A primary action deserves
   a real target, and a landing page needs a second door for the visitor who is not
   ready to sign up yet -- so: one solid CTA, one quiet one. */
.hero-cta{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;pointer-events:auto}
/* Not claims, just the three things a developer is actually weighing here. Set as a
   list so it is announced as one, with the separators drawn rather than typed. */
.hero-assure{display:flex;align-items:center;justify-content:center;gap:18px;flex-wrap:wrap;margin:18px 0 0;padding:0;list-style:none;color:var(--ink-3);font:500 11px/1.4 var(--mono);letter-spacing:.06em;text-transform:uppercase}
.hero-assure li{position:relative;display:flex;align-items:center;gap:18px}
.hero-assure li+li::before{content:"";width:3px;height:3px;border-radius:50%;background:var(--line-strong);margin-left:-10px}
@media (max-width:560px){
  .hero-cta{flex-direction:column;align-items:stretch;width:100%;max-width:300px;margin:0 auto}
  .hero-assure{gap:10px;font-size:10px}
  .hero-assure li{gap:10px}
  .hero-assure li+li::before{margin-left:-6px}
}
.story-link{display:inline-flex;align-items:center;gap:7px;color:var(--ink);font-size:13px;font-weight:600;text-decoration:none;border-bottom:1px solid var(--ink);padding-bottom:2px;pointer-events:auto;transition:transform 380ms var(--ease-out)}
.story-link:hover{transform:translateY(-2px)}
.story-link:active{transform:scale(.97)}

.scene-caption{position:absolute;top:26px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:12px;max-width:calc(100vw - 220px);white-space:nowrap;font-size:15px;color:var(--ink-2)}
.scene-caption strong{color:var(--ink);font-weight:650;padding-right:12px;border-right:1px solid var(--line)}

.inbox-sheet{position:relative;width:min(1120px,80vw);min-height:560px;padding:70px 46px 36px 84px;border:1px solid rgba(55,53,47,.12);background:rgba(255,255,251,.88);box-shadow:0 1px 2px rgba(55,53,47,.06),0 4px 12px rgba(55,53,47,.05),0 2px 0 rgba(255,255,255,.8) inset;transform:rotate(-.4deg)}  /* No backdrop-filter: at .88 opacity the blur behind this panel is
     invisible, and it was the largest backdrop-filtered area on the page --
     roughly 1120x560, re-sampled and re-blurred on every scroll frame. */
.sheet-rail{position:absolute;left:0;top:0;bottom:0;width:48px;border-right:1px solid var(--line-2);display:flex;flex-direction:column;align-items:center;gap:20px;padding-top:72px}
.sheet-rail i{width:21px;height:21px;border-radius:3px;background:#f1f0ed}
.sheet-rail i:first-child{background:#e3e2de}
.sheet-head{position:absolute;left:84px;right:46px;top:26px;display:flex;align-items:center;justify-content:space-between;color:var(--ink-3);font:500 10px/1 var(--mono);letter-spacing:.12em}
.sheet-endpoint{letter-spacing:0;color:#a4a49c}
.response-row{display:grid;grid-template-columns:34px minmax(0,1fr) 60px 82px;align-items:center;gap:12px;min-height:84px;border-bottom:1px solid var(--line-2);font-size:15px}
.response-row strong{font-weight:550;letter-spacing:-.01em}
.response-row em{font-style:normal;color:var(--ink-3);font:11px var(--mono);text-align:right}
.avatar-dot{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;font:600 9px var(--mono);color:#595950}
.avatar-dot.peach{background:#f5dad0}.avatar-dot.blue{background:#d9e7f5}.avatar-dot.yellow{background:#f4e7b4}.avatar-dot.lilac{background:#e7dcf1}
.row-tag{justify-self:end;padding:5px 8px;border-radius:999px;font:600 9px/1 var(--mono);letter-spacing:.04em}
.row-tag.green{background:#dcebdd;color:#5a705e}.row-tag.blue-tag{background:#dce9f4;color:#526a7b}.row-tag.amber{background:#f4e6b9;color:#7a6b42}.row-tag.lilac-tag{background:#e9ddf1;color:#695a77}
.sheet-summary{display:flex;gap:28px;padding-top:22px;color:var(--ink-2);font-size:12px}
.sheet-summary span{display:flex;align-items:center;gap:7px}
.sheet-summary span::before{content:"";width:6px;height:6px;border-radius:50%;background:#b8b7ae}
.sheet-summary span:first-child::before{background:#67a372}
.sheet-note{position:absolute;padding:11px 14px;border:1px solid rgba(55,53,47,.11);box-shadow:0 12px 30px rgba(65,61,50,.10);font:500 11px/1.35 var(--mono);transform:rotate(var(--note-rotate))}
.note-a{--note-rotate:2deg;right:-80px;top:114px;background:#dcecf3}
.note-b{--note-rotate:-2deg;right:50px;bottom:-28px;background:#f5e9b9}

.route-board{width:min(1080px,76vw);display:grid;grid-template-columns:repeat(3,1fr);border:1px solid rgba(55,53,47,.22);background:rgba(255,255,251,.72);box-shadow:0 28px 80px rgba(55,53,47,.08)}
.route-drawer{position:relative;min-height:220px;border-right:1px solid rgba(55,53,47,.19);border-bottom:1px solid rgba(55,53,47,.19);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:linear-gradient(180deg,rgba(255,255,252,.78),rgba(250,250,245,.72))}
.route-drawer:nth-child(3n){border-right:0}
.route-drawer:nth-child(n+4){border-bottom:0}
.drawer-tab{position:absolute;top:24px;left:50%;transform:translateX(-50%);min-width:112px;padding:5px 13px;border:1px solid rgba(55,53,47,.24);border-radius:999px;background:var(--drawer-color);text-align:center;font:500 10px/1 var(--mono)}
.drawer-key{position:absolute;top:60px;color:#9c9b92;font-size:18px}
.route-drawer strong{margin-top:24px;font-size:28px;letter-spacing:-.04em}
.route-drawer>span{font-size:11px;color:var(--ink-3)}
.drawer-papers{position:absolute;left:-1px;right:-1px;bottom:50%;height:124px;padding:18px 24px;background:var(--drawer-color);border:1px solid rgba(55,53,47,.20);transform-origin:bottom;transform:perspective(500px) rotateX(-8deg) translateY(62%);box-shadow:0 -12px 28px rgba(55,53,47,.06)}
.drawer-papers i{display:block;margin-top:-7px;padding:12px;background:#ffffff;border:1px solid rgba(55,53,47,.10);font:500 10px var(--mono);box-shadow:0 4px 8px rgba(55,53,47,.04)}

.deliver-rail{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(14px,2vw,24px);width:min(1040px,80vw)}
.lane{display:flex;flex-direction:column;gap:12px;padding:26px 24px 22px;border:1px solid rgba(55,53,47,.14);background:linear-gradient(180deg,rgba(255,255,252,.92),rgba(249,249,243,.82));box-shadow:0 26px 60px rgba(55,53,47,.08)}
.lane header{display:flex;align-items:center;gap:9px;font-size:15px;font-weight:650;letter-spacing:-.02em}
.lane-dot{width:9px;height:9px;border-radius:50%;flex:none}
.dot-email{background:#df6457}.dot-hook{background:#7f9a83}.dot-export{background:#c99a4e}
.lane p{margin:0;font-size:13px;line-height:1.6;color:var(--ink-2)}
.lane code{margin-top:auto;padding:6px 9px;border:1px solid var(--line-2);background:rgba(38,39,34,.035);font:500 10px/1.4 var(--mono);color:var(--ink-2);word-break:break-all}

.story-progress{position:absolute;z-index:8;right:24px;top:22%;width:2px;height:56%;background:rgba(55,53,47,.10)}
.story-progress span{display:block;width:100%;height:100%;background:#383934;transform:scaleY(0);transform-origin:50% 0}
.story-index{position:absolute;z-index:8;right:17px;top:80%;flex-direction:column;align-items:center;gap:7px;color:var(--ink-3);font:500 9px/1 var(--mono)}
.story-index i{width:1px;height:19px;background:var(--line-strong)}
.scroll-cue{position:absolute;z-index:8;left:50%;bottom:24px;transform:translateX(-50%);font:500 10px/1 var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3)}
.scroll-cue span{display:inline-block;margin-left:7px;animation:scrollCue 1.3s ease-in-out infinite alternate}
@keyframes scrollCue{to{transform:translateY(5px)}}

/* ================= page content ================= */
.content-after-story{position:relative;background:var(--paper);padding-top:20px}
.band{padding-top:clamp(80px,11vw,148px)}
.band-label{margin:0 0 22px;font:500 11px/1 var(--mono);letter-spacing:.13em;text-transform:uppercase;color:var(--ink-3)}
.section-intro{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:clamp(24px,5vw,56px);align-items:end;margin-bottom:40px}
.section-intro h2{margin:0;font-family:var(--font-display);font-size:clamp(34px,5.2vw,68px);line-height:1;letter-spacing:-.022em;font-weight:400;text-wrap:balance}
.section-intro .em{color:var(--ink-3);font-style:italic;font-weight:400}
.intro-note{max-width:42ch;margin:0 0 6px;color:var(--ink-2);font-size:15.5px;line-height:1.62;text-wrap:pretty}

/* ---- masked per-line reveal ---- */
.lines{display:block}
.ln{display:block;overflow:hidden;padding-bottom:.09em;margin-bottom:-.09em}
.ln>span{display:block}
.motion-ready .ln>span{
  transform:translate3d(0,112%,0);opacity:0;
  transition:transform 980ms var(--ease-out),opacity 620ms var(--ease-out);
  transition-delay:var(--ln-delay,0ms);
}
.motion-ready .is-visible .ln>span{transform:translate3d(0,0,0);opacity:1}

/* ---- generic reveal ---- */
.motion-ready .reveal{
  opacity:0;transform:translate3d(0,26px,0);
  transition:opacity 760ms var(--ease-out),transform 880ms var(--ease-out);
  transition-delay:var(--reveal-delay,0ms);
}
.motion-ready .reveal.is-visible{opacity:1;transform:translate3d(0,0,0)}

.proof-strip{display:grid;grid-template-columns:minmax(0,1.45fr) repeat(3,minmax(110px,1fr));align-items:end;padding:clamp(32px,5vw,56px) 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.proof-lead{display:flex;flex-direction:column;gap:10px;padding-right:30px}
.proof-lead .band-label{margin:0;color:var(--accent)}
.proof-lead strong{font-family:var(--font-display);font-size:clamp(26px,3.2vw,42px);line-height:1.02;letter-spacing:-.02em;font-weight:400}
.proof-stat{display:flex;flex-direction:column;gap:6px;padding:5px 0 2px 22px;border-left:1px solid var(--line)}
.proof-stat strong{font-size:clamp(25px,3vw,40px);line-height:1;letter-spacing:-.06em;font-weight:550}
.proof-stat span{font:500 9px/1.3 var(--mono);letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3)}

.steps{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--line)}
.step{padding:28px 32px 22px;border-left:1px solid var(--line-2);min-width:0;background:rgba(255,255,255,.18);transition:background 420ms var(--ease-out)}
.step:first-child{border-left:0;padding-left:0}
.step:hover{background:rgba(255,255,255,.55)}
.step-n{font:500 11px/1 var(--mono);letter-spacing:.12em;color:var(--accent)}
.step h3{margin:16px 0 8px;font-size:17px;font-weight:600;letter-spacing:-.012em}
.step p{margin:0;font-size:14px;line-height:1.62;color:var(--ink-2)}

/* ================= integration tabs ================= */
.tabs{display:grid;gap:16px}
.tab-rail{display:none;position:relative;gap:4px;align-self:start;padding-bottom:10px;border-bottom:1px solid var(--line-2)}
.has-js .tab-rail{display:flex}
.tab{
  appearance:none;-webkit-appearance:none;border:0;background:transparent;cursor:pointer;
  padding:7px 14px;border-radius:999px;
  font:500 13px/1 var(--mono);letter-spacing:.02em;color:var(--ink-3);
  transition:color 260ms var(--ease-out),background 260ms var(--ease-out),transform 300ms var(--ease-out);
}
.tab:hover{color:var(--ink-2);background:rgba(38,39,34,.05)}
.tab.is-active{color:var(--ink)}
.tab:active{transform:scale(.95)}
.tab:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.tab-ink{
  position:absolute;left:0;bottom:-1px;width:1px;height:2px;background:var(--ink);
  transform:translate3d(var(--ink-x,0px),0,0) scaleX(var(--ink-w,0));
  transform-origin:0 50%;
  transition:transform 620ms var(--ease-out);
}

.panel-shell{
  --par:0px;--tilt-x:0deg;--tilt-y:0deg;
  transform:perspective(1400px) translate3d(0,var(--par),0) rotateY(var(--tilt-x)) rotateX(var(--tilt-y));
  transform-style:preserve-3d;
}
.panel{
  border-radius:6px;background:linear-gradient(150deg,#1d2024,#131518);overflow:hidden;min-width:0;
  border:1px solid var(--panel-edge);
  box-shadow:0 34px 76px -30px rgba(24,26,30,.46),0 6px 18px rgba(24,26,30,.12);
  transition:box-shadow 620ms var(--ease-out);
}
.panel-shell.is-tilting .panel{box-shadow:0 48px 96px -30px rgba(24,26,30,.52),0 10px 26px rgba(24,26,30,.16)}
.panel-bar{display:flex;align-items:center;gap:10px;padding:14px 17px;border-bottom:1px solid rgba(255,255,255,.07);min-width:0}
.traffic{display:flex;gap:5px;margin-right:2px}
.traffic i{width:7px;height:7px;border-radius:50%;background:#4b5158}
.traffic i:first-child{background:#d37b61}.traffic i:nth-child(2){background:#d6a062}.traffic i:nth-child(3){background:#879879}
.verb{flex:none;font:600 10px/1 var(--mono);letter-spacing:.09em;padding:5px 9px;border-radius:999px;background:rgba(55,53,47,.14);color:rgba(55,53,47,.16)}
.panel-path{font:12px/1.4 var(--mono);color:#8b9098;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.panel-live{margin-left:auto;color:#9fb193;font:600 9px/1 var(--mono);letter-spacing:.13em;flex:none}
.code{margin:0;padding:22px 20px 26px;overflow-x:auto;font:13px/1.8 var(--mono);color:#c6cde6;tab-size:2}
.code code{font:inherit}
.cl{display:inline}
.tok-t{color:rgba(55,53,47,.16)}
.tok-a{color:#d6a062}
.tok-s{color:#a8bd91}
.tok-k{color:#9db6d8}
.tok-p{color:#7d848c}
.tok-c{color:#6d747c;font-style:italic}
.panel-footer{display:flex;align-items:center;gap:9px;padding:13px 17px;border-top:1px solid rgba(255,255,255,.07);color:#aab0b8;font-size:11px}
.panel-check{display:grid;place-items:center;width:17px;height:17px;border-radius:50%;color:#16120f;background:#9fb193;font-size:11px;font-weight:700;flex:none}
.panel-latency{margin-left:auto;color:#9fb193;font:600 10px var(--mono);letter-spacing:.1em;flex:none}

.tab-panes{display:grid}
.tab-pane{grid-area:1/1;min-width:0}
/* The two hidden panes sat at filter:blur(7px) permanently -- invisible at opacity 0,
   but still a filtered layer the compositor carried for the life of the page. The blur
   only ever mattered during the crossfade, so visibility now retires the resting panes
   entirely; the delay lets the fade finish before the pane is dropped, and clearing the
   filter at the same moment means nothing is left filtered at rest. */
.has-js .tab-pane{
  opacity:0;transform:translate3d(0,12px,0) scale(.99);filter:blur(7px);
  pointer-events:none;visibility:hidden;
  transition:opacity 400ms var(--ease-out),transform 620ms var(--ease-out),
             filter 400ms var(--ease-out),visibility 0s linear 620ms;
}
.has-js .tab-pane.is-active{
  opacity:1;transform:translate3d(0,0,0) scale(1);filter:blur(0);
  pointer-events:auto;visibility:visible;
  transition:opacity 400ms var(--ease-out),transform 620ms var(--ease-out),
             filter 400ms var(--ease-out),visibility 0s linear 0s;
}

/* ================= payload ================= */
.payload-grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:clamp(24px,4vw,52px);align-items:start}
.payload-panel{--par:0px;transform:translate3d(0,var(--par),0)}
.payload-side{display:flex;flex-direction:column;gap:26px}
.payload-rows{margin:0;padding:0;border-top:1px solid var(--line)}
.payload-row{display:grid;gap:5px;padding:16px 0;border-bottom:1px solid var(--line-2)}
.payload-row dt{font:600 12px/1.4 var(--mono);letter-spacing:.01em;color:var(--ink)}
.payload-row dd{margin:0;font-size:13.5px;line-height:1.6;color:var(--ink-2)}
.hdr-block{padding:20px 22px;border:1px solid var(--line-2);border-radius:4px;background:rgba(255,255,255,.5)}
.hdr-title{margin:0 0 14px;font:500 10px/1 var(--mono);letter-spacing:.12em;text-transform:uppercase;color:var(--ink-3)}
.hdr-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:11px}
.hdr-list li{display:flex;flex-wrap:wrap;gap:4px 10px;font:500 11.5px/1.5 var(--mono)}
.hdr-list b{color:var(--ink);font-weight:600}
.hdr-list span{color:var(--ink-2);word-break:break-all}

/* ================= capabilities ================= */
.specs{margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:clamp(32px,5vw,64px);border-top:1px solid var(--line)}
.spec{display:grid;grid-template-columns:130px minmax(0,1fr);gap:18px;padding:20px 0;border-bottom:1px solid var(--line-2);align-items:baseline}
.spec dt{font-size:14px;font-weight:600;letter-spacing:-.01em}
.spec dd{margin:0;font-size:14px;line-height:1.6;color:var(--ink-2)}

/* ================= built for ================= */
.audience{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-top:1px solid var(--line)}
.aud-card{
  display:flex;flex-direction:column;gap:10px;
  padding:28px 26px 30px;border-left:1px solid var(--line-2);min-width:0;
  transition:background 420ms var(--ease-out),transform 300ms var(--ease-out);
}
.aud-card:first-child{border-left:0;padding-left:0}
.aud-card:hover{background:rgba(255,255,255,.55)}
.aud-card:active{transform:scale(.99)}
.aud-n{font:500 11px/1 var(--mono);letter-spacing:.12em;color:var(--accent)}
.aud-card h3{margin:4px 0 0;font-size:16px;font-weight:600;letter-spacing:-.018em}
.aud-card p{margin:0;font-size:13.5px;line-height:1.62;color:var(--ink-2)}

/* ================= FAQ ================= */
.faq{border-top:1px solid var(--line)}
.faq-item{border-bottom:1px solid var(--line-2)}
.faq-q{
  display:flex;align-items:center;justify-content:space-between;gap:20px;
  padding:22px 2px;cursor:pointer;list-style:none;
  font-size:16px;font-weight:600;letter-spacing:-.018em;
  transition:color 260ms var(--ease-out);
}
.faq-q::-webkit-details-marker{display:none}
.faq-q::marker{content:""}
.faq-q:hover{color:var(--ink-hover)}
.faq-q:focus-visible{outline:2px solid var(--ink);outline-offset:3px;border-radius:3px}
.faq-chevron{flex:none;color:var(--ink-3);transition:transform 480ms var(--ease-emph),color 260ms var(--ease-out)}
.faq-item[open] .faq-chevron{transform:rotate(180deg);color:var(--ink)}
.faq-body{padding:0 60px 24px 2px}
.faq-body p{margin:0;font-size:14px;line-height:1.7;color:var(--ink-2);max-width:70ch}
.motion-ready .faq-item[open] .faq-body{animation:faqReveal 520ms var(--ease-out) both}
@keyframes faqReveal{from{opacity:0;transform:translate3d(0,-8px,0)}to{opacity:1;transform:translate3d(0,0,0)}}

/* ================= final CTA ================= */
/* ================= product showcase =================
   The one dark section. It breaks a long warm-paper page in half, which is what
   stops the lower half reading as an appendix, and it lets the interface be the
   brightest thing on the screen -- the same reason a gallery paints the wall dark
   behind a light canvas. Full-bleed via viewport width rather than a wrapper
   escape, so it holds its edges inside the page's clipped overflow. */
.product-band{
  position:relative;
  margin:clamp(96px,13vw,176px) 0 0;
  padding:clamp(72px,9vw,124px) 0 clamp(64px,8vw,104px);
  background:
    radial-gradient(120% 140% at 50% -20%, rgba(35,131,226,.12), transparent 62%),
    linear-gradient(180deg,#1b1c18 0%,#151613 100%);
  color:#f0efe8;
  width:100vw;margin-left:calc(50% - 50vw);
}
.product-band::before,.product-band::after{
  content:"";position:absolute;left:0;right:0;height:1px;
  background:linear-gradient(90deg,transparent,rgba(240,239,232,.22),transparent);
}
.product-band::before{top:0}
.product-band::after{bottom:0}
.product-head{max-width:min(760px,calc(100% - 2 * var(--gutter,24px)));margin:0 auto clamp(40px,5vw,62px);padding:0 24px;text-align:center}
.product-head .band-label{color:rgba(240,239,232,.5)}
.product-head h2{margin:0 0 16px;font-family:var(--font-display);font-size:clamp(34px,4.8vw,62px);line-height:1.04;letter-spacing:-.022em;font-weight:400}
.product-head h2 .em{color:rgba(240,239,232,.52);font-style:italic;font-weight:500}
.product-head .intro-note{margin:0 auto;max-width:56ch;color:rgba(240,239,232,.62);font-size:15px}

/* ---- the mock ---- */
.app-shot{
  position:relative;width:min(1080px,calc(100% - 40px));margin:0 auto;
  border-radius:4px;overflow:hidden;
  background:#ffffff;color:var(--ink);
  border:1px solid rgba(240,239,232,.16);
  box-shadow:0 12px 32px rgba(0,0,0,.30),0 2px 6px rgba(0,0,0,.20);
  transform:translate3d(0,var(--par,0),0);
}
.app-chrome{display:flex;align-items:center;gap:7px;height:38px;padding:0 14px;background:#f7f6f3;border-bottom:1px solid rgba(38,39,34,.10)}
.app-chrome .dot{width:9px;height:9px;border-radius:50%;background:rgba(38,39,34,.17)}
.app-url{margin-left:12px;padding:3px 12px;border-radius:6px;background:rgba(255,255,255,.8);color:var(--ink-3);font:500 11px/1.5 var(--mono);letter-spacing:.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.app-body{display:grid;grid-template-columns:180px 1fr;min-height:372px}
.app-side{padding:14px 10px;border-right:1px solid var(--line-2);background:#f7f6f3}
.app-brand{display:flex;align-items:center;gap:7px;padding:0 8px 14px;font-weight:650;font-size:13px;letter-spacing:-.02em}
.app-brand i{width:15px;height:15px;border-radius:3px;background:linear-gradient(135deg,#3d7bf7,#7fa8ff)}
.app-nav{display:flex;align-items:center;gap:8px;height:27px;padding:0 8px;border-radius:3px;color:var(--ink-2);font-size:12.5px;font-weight:500}
.app-nav i{width:11px;height:11px;border-radius:3px;border:1.4px solid currentColor;opacity:.42}
.app-nav.on{background:rgba(38,39,34,.075);color:var(--ink);font-weight:600}
.app-nav.on i{opacity:.85}
.app-main{display:flex;flex-direction:column;min-width:0}
.app-bar{display:flex;align-items:center;gap:8px;padding:13px 16px;border-bottom:1px solid var(--line-2)}
.app-bar strong{font-size:14px;letter-spacing:-.02em}
.app-spacer{flex:1}
.app-chip{padding:3px 9px;border-radius:6px;border:1px solid var(--line);color:var(--ink-2);font-size:11px;font-weight:500;white-space:nowrap}
.app-chip.ghost{border-style:dashed}
.app-rows{padding:4px 0}
.app-row{display:grid;grid-template-columns:26px 1fr 132px 84px 40px;align-items:center;gap:11px;padding:9px 16px;border-bottom:1px solid var(--line-2)}
.app-row:last-child{border-bottom:0}
.app-av{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:rgba(38,39,34,.07);font-size:11px;font-weight:650;color:var(--ink-2)}
.app-who{display:flex;flex-direction:column;min-width:0}
.app-who b{font-size:12.5px;font-weight:600;letter-spacing:-.01em}
.app-who i{font-style:normal;font-size:11px;color:var(--ink-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.app-form{font-size:12px;color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.app-tag{justify-self:start;padding:2px 8px;border-radius:6px;font-size:10.5px;font-weight:600;letter-spacing:.01em;white-space:nowrap}
.app-tag.ok{background:rgba(78,132,96,.14);color:#3f6b52}
.app-tag.info{background:rgba(61,123,247,.13);color:#2f5fc4}
.app-tag.bad{background:rgba(201,72,58,.13);color:#a83e31}
.app-when{text-align:right;font-size:11px;color:var(--ink-3);font-variant-numeric:tabular-nums}

.product-notes{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(20px,3vw,42px);width:min(1080px,calc(100% - 40px));margin:clamp(40px,5vw,60px) auto 0;padding:0}
.product-notes>div{padding-top:16px;border-top:1px solid rgba(240,239,232,.16)}
.product-notes dt{margin-bottom:5px;font-size:13px;font-weight:600;letter-spacing:-.01em}
.product-notes dd{margin:0;color:rgba(240,239,232,.58);font-size:13.5px;line-height:1.55}

@media (max-width:860px){
  .app-body{grid-template-columns:1fr}
  .app-side{display:none}
  .app-row{grid-template-columns:24px 1fr 74px;gap:9px}
  .app-form,.app-when{display:none}
  .product-notes{grid-template-columns:1fr;gap:0}
  .product-notes>div{padding:14px 0}
}

.final-cta{display:flex;align-items:end;justify-content:space-between;gap:30px;margin-top:clamp(92px,13vw,168px);padding:clamp(34px,5vw,62px) 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.final-cta h2{margin:0;font-family:var(--font-display);font-size:clamp(34px,5vw,66px);line-height:1.02;letter-spacing:-.022em;font-weight:400}
.final-cta .em{color:var(--ink-3);font-style:italic;font-weight:500}
.cta-note{max-width:45ch;margin:18px 0 0;color:var(--ink-2);font-size:14px}
.final-cta .btn{flex:none}

/* ================= footer ================= */
.foot{margin-top:clamp(56px,8vw,92px);background:var(--paper-2);border-top:1px solid var(--line-2)}
.foot-in{display:grid;grid-template-columns:minmax(0,1.6fr) repeat(2,minmax(0,1fr));gap:clamp(24px,5vw,60px);padding:clamp(38px,6vw,64px) clamp(20px,4vw,34px)}
.foot-brand{display:flex;flex-direction:column;gap:14px;max-width:38ch}
.foot-brand .brand-lockup{height:30px}
.foot-brand p{margin:0;font-size:13px;line-height:1.65;color:var(--ink-2)}
.foot-col{display:flex;flex-direction:column;gap:11px}
.foot-h{margin:0 0 3px;font:500 10px/1 var(--mono);letter-spacing:.12em;text-transform:uppercase;color:var(--ink-3)}
.foot-col a{font-size:13.5px;color:var(--ink-2);text-decoration:none;width:fit-content;transition:color 220ms var(--ease-out),transform 320ms var(--ease-out)}
.foot-col a:hover{color:var(--ink);transform:translateX(3px)}
.foot-base{display:flex;flex-wrap:wrap;gap:10px 24px;justify-content:space-between;padding:20px clamp(20px,4vw,34px);border-top:1px solid var(--line-2);font-size:12px;color:var(--ink-3)}

/* ================= responsive ================= */
@media (max-width:1040px){
  .payload-grid{grid-template-columns:minmax(0,1fr)}
  .audience{grid-template-columns:repeat(2,minmax(0,1fr))}
  .aud-card:nth-child(odd){border-left:0;padding-left:0}
  .aud-card:nth-child(n+3){border-top:1px solid var(--line-2)}
}
@media (max-width:940px){
  .section-intro{grid-template-columns:minmax(0,1fr);gap:18px;align-items:start}
  .intro-note{max-width:56ch}
  .steps{grid-template-columns:minmax(0,1fr)}
  .step{border-left:0;padding:22px 0;border-bottom:1px solid var(--line-2)}
  .step:last-child{border-bottom:0}
  .specs{grid-template-columns:minmax(0,1fr)}
  .final-cta{align-items:flex-start;flex-direction:column}
  .foot-in{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
  .foot-brand{grid-column:1/-1}
}
@media (max-width:900px){
  .motion-ready .story-stage{min-height:580px}
  .motion-ready .story-stage::before{inset:var(--nav-h) 24px 0}
  .story-meta{font-size:8px}.story-meta-left{left:30px}.story-meta-right{right:30px}
  .story-meta-right span:first-child,.story-meta-right i{display:none}
  .scene-caption{top:18px;max-width:calc(100vw - 92px);white-space:normal;justify-content:center;text-align:center;font-size:12px;line-height:1.35}
  .question-lockup{gap:9px}
  .paper-burst{width:105px;height:92px;transform:scale(.82)}
  .inbox-sheet{width:91vw;min-height:500px;padding:64px 18px 22px 58px}
  .sheet-head{left:58px;right:18px}
  .sheet-rail{width:38px}
  .response-row{grid-template-columns:30px minmax(0,1fr) 50px;min-height:76px;gap:9px;font-size:13px}
  .response-row .row-tag{display:none}
  .sheet-note{display:none}
  .sheet-summary{gap:14px;flex-wrap:wrap}
  .route-board{width:90vw;grid-template-columns:repeat(2,1fr)}
  .route-drawer{min-height:155px}
  .route-drawer:nth-child(3n){border-right:1px solid rgba(55,53,47,.19)}
  .route-drawer:nth-child(2n){border-right:0}
  .route-drawer:nth-child(n+4){border-bottom:1px solid rgba(55,53,47,.19)}
  .route-drawer:nth-child(n+5){border-bottom:0}
  .route-drawer strong{font-size:23px}
  .drawer-tab{top:17px}.drawer-key{top:49px}
  .deliver-rail{width:90vw;grid-template-columns:minmax(0,1fr);gap:10px}
  .lane{padding:16px 18px 14px;gap:7px}
  .lane p{font-size:12px}
  .proof-strip{grid-template-columns:1.4fr repeat(3,1fr)}
  .proof-stat{padding-left:14px}
  .proof-stat span{font-size:8px}
}
@media (max-width:760px){
  :root{--nav-h:64px}
  .nav-in{gap:10px;padding-left:16px;padding-right:16px}
  .nav-links{display:none}
  .nav.is-condensed .nav-in{height:56px}
  .nav-actions{display:none}
  .brand-lockup{height:28px;max-width:126px}
  .nav-mobile{display:block;margin-left:auto}
  .faq-body{padding-right:8px}
  .faq-q{font-size:15px}
}
@media (max-width:560px){
  /* Mobile browsers can preserve the intrinsic width of the pinned story while
     the desktop scene is being promoted to a compositor layer. Keep every
     ancestor and the active scene tied to the visual viewport so the hero never
     becomes a narrow, clipped desktop column. */
  html,body{width:100%;max-width:100%;overflow-x:hidden}
  main,.motion-story,.story-stage{width:100%;max-width:100%;min-width:0}
  .motion-ready .story-stage{width:100vw;max-width:100vw;margin-left:0;overflow:hidden}
  .motion-ready .story-scene{width:100%;max-width:100%;min-width:0;box-sizing:border-box}
  .nav-in{padding-left:14px;padding-right:14px}
  .nav-menu-label{display:none}
  .nav-menu-toggle{width:40px;padding:0}
  .motion-ready .story-stage{min-height:max(580px,calc(100svh - var(--nav-h)))}
  .motion-ready .story-stage::before{inset:var(--nav-h) 16px 0}
  .motion-ready .motion-story{height:440vh}
  .story-meta-right{display:none}
  .story-meta-left{left:26px}
  .story-mark{display:none}
  .question-lockup{width:100%;max-width:340px;flex-wrap:wrap;gap:4px 8px;font-size:clamp(41px,12.8vw,58px);padding:0}
  .paper-burst{order:3;flex-basis:132px;width:132px;margin-top:10px}
  .scene-question{box-sizing:border-box;padding-left:24px;padding-right:24px;gap:14px}
  .scene-question>p{width:min(100%,320px);max-width:100%;padding:0;font-size:15px;line-height:1.48}
  .hero-cta{width:min(100%,320px)}
  .hero-cta .btn{width:100%;min-width:0}
  .hero-assure{max-width:300px;margin-top:8px;line-height:1.55}
  .scene-caption{max-width:calc(100vw - 48px)}
  .inbox-sheet{width:93vw;min-height:452px;padding-left:50px}
  .sheet-head{left:50px}
  .sheet-endpoint,.sheet-summary span:not(:first-child){display:none}
  .response-row{grid-template-columns:28px minmax(0,1fr) 43px;min-height:72px;font-size:12px}
  .response-row em{font-size:9px}
  .route-board{width:92vw}
  .route-drawer{min-height:140px}
  .drawer-tab{min-width:94px;font-size:9px}
  .story-progress{right:9px}
  .story-index{right:3px;top:79%}
  .scroll-cue{bottom:16px}
  .proof-strip{grid-template-columns:1fr 1fr;gap:22px 0}
  .proof-lead{grid-column:1/-1;padding:0 0 8px}
  .proof-stat:nth-child(3){border-left:0;padding-left:0}
  .audience{grid-template-columns:minmax(0,1fr)}
  .aud-card{border-left:0;padding:22px 0}
  .aud-card:nth-child(n+2){border-top:1px solid var(--line-2)}
  .spec{grid-template-columns:minmax(0,1fr);gap:5px}
  .code{font-size:12px;padding:18px 16px 22px}
  .tab-rail{overflow-x:auto;scrollbar-width:none;padding-right:4px}
  .tab-rail::-webkit-scrollbar{display:none}
  .tab{flex:0 0 auto;padding-left:12px;padding-right:12px}
  .app-shot{width:calc(100vw - 32px)}
  .app-chrome{padding-left:10px;padding-right:10px}
  .app-url{margin-left:5px;max-width:46vw;padding-left:8px;padding-right:8px}
  .app-bar{padding-left:12px;padding-right:12px}
  .app-row{padding-left:12px;padding-right:12px}
  .foot-in{grid-template-columns:minmax(0,1fr)}
  .final-cta .btn{width:100%}
}
@media (max-width:360px){
  .brand-lockup{height:25px;max-width:108px}
  .nav-menu-toggle{width:36px}
  .motion-ready .story-stage{min-height:600px}
  .hero-assure{font-size:9px;letter-spacing:.04em}
}

/* ================= reduced motion =================
   landing.js also swaps motion-ready for motion-static, which drops the pinned
   story back to the readable stack. This block is the declarative belt-and-braces
   for anyone who flips the OS setting after the page has already booted. */
@media (prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
  *,*::before,*::after{
    transition-duration:.01ms !important;
    animation-duration:.01ms !important;
    animation-iteration-count:1 !important;
  }
  .scroll-cue span{animation:none}
  .motion-ready .motion-story{height:auto}
  .motion-ready .story-stage{position:relative;top:auto;height:auto;min-height:0}
  .motion-ready .story-stage::before{display:none}
  .motion-ready .story-scene{position:relative;inset:auto;padding:clamp(54px,8vw,104px) 0;opacity:1;visibility:visible;pointer-events:auto;transform:none;filter:none}
  .motion-ready .story-meta,
  .motion-ready .story-mark,
  .motion-ready .story-progress,
  .motion-ready .story-index,
  .motion-ready .scroll-cue{display:none}
  .motion-ready .reveal,.motion-ready .reveal.is-visible{opacity:1;transform:none}
  .motion-ready .ln>span{transform:none;opacity:1}
  .panel-shell,.payload-panel{transform:none}
  .btn:hover,.btn:active,.step:hover,.aud-card:hover,.aud-card:active,.story-link:hover{transform:none}
}

/* ---- hero: big bold sans, one highlighted word ----------------------------
   The headline was set in the display serif. That reads editorial, and this page
   is selling infrastructure -- the reference the brief points at is the opposite:
   very large, very bold, very tight, one word picked out in a soft pill.

   Instrument Sans is variable to 700, so the weight below is a real cut of the
   face rather than a synthesised bold. Tracking has to go NEGATIVE hard at this
   size: letterfit that looks right at 16px looks loose and spindly at 96px. */
.hero-h1{
  margin:0 0 18px;
  max-width:15ch;
  font-family:var(--font);
  font-size:clamp(38px,7.2vw,96px);
  font-weight:700;
  line-height:1.02;
  letter-spacing:-.042em;
  text-wrap:balance;
}
/* The pill sits on the text baseline, so its padding is horizontal only and the
   radius is a full round -- a rectangle here would read as a code token. */
.hero-mark{
  display:inline-flex;
  align-items:center;
  gap:.28em;
  padding:0 .3em 0 .26em;
  border-radius:999px;
  background:rgba(35,131,226,.10);
  color:var(--accent);
  white-space:nowrap;
}
.hero-mark i{
  width:.34em;height:.34em;border-radius:50%;
  background:var(--accent-fill);
  flex:none;
}

/* Two buttons, Notion's pairing: a solid brand fill and a tinted ghost. */
.btn-brand{
  background:var(--accent-fill);
  color:#fff;
  border:1px solid transparent;
  font-weight:600;
}
.btn-brand:hover{background:var(--accent);color:#fff}
.btn-soft{
  background:rgba(35,131,226,.09);
  color:var(--accent);
  border:1px solid transparent;
  font-weight:600;
}
.btn-soft:hover{background:rgba(35,131,226,.15);color:var(--accent)}

@media (max-width:620px){
  .hero-h1{max-width:none;letter-spacing:-.03em}
}


/* ================= self-playing demos =====================================
   Two rules hold across every stage below.

   1. The RESTING state is the finished state. Each keyframe set starts somewhere
      else and returns, so a browser that never runs the animation -- or anyone on
      prefers-reduced-motion -- sees the outcome rather than an empty box. No
      declaration outside a keyframe block sets opacity to 0.
   2. Nothing runs off screen. landing.js toggles is-playing from an
      IntersectionObserver; every animation here is parked until its card lands.
      An infinite loop in a section nobody is looking at is pure waste, and that
      is what made this page drag before. */
.fx-grid{
  display:grid;
  grid-template-columns:repeat(auto-fit,minmax(272px,1fr));
  gap:14px;
  margin-top:34px;
}
.fx-card{
  margin:0;
  padding:18px 18px 0;
  border:1px solid var(--line);
  border-radius:6px;
  background:var(--paper);
  overflow:hidden;
}
.fx-cap{display:block;margin-bottom:14px}
.fx-cap strong{display:block;font-size:14px;font-weight:600;letter-spacing:-.012em}
.fx-cap span{display:block;margin-top:5px;font-size:13px;line-height:1.5;color:var(--ink-3)}

.fx-stage{
  position:relative;
  height:190px;
  margin:0 -18px;
  padding:14px 18px 18px;
  border-top:1px solid var(--line-2);
  background:var(--paper-2);
  overflow:hidden;
  font-size:11.5px;
}
.fx-stage *{animation-play-state:paused}
.fx-card.is-playing .fx-stage *{animation-play-state:running}

/* ---- shared row furniture ---- */
.fx-row,.fx-line,.fx-mini-row,.fx-pick{
  display:flex;align-items:center;gap:7px;
  padding:6px 8px;border-radius:3px;background:var(--paper);
  border:1px solid var(--line-2);
}
.fx-rows{display:flex;flex-direction:column;gap:6px}
.fx-plus,.fx-grip{color:var(--ink-3);font-size:10px;width:9px;text-align:center;flex:none}
.fx-av{
  display:grid;place-items:center;width:18px;height:18px;border-radius:50%;
  background:rgba(55,53,47,.06);font-size:9px;font-weight:650;color:var(--ink-2);flex:none;
}
.fx-who{display:flex;flex-direction:column;min-width:0;flex:1}
.fx-who b{font-size:11px;font-weight:600}
.fx-who i{font-style:normal;font-size:10px;color:var(--ink-3)}
.fx-chip{
  padding:1px 6px;border-radius:999px;font-size:9.5px;font-weight:600;flex:none;
  background:rgba(35,131,226,.10);color:var(--accent);
}
.fx-chip.mute{background:rgba(55,53,47,.07);color:var(--ink-3)}

/* ---- 1. drag ---- */
.fx-drag .fx-row-part{animation:fxPart 5s var(--ease-out) infinite}
.fx-drag .fx-row-lift{position:relative;z-index:2;animation:fxLift 5s var(--ease-out) infinite}
@keyframes fxPart{
  0%,14%{transform:translateY(0)}
  30%,62%{transform:translateY(38px)}
  80%,100%{transform:translateY(0)}
}
@keyframes fxLift{
  0%,14%{transform:translate3d(0,0,0) scale(1)}
  30%{transform:translate3d(6px,-42px,0) scale(1.02)}
  62%{transform:translate3d(0,-76px,0) scale(1.02)}
  80%,100%{transform:translate3d(0,0,0) scale(1)}
}

/* ---- 2. slash ---- */
.fx-slash{display:flex;flex-direction:column;gap:8px}
.fx-typed{position:relative;font-family:var(--mono);font-size:11px;color:var(--ink)}
.fx-cover{
  position:absolute;inset:0 -2px 0 0;background:var(--paper-2);
  border-left:1.5px solid var(--accent-fill);
  transform:translateX(100%);
  animation:fxType 5s steps(8,end) infinite;
}
@keyframes fxType{0%{transform:translateX(0)}45%,100%{transform:translateX(100%)}}
.fx-menu{
  display:flex;flex-direction:column;gap:2px;padding:6px;
  border:1px solid var(--line);border-radius:4px;background:var(--paper);
}
.fx-menu-h{font-size:9px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);padding:0 4px 3px}
.fx-item{padding:4px 6px;border-radius:3px;font-size:11px;color:var(--ink-2)}
.fx-item-out{animation:fxFilterOut 5s var(--ease-out) infinite}
.fx-item-hit{
  background:rgba(35,131,226,.10);color:var(--accent);font-weight:600;
  animation:fxFilterHit 5s var(--ease-out) infinite;
}
@keyframes fxFilterOut{
  0%,46%{opacity:1;transform:translateY(0)}
  58%,92%{opacity:0;transform:translateY(-4px)}
  100%{opacity:1;transform:translateY(0)}
}
@keyframes fxFilterHit{
  0%,46%{transform:translateY(0)}
  58%,92%{transform:translateY(-26px)}
  100%{transform:translateY(0)}
}
.fx-result{
  display:flex;align-items:center;gap:6px;font-size:10.5px;color:var(--accent-2);
  animation:fxPop 5s var(--ease-out) infinite;
}
.fx-tick{font-style:normal}
@keyframes fxPop{
  0%,70%{opacity:0;transform:translateY(4px)}
  82%,100%{opacity:1;transform:translateY(0)}
}

/* ---- 3. cursors ---- */
.fx-crowd{position:relative}
.fx-mini{display:flex;flex-direction:column;gap:5px}
.fx-mini-h{font-size:9px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3)}
.fx-mini-row{position:relative}
.fx-mini-row b{font-size:11px;font-weight:600}
.fx-mini-row em{font-style:normal;font-size:10px;color:var(--ink-3);flex:1}
.fx-sel{position:absolute;inset:-1px;border-radius:3px;border:1.5px solid transparent;pointer-events:none}
.fx-sel-a{border-color:rgba(35,131,226,.55);animation:fxSelA 7s var(--ease-out) infinite}
.fx-sel-b{border-color:rgba(15,123,85,.55);animation:fxSelB 7s var(--ease-out) infinite}
@keyframes fxSelA{0%,10%{opacity:0}18%,52%{opacity:1}60%,100%{opacity:0}}
@keyframes fxSelB{0%,26%{opacity:0}34%,88%{opacity:1}96%,100%{opacity:0}}
.fx-tagged{
  padding:1px 6px;border-radius:999px;font-size:9px;font-weight:600;
  background:rgba(15,123,85,.12);color:var(--accent-2);
  animation:fxTag 7s var(--ease-out) infinite;
}
@keyframes fxTag{
  0%,44%{opacity:0;transform:scale(.9)}
  54%,100%{opacity:1;transform:scale(1)}
}
.fx-cur{
  position:absolute;display:inline-flex;align-items:center;gap:3px;
  font-size:9px;font-weight:600;color:#fff;pointer-events:none;
}
.fx-cur b{padding:1px 5px;border-radius:3px;font-weight:600}
.fx-cur-a{left:34%;top:26%;animation:fxCurA 7s var(--ease-out) infinite}
.fx-cur-a b{background:var(--accent-fill)}
.fx-cur-b{left:20%;top:52%;animation:fxCurB 7s var(--ease-out) infinite}
.fx-cur-b b{background:var(--accent-2)}
@keyframes fxCurA{
  0%,14%{transform:translate3d(0,0,0)}
  40%{transform:translate3d(38px,34px,0)}
  64%{transform:translate3d(-10px,6px,0)}
  100%{transform:translate3d(0,0,0)}
}
@keyframes fxCurB{
  0%,20%{transform:translate3d(0,0,0)}
  46%,84%{transform:translate3d(44px,-6px,0)}
  100%{transform:translate3d(0,0,0)}
}

/* ---- 4. export ---- */
.fx-export{display:flex;flex-direction:column;gap:5px}
.fx-pick:nth-child(1){--d:0ms}
.fx-pick:nth-child(2){--d:110ms}
.fx-pick:nth-child(3){--d:220ms}
.fx-pick:nth-child(4){--d:330ms}
.fx-box{position:relative;width:13px;height:13px;border:1.5px solid var(--line-strong);border-radius:3px;flex:none}
.fx-fill{
  position:absolute;inset:-1.5px;border-radius:3px;background:var(--accent-fill);
  animation:fxBox 6s var(--ease-out) infinite;animation-delay:var(--d,0ms);
}
@keyframes fxBox{0%,8%{transform:scale(0)}20%,100%{transform:scale(1)}}
.fx-check{
  position:absolute;inset:0;display:grid;place-items:center;
  color:#fff;font-size:9px;font-weight:700;
  animation:fxCheck 6s var(--ease-out) infinite;animation-delay:var(--d,0ms);
}
@keyframes fxCheck{0%,10%{opacity:0}22%,100%{opacity:1}}
.fx-mail{flex:1;font-size:10.5px;color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fx-when-s{font-size:9.5px;color:var(--ink-3);flex:none}
.fx-bar{display:flex;align-items:center;gap:8px;margin-top:3px}
.fx-count{font-size:10px;color:var(--ink-3)}
.fx-btn{
  margin-left:auto;padding:3px 9px;border-radius:3px;
  background:var(--accent-fill);color:#fff;font-size:10px;font-weight:600;
  animation:fxPress 6s var(--ease-out) infinite;
}
@keyframes fxPress{0%,58%{transform:scale(1)}64%{transform:scale(.94)}70%,100%{transform:scale(1)}}
.fx-file{
  display:flex;align-items:center;gap:6px;margin-top:6px;padding:5px 8px;
  border:1px dashed var(--line-strong);border-radius:3px;
  font-size:10px;color:var(--ink-2);
  animation:fxPop 6s var(--ease-out) infinite;
}
.fx-file-i{padding:1px 5px;border-radius:2px;background:rgba(15,123,85,.12);color:var(--accent-2);font-size:8.5px;font-weight:700}

/* ---- 5. the email going out ----
   Six elements: two lines of content, the flap that folds over them, the stamp,
   the arc it travels, and the mailbox that ticks up. The flap is a panel rotated
   on its X axis, which is why it folds rather than slides. */
.fx-post{display:grid;place-items:center}
.fx-letter{
  position:relative;width:150px;padding:11px 12px 13px;
  border:1px solid var(--line);border-radius:3px;background:var(--paper);
  box-shadow:0 1px 2px rgba(55,53,47,.06);
  animation:fxSend 6.5s var(--ease-out) infinite;
}
.fx-letter-lines{display:flex;flex-direction:column;gap:5px}
.fx-letter-lines i{
  font-style:normal;font-size:9.5px;color:var(--ink-2);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
  animation:fxInk 6.5s var(--ease-out) infinite;
}
.fx-letter-lines i:nth-child(2){animation-delay:.18s}
@keyframes fxInk{0%{opacity:0;transform:translateY(3px)}12%,100%{opacity:1;transform:translateY(0)}}
.fx-flap{
  position:absolute;left:-1px;right:-1px;top:-1px;height:52%;
  border:1px solid var(--line);border-bottom:0;border-radius:3px 3px 0 0;
  background:linear-gradient(180deg,var(--paper-2),var(--paper));
  transform-origin:50% 0;
  animation:fxFold 6.5s var(--ease-out) infinite;
}
@keyframes fxFold{
  0%,26%{transform:rotateX(180deg)}
  40%,100%{transform:rotateX(0deg)}
}
.fx-stamp{
  position:absolute;right:8px;bottom:7px;
  display:grid;place-items:center;width:16px;height:16px;border-radius:50%;
  background:var(--accent-2);color:#fff;font-size:9px;font-weight:700;
  animation:fxStamp 6.5s var(--ease-out) infinite;
}
@keyframes fxStamp{
  0%,42%{opacity:0;transform:scale(1.7) rotate(-12deg)}
  50%,100%{opacity:1;transform:scale(1) rotate(-12deg)}
}
@keyframes fxSend{
  0%,46%{transform:translate3d(0,0,0) scale(1) rotate(0deg)}
  62%{transform:translate3d(46px,-40px,0) scale(.58) rotate(7deg)}
  74%,100%{transform:translate3d(0,0,0) scale(1) rotate(0deg)}
}
.fx-arc{
  position:absolute;right:26px;top:34px;width:52px;height:34px;
  border-top:1.5px dashed rgba(35,131,226,.5);
  border-right:1.5px dashed rgba(35,131,226,.5);
  border-radius:0 60% 0 0;
  animation:fxArc 6.5s var(--ease-out) infinite;
}
@keyframes fxArc{0%,48%{opacity:0}58%,70%{opacity:1}78%,100%{opacity:0}}
.fx-mailbox{
  position:absolute;right:14px;top:14px;
  display:flex;align-items:center;gap:6px;
  padding:5px 8px;border:1px solid var(--line);border-radius:3px;background:var(--paper);
}
.fx-mailbox-i{font-size:11px;color:var(--ink-3)}
.fx-mailbox-t{font-size:9.5px;color:var(--ink-2)}
.fx-badge{
  display:grid;place-items:center;min-width:15px;height:15px;padding:0 4px;
  border-radius:999px;background:var(--accent-fill);color:#fff;
  font-size:9px;font-weight:700;
  animation:fxBadge 6.5s var(--ease-out) infinite;
}
@keyframes fxBadge{
  0%,64%{opacity:0;transform:scale(.4)}
  72%{opacity:1;transform:scale(1.25)}
  78%,100%{opacity:1;transform:scale(1)}
}

@media (max-width:520px){
  .fx-stage{height:172px}
}

@media (prefers-reduced-motion:reduce){
  /* Every set above ends on the finished state, so cutting the animation leaves
     each element exactly where the plain CSS already puts it. The two that rest
     mid-transform are pinned explicitly. */
  .fx-stage *{animation:none !important}
  .fx-flap{transform:rotateX(0deg)}
  .fx-cover{transform:translateX(100%)}
}



/* ---- tap targets ----
   WCAG 2.5.8 asks for 24px minimum on a pointer target; 36 is the smallest that
   is comfortable on a phone. The code tabs sat at 27px and the footer links at
   22px. The padding is vertical only, so nothing moves on the page -- the hit
   area grows into space the layout already had. */
.tab{min-height:36px;display:inline-flex;align-items:center}
.foot-col a{display:inline-flex;align-items:center;min-height:36px}

/* ---- FAQ: no layout jump ----
   The body animates in from its own transform rather than the row growing, so
   the questions below it do not shuffle while it opens. */
.faq-q{min-height:44px}

`;
