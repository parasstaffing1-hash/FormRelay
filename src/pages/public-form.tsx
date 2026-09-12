import { FC, Child } from "hono/jsx";
import { FormRow } from "../types";
import { Block, FormSchema, FormSchemaV2, isSchemaV2 } from "../blocks";
import { LogicContext, pipeText, resolveVariables } from "../logic";
import { CSS } from "../ui/styles";
import { escapeScriptJson } from "../util";

type Props = {
  form: FormRow;
  schema: FormSchema | null;
  origin: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
  /** Signed render-time tokens: response timing and the proof-of-work challenge. */
  trust?: { startToken: string; powChallenge: string; powBits: number };
  /** Public Turnstile key; the secret is never rendered into the page. */
  turnstileSiteKey?: string;
  /** Optional language override from ?lang=. */
  locale?: string;
};

type Theme = { font?: string; background?: string; text?: string; button?: string; radius?: number; logo?: string; cover?: string };

const PUBLIC_CSS = String.raw`
/* Respondent-facing surface. Theme variables (--form-*) are author-supplied and
   sanitised before render; everything else resolves to a product token. */
.public-wrap {
  min-height: 100vh; padding: var(--space-8) var(--space-4);
  background: var(--form-bg, #f8f8f7);
  color: var(--form-text, #1a1a1a);
  font-family: var(--form-font, var(--font-ui));
  display: flex; align-items: flex-start; justify-content: center;
}
.public-card {
  width: 100%; max-width: 640px; background: #fff;
  border: 1px solid var(--border);
  border-radius: var(--form-radius, var(--radius-xl));
  box-shadow: var(--shadow-xs); overflow: hidden;
}
.public-cover { height: 120px; background: var(--form-button, var(--primary)) center/cover no-repeat; }
.public-logo { max-height: 38px; max-width: 180px; object-fit: contain; margin-bottom: var(--space-3); }
.public-head { padding: var(--space-6) var(--space-6) 0; }
.public-head h1 { font-size: var(--text-h1); line-height: var(--leading-h1); font-weight: var(--weight-semibold); letter-spacing: var(--tracking-tight); }
.public-head p { font-size: var(--text-body-sm); color: var(--muted-foreground); margin-top: var(--space-1); }
.public-body { padding: var(--space-5) var(--space-6) var(--space-6); }
.public-foot {
  padding: var(--space-3) var(--space-6); border-top: 1px solid var(--border-subtle);
  background: var(--surface-subtle); font-size: var(--text-caption);
  color: var(--subtle-foreground); text-align: center;
}

.field-error { font-size: var(--text-caption); color: var(--danger); margin-top: 6px; }
.input.input-error, .textarea.input-error, .select.input-error { border-color: var(--danger); }
.input.input-error:focus, .textarea.input-error:focus { box-shadow: 0 0 0 3px var(--danger-subtle); }
.signature-pad { border: 1px solid var(--border); border-radius: var(--form-radius, 9px); background: #fff; overflow: hidden; }
.signature-pad canvas { display:block; width:100%; touch-action:none; cursor:crosshair; background:linear-gradient(180deg,transparent 96%,rgba(20,21,26,.12) 96%); }
.signature-actions { display:flex; justify-content:flex-end; padding:6px 8px; border-top:1px solid var(--border-subtle); background:var(--surface-subtle); }
.signature-actions button { border:0; background:transparent; color:var(--muted-foreground); font-size:12px; cursor:pointer; padding:4px 6px; }
.calculated-output { background:var(--surface-subtle) !important; color:var(--muted-foreground); }

.radio-group, .check-group { display: flex; flex-direction: column; gap: var(--space-2); margin-top: 2px; }
.rating-group { display: flex; gap: var(--space-2); align-items: center; flex-wrap: wrap; margin-top: 2px; }
.rating-group label { display: inline-flex; align-items: center; gap: var(--space-1); cursor: pointer; }

.heading-block { font-size: var(--text-h2); line-height: var(--leading-h2); font-weight: var(--weight-semibold); margin: var(--space-3) 0 var(--space-2); }
.paragraph-block { font-size: var(--text-body-sm); color: var(--muted-foreground); margin: 6px 0 var(--space-3); line-height: 1.6; }

.page-section { display: block; }
.page-section[hidden] { display: none; }
.progress-track { height: 4px; background: var(--muted); margin: 0 var(--space-6) var(--space-4); border-radius: var(--radius-full); overflow: hidden; }
.progress-fill { height: 100%; background: var(--form-button, var(--primary)); transition: width var(--motion-slow) var(--ease); }

.page-actions { display: flex; gap: var(--space-2); margin-top: var(--space-4); }
.page-actions .btn { flex: 1; }
.resume-note { font-size: var(--text-caption); color: var(--subtle-foreground); margin-top: var(--space-3); text-align: center; }
.closed-form { padding: var(--space-8) var(--space-6); text-align: center; }
.closed-form h2 { font-size: var(--text-h2); margin: 0 0 var(--space-2); }

/* --- respondent polish -------------------------------------------------
   The public form is the only surface most people ever see, so it gets a
   looser rhythm and larger controls than the dense admin UI. Scoped to
   .public-card so none of this leaks into the dashboard. Author themes still
   win: every override falls back through the --form-* custom properties. */
.public-wrap { padding: clamp(24px, 7vh, 72px) var(--space-4); }
.public-card {
  max-width: 620px;
  border-color: rgba(20, 21, 26, 0.10);
  box-shadow: 0 1px 2px rgba(16, 18, 24, 0.04), 0 12px 32px -12px rgba(16, 18, 24, 0.10);
}
.public-head { padding: var(--space-8) var(--space-8) 0; }
.public-head h1 {
  font-size: 27px; line-height: 1.16; letter-spacing: -0.025em;
  font-weight: var(--weight-semibold); margin: 0;
}
.public-head p { font-size: 14px; line-height: 1.6; margin-top: var(--space-2); }
.public-body { padding: var(--space-6) var(--space-8) var(--space-8); }

.public-card .page-section > h2 {
  font-size: 11px; letter-spacing: 0.11em; text-transform: uppercase;
  font-weight: var(--weight-semibold); color: var(--subtle-foreground);
  margin: 0 0 var(--space-4);
}
.public-card .field { margin-bottom: var(--space-5); }
.public-card .field > label {
  font-size: 13.5px; font-weight: var(--weight-medium);
  letter-spacing: -0.005em; margin-bottom: 7px;
}
.public-card .input,
.public-card .select,
.public-card .textarea {
  height: 44px; padding: 0 13px; font-size: 15px;
  border-radius: var(--form-radius, 9px);
  border-color: rgba(20, 21, 26, 0.14);
  background: #fff;
}
.public-card .textarea { height: auto; min-height: 116px; padding: 11px 13px; line-height: 1.6; }
.public-card .input:focus,
.public-card .select:focus,
.public-card .textarea:focus {
  border-color: var(--form-button, #15161a);
  box-shadow: 0 0 0 3px rgba(20, 21, 26, 0.09);
  outline: none;
}
.public-card .input::placeholder,
.public-card .textarea::placeholder { color: rgba(20, 21, 26, 0.38); }

.public-card .page-actions { margin-top: var(--space-6); gap: var(--space-3); }
.public-card .page-actions .btn,
.public-card .public-body > form > .btn {
  height: 46px !important; font-size: 15px; font-weight: var(--weight-medium);
  border-radius: var(--form-radius, 9px); letter-spacing: -0.005em;
}
.public-card .btn-primary { background: var(--form-button, #15161a); }
.public-card .btn-primary:hover { background: var(--form-button, #000); filter: brightness(1.08); }
.public-card .resume-note { margin-top: var(--space-4); font-size: 12.5px; }
.public-foot { padding: var(--space-4) var(--space-6); font-size: 12px; }
.locale-switch { display:flex; justify-content:flex-end; gap:6px; flex-wrap:wrap; margin:0 0 var(--space-4); }
.locale-switch a { padding:4px 8px; border:1px solid var(--border); border-radius:999px; font-size:12px; color:var(--muted-foreground); transition:background var(--motion-fast) var(--ease), color var(--motion-fast) var(--ease), border-color var(--motion-fast) var(--ease); }
.locale-switch a:hover, .locale-switch a[aria-current="true"] { background:var(--primary-subtle); color:var(--primary); border-color:var(--primary-ring); }

/* Match the launch surface while preserving every author-controlled theme value. */
.public-wrap { background:radial-gradient(760px 420px at 90% -6%,rgba(216,161,106,.20),transparent 70%),radial-gradient(620px 420px at 0% 34%,rgba(124,130,111,.10),transparent 70%),var(--form-bg,var(--background)); }
.public-card { max-width:680px; border-radius:24px; background:rgba(255,252,248,.78); border-color:rgba(52,35,25,.13); box-shadow:0 28px 80px rgba(59,39,25,.12),inset 0 1px 0 rgba(255,255,255,.74); backdrop-filter:blur(22px) saturate(130%); -webkit-backdrop-filter:blur(22px) saturate(130%); }
.public-cover { height:132px; background-image:linear-gradient(135deg,rgba(185,111,62,.78),rgba(226,193,159,.48)); }
.public-head { padding:var(--space-10) var(--space-10) 0; }
.public-head h1 { font-size:clamp(26px,4vw,38px); line-height:1.05; letter-spacing:-.05em; }
.public-head p { color:rgba(52,35,25,.62); }
.public-body { padding:var(--space-8) var(--space-10) var(--space-10); }
.public-card .field > label { font-family:var(--font-mono); font-size:10px; letter-spacing:.06em; text-transform:uppercase; color:rgba(52,35,25,.62); }
.public-card .input,.public-card .select,.public-card .textarea { border-radius:12px; background:rgba(255,252,248,.72); border-color:rgba(52,35,25,.18); }
.public-card .input:focus,.public-card .select:focus,.public-card .textarea:focus { border-color:var(--form-button,var(--primary)); box-shadow:0 0 0 4px rgba(185,111,62,.12),0 6px 18px rgba(52,35,25,.06); }
.public-card .btn-primary { background:linear-gradient(135deg,var(--form-button,var(--primary)),color-mix(in srgb,var(--form-button,var(--primary)) 78%,#e2c19f)); border-radius:var(--radius-full); }
.public-foot { background:rgba(239,231,221,.48); border-top-color:rgba(52,35,25,.09); }

@media (max-width: 600px) {
  .public-wrap { padding: 0; }
  .public-card { border-radius: 0; border-left: 0; border-right: 0; min-height: 100vh; }
  .public-head { padding: var(--space-8) var(--space-5) 0; }
  .public-body { padding: var(--space-5) var(--space-5) var(--space-6); }
}
`;

function parseTheme(raw: string | null | undefined): Theme {
  if (!raw) return {};
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    return {
      font: typeof value.font === "string" ? value.font : undefined,
      background: typeof value.background === "string" ? value.background : undefined,
      text: typeof value.text === "string" ? value.text : undefined,
      button: typeof value.button === "string" ? value.button : undefined,
      radius: typeof value.radius === "number" ? value.radius : undefined,
      logo: typeof value.logo === "string" ? value.logo : undefined,
      cover: typeof value.cover === "string" ? value.cover : undefined,
    };
  } catch { return {}; }
}

function fieldError(errors: Record<string, string>, id: string): string | undefined { return errors[id]; }
function fieldValue(values: Record<string, string>, id: string): string { return values[id] ?? ""; }
function isChecked(values: Record<string, string>, id: string, option: string): boolean {
  const raw = values[id] ?? "";
  return raw.split(",").map((s) => s.trim()).includes(option);
}

function validLocale(value: string | undefined): string | undefined {
  return value && /^[a-z]{2,12}(?:-[A-Z]{2})?$/.test(value) ? value : undefined;
}

function translationFor(schema: FormSchemaV2, locale: string, key: string, fallback: string): string {
  const table = schema.settings.translations?.[locale];
  const value = table?.[key];
  return typeof value === "string" && value.trim() ? value : fallback;
}
/**
 * Theme values are also validated when saved, but they are re-validated here so a row
 * written by an older build (or edited directly in D1) cannot inject CSS into the
 * inline `style` attribute. Anything unrecognised is dropped rather than escaped.
 */
function safeColor(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const raw = value.trim();
  if (/^#[0-9a-f]{3,8}$/i.test(raw)) return raw;
  if (/^(rgb|hsl)a?\(\s*[0-9a-z.,%\s/]+\)$/i.test(raw)) return raw;
  if (/^[a-z]{3,24}$/i.test(raw)) return raw;
  return undefined;
}

function safeFont(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const raw = value.trim();
  if (!/^[a-z0-9 ,'"-]{1,60}$/i.test(raw)) return undefined;
  // Reject unbalanced quotes, which would otherwise swallow the declarations that follow.
  const quotes = (raw.match(/["']/g) ?? []).length;
  return quotes % 2 === 0 ? raw : undefined;
}

/** Only http(s) URLs, and only ones with no CSS-breaking characters. */
function safeCssUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const raw = value.trim();
  if (/["'()\;\s]/.test(raw)) return undefined;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? raw : undefined;
  } catch {
    return undefined;
  }
}

function themeStyle(theme: Theme): string {
  const parts: string[] = [];
  const font = safeFont(theme.font);
  const background = safeColor(theme.background);
  const text = safeColor(theme.text);
  const button = safeColor(theme.button);
  if (font) parts.push(`--form-font:${font}`);
  if (background) parts.push(`--form-bg:${background}`);
  if (text) parts.push(`--form-text:${text}`);
  if (button) parts.push(`--form-button:${button}`);
  if (theme.radius != null && Number.isFinite(theme.radius)) parts.push(`--form-radius:${Math.max(0, Math.min(32, theme.radius))}px`);
  return parts.join(";");
}
function starIcon(filled: boolean) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l3 5h6l-5 4 2 6-6-4-6 4 2-6-5-4h6z" /></svg>;
}

const BlockField: FC<{ block: Block; errors: Record<string, string>; values: Record<string, string>; context: LogicContext; translate?: (key: string, fallback: string) => string }> = ({ block, errors, values, context, translate = (_key, fallback) => fallback }) => {
  const err = fieldError(errors, block.id);
  const val = fieldValue(values, block.id);
  const hasError = !!err;
  const errClass = hasError ? " input-error" : "";
  const label = translate(`block.${block.id}.label`, pipeText(block.label, context));
  const help = block.help ? translate(`block.${block.id}.help`, pipeText(block.help, context)) : "";
  const labelWithReq = <label for={block.id}>{label}{block.required ? <span style="color:var(--danger);margin-left:4px">*</span> : null}</label>;
  const helpAndError = <>{help ? <div class="hint">{help}</div> : null}{err ? <div class="field-error">{err}</div> : null}</>;
  const wrap = (content: Child) => <div class="field" data-block-id={block.id}>{content}</div>;
  switch (block.type) {
    case "heading": return <div data-block-id={block.id}><h3 class="heading-block">{label}</h3></div>;
    case "paragraph": return <div data-block-id={block.id}><p class="paragraph-block">{label}</p></div>;
    case "divider": return <div data-block-id={block.id}><hr class="divider" /></div>;
    case "page": return <div data-block-id={block.id}></div>;
    case "short_text": return wrap(<>{labelWithReq}<input class={`input${errClass}`} id={block.id} name={block.id} type="text" value={val} placeholder={block.placeholder ?? ""} minLength={block.minLength != null ? String(block.minLength) : undefined} maxLength={block.maxLength != null ? String(block.maxLength) : undefined} aria-invalid={hasError ? "true" : undefined} />{helpAndError}</>);
    case "long_text": return wrap(<>{labelWithReq}<textarea class={`textarea${errClass}`} id={block.id} name={block.id} placeholder={block.placeholder ?? ""} minLength={block.minLength != null ? String(block.minLength) : undefined} maxLength={block.maxLength != null ? String(block.maxLength) : undefined} aria-invalid={hasError ? "true" : undefined}>{val}</textarea>{helpAndError}</>);
    case "email": return wrap(<>{labelWithReq}<input class={`input${errClass}`} id={block.id} name={block.id} type="email" value={val} placeholder={block.placeholder ?? ""} minLength={block.minLength != null ? String(block.minLength) : undefined} maxLength={block.maxLength != null ? String(block.maxLength) : undefined} aria-invalid={hasError ? "true" : undefined} />{helpAndError}</>);
    case "number": return wrap(<>{labelWithReq}<input class={`input${errClass}${block.calculation ? " calculated-output" : ""}`} id={block.id} name={block.id} type="number" value={val} placeholder={block.placeholder ?? ""} min={block.min != null ? String(block.min) : undefined} max={block.max != null ? String(block.max) : undefined} step={block.step != null ? String(block.step) : undefined} readOnly={block.calculation ? true : undefined} data-calculation-output={block.calculation || undefined} aria-invalid={hasError ? "true" : undefined} />{helpAndError}</>);
    case "phone": return wrap(<>{labelWithReq}<input class={`input${errClass}`} id={block.id} name={block.id} type="tel" value={val} placeholder={block.placeholder ?? ""} minLength={block.minLength != null ? String(block.minLength) : undefined} maxLength={block.maxLength != null ? String(block.maxLength) : undefined} aria-invalid={hasError ? "true" : undefined} />{helpAndError}</>);
    case "url": return wrap(<>{labelWithReq}<input class={`input${errClass}`} id={block.id} name={block.id} type="url" value={val} placeholder={block.placeholder ?? "https://"} minLength={block.minLength != null ? String(block.minLength) : undefined} maxLength={block.maxLength != null ? String(block.maxLength) : undefined} aria-invalid={hasError ? "true" : undefined} />{helpAndError}</>);
    case "date": return wrap(<>{labelWithReq}<input class={`input${errClass}`} id={block.id} name={block.id} type="date" value={val} aria-invalid={hasError ? "true" : undefined} />{helpAndError}</>);
    case "datetime": return wrap(<>{labelWithReq}<input class={`input${errClass}`} id={block.id} name={block.id} type="datetime-local" value={val} min={block.dateMin} max={block.dateMax} aria-invalid={hasError ? "true" : undefined} />{helpAndError}</>);
    case "select": return wrap(<>{labelWithReq}<select class={`select${errClass}`} id={block.id} name={block.id} aria-invalid={hasError ? "true" : undefined}><option value="">{translate(`block.${block.id}.placeholder`, "Select…")}</option>{(block.options ?? []).map((opt, index) => <option value={opt} selected={val === opt}>{translate(`block.${block.id}.option.${index}`, opt)}</option>)}</select>{helpAndError}</>);
    case "radio": return wrap(<>{labelWithReq}<div class="radio-group">{(block.options ?? []).map((opt, index) => <label class="checkbox-row"><input type="radio" name={block.id} value={opt} checked={val === opt} /><span>{translate(`block.${block.id}.option.${index}`, opt)}</span></label>)}</div>{helpAndError}</>);
    case "checkbox_choice": return wrap(<>{labelWithReq}<div class="check-group">{(block.options ?? []).map((opt, index) => <label class="checkbox-row"><input type="checkbox" name={block.id} value={opt} checked={isChecked(values, block.id, opt)} /><span>{translate(`block.${block.id}.option.${index}`, opt)}</span></label>)}</div>{helpAndError}</>);
    case "checkbox": return wrap(<><label class="checkbox-row"><input type="checkbox" name={block.id} checked={!!val && val !== ""} value="on" /><span>{label}{block.required ? <span style="color:var(--danger);margin-left:4px">*</span> : null}</span></label>{helpAndError}</>);
    case "rating": return wrap(<>{labelWithReq}<div class="rating-group">{[1, 2, 3, 4, 5].map((n) => { const s = String(n); const checked = val === s; return <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;border:1px solid var(--border);border-radius:6px;padding:6px 10px;background:var(--surface)"><input type="radio" name={block.id} value={s} checked={checked} /><span style={`display:inline-flex;color:${checked ? "var(--primary)" : "var(--subtle-foreground)"}`}>{starIcon(checked)}</span><span style="font-size:13px;font-weight:500">{s}</span></label>; })}</div>{helpAndError}</>);
    case "hidden": return <input type="hidden" id={block.id} name={block.id} value={val || block.defaultValue || ""} data-block-id={block.id} />;
    case "signature": return wrap(<><div class="signature-pad"><label for={`${block.id}-canvas`} style="padding:12px 13px 0">{label}{block.required ? <span style="color:var(--danger);margin-left:4px">*</span> : null}</label><canvas id={`${block.id}-canvas`} data-signature-canvas={block.id} data-signature-color={safeColor(block.signatureColor) ?? "#15161a"} width="560" height={Math.max(100, Math.min(320, Number(block.signatureHeight ?? 160)))} aria-label={label}></canvas><div class="signature-actions"><button type="button" data-signature-clear={block.id}>Clear signature</button></div><input type="hidden" name={block.id} value={val} data-signature-value={block.id} /></div>{helpAndError}</>);
    case "file": return wrap(<>{labelWithReq}<input class={`input${errClass}`} id={block.id} name={block.id} type="file" multiple={block.multiple ? true : undefined} accept={block.accept} aria-invalid={hasError ? "true" : undefined} />{helpAndError}</>);
    default: return null;
  }
};

/** Per-form config, emitted as a non-executable JSON data block the runtime reads. */
function runtimeConfig(schema: FormSchemaV2, endpoint: string, locale: string): string {
  return escapeScriptJson(JSON.stringify({ endpoint, rules: schema.logic, pages: schema.pages, variables: schema.variables, endings: schema.endings, conversational: schema.settings.conversational === true, locale }));
}

/**
 * Static form runtime, served from /assets/form-runtime.js rather than inlined, so the
 * CSP can keep script-src at 'self' with no per-request nonce. Everything form-specific
 * arrives through the #fr-config JSON block.
 */
export const FORM_RUNTIME_JS = String.raw`(function(){
var cfgEl=document.getElementById('fr-config');if(!cfgEl)return;
var cfg;try{cfg=JSON.parse(cfgEl.textContent||'{}')}catch(e){return}
var form=document.querySelector('form[data-smart-form]');if(!form)return;
var token=localStorage.getItem('fr_resume_'+location.pathname)||new URLSearchParams(location.search).get('resume')||'';var page=0;var convo=!!cfg.conversational;var convoIndex=0;
function expressionValue(expression,scope){var raw=String(expression||'').trim();if(!raw)return undefined;var t=raw.match(/(?:\d+(?:\.\d+)?|[A-Za-z_][A-Za-z0-9_.]*|[()+*/-]|"[^"]*"|'[^']*')/g);if(!t||t.join('').replace(/\s+/g,'')!==raw.replace(/\s+/g,''))return undefined;var i=0;function numeric(x){if(x===null||x===undefined||x==='')return 0;var n=typeof x==='number'?x:Number(x);return Number.isFinite(n)?n:undefined}function primary(){var x=t[i++];if(x===undefined)return undefined;if(x==='('){var v=add();if(t[i]!==')')return undefined;i++;return v}if((x[0]==='"'&&x[x.length-1]==='"')||(x[0]==="'"&&x[x.length-1]==="'"))return x.slice(1,-1);if(/^\d/.test(x))return Number(x);if(x==='true')return true;if(x==='false')return false;return scope[x]}function mult(){var l=primary();while(t[i]==='*'||t[i]==='/'){var op=t[i++],r=primary(),ln=numeric(l),rn=numeric(r);if(ln===undefined||rn===undefined||(op==='/'&&rn===0))return undefined;l=op==='*'?ln*rn:ln/rn}return l}function add(){var l=mult();while(t[i]==='+'||t[i]==='-'){var op=t[i++],r=mult(),ln=numeric(l),rn=numeric(r);if(ln!==undefined&&rn!==undefined)l=op==='+'?ln+rn:ln-rn;else if(op==='+')l=String(l==null?'':l)+String(r==null?'':r);else return undefined}return l}var result=add();return i===t.length?result:undefined}
function currentVariables(){var out={},a=values();(cfg.variables||[]).forEach(function(v){out[v.name]=v.defaultValue==null?'':v.defaultValue});for(var pass=0;pass<(cfg.variables||[]).length+1;pass++){var changed=false;(cfg.variables||[]).forEach(function(v){if(!v.expression)return;var x=expressionValue(v.expression,Object.assign({},a,out));if(x!==undefined&&out[v.name]!==x){out[v.name]=x;changed=true}});if(!changed)break}return out}
function applyConversation(){if(!convo)return;var fields=Array.from(form.querySelectorAll('[data-block-id]')).filter(function(w){return w.querySelector('input,select,textarea')&&!w.hidden});var prev=form.querySelector('[data-prev]'),next=form.querySelector('[data-next]'),submit=form.querySelector('[data-submit]');fields.forEach(function(w,i){w.hidden=i!==convoIndex});if(prev)prev.hidden=convoIndex===0;if(next)next.hidden=convoIndex>=fields.length-1;if(submit)submit.hidden=convoIndex<fields.length-1}
function values(){var out={};new FormData(form).forEach(function(v,k){if(k.charAt(0)==='_')return;if(out[k]!==undefined)out[k]=Array.isArray(out[k])?out[k].concat([String(v)]):[String(out[k]),String(v)];else out[k]=String(v)});return out}
function val(c){if(c.source==='answer')return values()[c.key];if(c.source==='url')return new URLSearchParams(location.search).get(c.key)||'';if(c.source==='meta')return c.key==='path'?location.pathname:'';return currentVariables()[c.key]}
function arr(v){return Array.isArray(v)?v:[String(v==null?'':v)]}function match(c){var a=val(c),b=c.value,as=String(a==null?'':a).toLowerCase(),bs=String(b==null?'':b).toLowerCase();if(c.operator==='is_empty')return as==='';if(c.operator==='is_not_empty')return as!=='';if(c.operator==='equals')return as===bs;if(c.operator==='not_equals')return as!==bs;if(c.operator==='contains')return as.indexOf(bs)>=0;if(c.operator==='gt')return Number(a)>Number(b);if(c.operator==='lt')return Number(a)<Number(b);if(c.operator==='gte')return Number(a)>=Number(b);if(c.operator==='lte')return Number(a)<=Number(b);if(c.operator==='includes_any')return arr(a).some(function(x){return arr(b).indexOf(String(x))>=0});if(c.operator==='includes_all')return arr(b).every(function(x){return arr(a).indexOf(String(x))>=0});return false}
function apply(){var visible={};var required={};var vars=currentVariables();(cfg.rules||[]).forEach(function(r){var ok=r.match==='any'?r.conditions.some(match):r.conditions.every(match);if(!ok)return;(r.actions||[]).forEach(function(a){if(a.type==='show'||a.type==='show-section')visible[a.target]=true;if(a.type==='hide'||a.type==='hide-section')visible[a.target]=false;if(a.type==='require')required[a.target]=a.value!==false;if(a.type==='jump-to-page'){var pi=cfg.pages.findIndex(function(p){return p.id===a.target});if(pi>=0)page=pi}if(a.type==='set-variable'&&a.target){var x=expressionValue(a.value,vars);if(x!==undefined)vars[a.target]=x}})});document.querySelectorAll('[data-block-id]').forEach(function(w){var id=w.getAttribute('data-block-id');if(visible[id]===false)w.hidden=true;else w.hidden=false;w.querySelectorAll('input,select,textarea').forEach(function(el){el.disabled=visible[id]===false;if(required[id]!==undefined)el.required=required[id]})});document.querySelectorAll('[data-calculation-output]').forEach(function(el){var expression=el.getAttribute('data-calculation-output')||'';var x=expressionValue(expression,Object.assign({},values(),vars));if(x!==undefined)el.value=String(x)});var sections=document.querySelectorAll('[data-page-id]');sections.forEach(function(s,i){s.hidden=i!==page});var prev=form.querySelector('[data-prev]'),next=form.querySelector('[data-next]'),submit=form.querySelector('[data-submit]');if(prev)prev.hidden=page===0;if(next)next.hidden=page>=sections.length-1;if(submit)submit.hidden=sections.length>1&&page<sections.length-1;var fill=document.querySelector('[data-progress-fill]');if(fill)fill.style.width=((page+1)/Math.max(1,sections.length)*100)+'%';var progress=document.querySelector('[data-progress-label]');if(progress)progress.textContent='Page '+(page+1)+' of '+Math.max(1,sections.length);if(convo)applyConversation();}
function save(){var d=values();if(Object.keys(d).length===0)return;fetch(cfg.endpoint+'/save',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({data:d,token:token})}).then(function(r){return r.ok?r.json():null}).then(function(x){if(x&&x.token){token=x.token;localStorage.setItem('fr_resume_'+location.pathname,token);var note=document.querySelector('[data-resume-note]');if(note)note.textContent='Saved. Continue later: '+location.origin+location.pathname+'?resume='+encodeURIComponent(token)}}).catch(function(){})}
function setupSignatures(){document.querySelectorAll('[data-signature-canvas]').forEach(function(canvas){var id=canvas.getAttribute('data-signature-canvas');var input=document.querySelector('[data-signature-value="'+id+'"]');if(!id||!input)return;var ctx=canvas.getContext('2d');if(!ctx)return;var drawing=false;ctx.strokeStyle=canvas.getAttribute('data-signature-color')||'#15161a';ctx.lineWidth=2.2;ctx.lineCap='round';function point(e){var r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*(canvas.width/r.width),y:(e.clientY-r.top)*(canvas.height/r.height)}}function start(e){drawing=true;var p=point(e);ctx.beginPath();ctx.moveTo(p.x,p.y);canvas.setPointerCapture&&canvas.setPointerCapture(e.pointerId)}function move(e){if(!drawing)return;var p=point(e);ctx.lineTo(p.x,p.y);ctx.stroke();input.value=canvas.toDataURL('image/png')}function end(){drawing=false}canvas.addEventListener('pointerdown',start);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);var clear=document.querySelector('[data-signature-clear="'+id+'"]');if(clear)clear.addEventListener('click',function(){ctx.clearRect(0,0,canvas.width,canvas.height);input.value='';apply()})})}
 var timer=0;form.addEventListener('input',function(){apply();clearTimeout(timer);timer=setTimeout(save,700)});form.addEventListener('change',function(){apply();clearTimeout(timer);timer=setTimeout(save,700)});var prev=form.querySelector('[data-prev]');if(prev)prev.addEventListener('click',function(){if(convo){convoIndex=Math.max(0,convoIndex-1);apply();return}page=Math.max(0,page-1);apply()});var next=form.querySelector('[data-next]');if(next)next.addEventListener('click',function(){if(convo){convoIndex=Math.min(form.querySelectorAll('[data-block-id] input,[data-block-id] select,[data-block-id] textarea').length-1,convoIndex+1);apply();return}page=Math.min(cfg.pages.length-1,page+1);apply()});form.addEventListener('submit',function(){window.parent!==window&&window.parent.postMessage({type:'formrelay:submitted'},'*');if(token){var h=form.querySelector('input[name="_resume"]')||document.createElement('input');h.type='hidden';h.name='_resume';h.value=token;form.appendChild(h);localStorage.removeItem('fr_resume_'+location.pathname)}});setupSignatures();if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(function(){});apply();window.parent!==window&&window.parent.postMessage({type:'formrelay:ready'},'*');})();`;

export const PublicFormPage: FC<Props> = ({ form, schema, origin, errors = {}, values = {}, trust, turnstileSiteKey, locale: requestedLocale }) => {
  const endpoint = `${origin}/f/${form.id}`;
  const turnstileScript = turnstileSiteKey
    ? <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
    : null;
  const turnstileWidget = turnstileSiteKey
    ? <div class="cf-turnstile" data-sitekey={turnstileSiteKey} data-action="form-submit" />
    : null;

  if (!schema) {
    return (
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <link rel="icon" href="/assets/brand-mark.png" type="image/png" />
          <link rel="apple-touch-icon" href="/assets/brand-mark.png" />
          <link rel="manifest" href="/manifest.webmanifest" />
        <title>{form.name} · FormRelay</title>
        <style dangerouslySetInnerHTML={{ __html: CSS + PUBLIC_CSS }} />
        {turnstileScript}
        </head>
        <body>
          <div class="public-wrap">
            <div class="public-card">
              <div class="public-head">
                <h1>This form accepts submissions at {endpoint}</h1>
                <p>Visual builder is not configured for this form — it still accepts submissions headlessly.</p>
              </div>
              <div class="public-body">
                <form method="post" action={endpoint} enctype="multipart/form-data">
                  <input type="text" name="_gotcha" style="display:none" tabindex={-1} autocomplete="off" />
                  <div class="field"><label for="name">Name</label><input class="input" id="name" name="name" type="text" placeholder="Your name" /></div>
                  <div class="field"><label for="email">Email</label><input class="input" id="email" name="email" type="email" placeholder="you@example.com" /></div>
                  <div class="field"><label for="message">Message</label><textarea class="textarea" id="message" name="message" placeholder="Your message"></textarea></div>
                  {turnstileWidget}
                  <button class="btn btn-primary" type="submit" style="width:100%;height:38px;margin-top:8px">Submit</button>
                </form>
              </div>
              <div class="public-foot">FormRelay · {form.name}</div>
            </div>
          </div>
        </body>
      </html>
    );
  }

  const v2 = isSchemaV2(schema) ? schema : null;
  const locale = validLocale(requestedLocale) ?? validLocale(v2?.settings.defaultLocale) ?? "en";
  const translate = (key: string, fallback: string) => v2 ? translationFor(v2, locale, key, fallback) : fallback;
  const pages = v2?.pages.length ? v2.pages : [{ id: "page_1", title: "Page 1" }];
  const pageBlocks = pages.map((page) => ({ page, blocks: schema.blocks.filter((block) => (block.page_id ?? "page_1") === page.id) }));
  const context: LogicContext = { answers: values, variables: v2 ? resolveVariables(v2.variables, values) : {}, url: {}, meta: {} };
  const theme = parseTheme(form.theme_json);
  const style = themeStyle(theme);
  const submitText = translate("form.submit", schema.settings.submitText?.trim() ? pipeText(schema.settings.submitText, context) : "Submit");
  const formTitle = translate("form.title", form.name);
  const locales = Object.keys(schema.settings.translations ?? {}).filter((candidate) => validLocale(candidate));

  return (
    <html lang={locale}>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/assets/brand-mark.png" type="image/png" />
        <link rel="apple-touch-icon" href="/assets/brand-mark.png" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <title>{formTitle} · FormRelay</title>
        <style dangerouslySetInnerHTML={{ __html: CSS + PUBLIC_CSS }} />
        {turnstileScript}
      </head>
      <body>
        <div class="public-wrap" style={style}>
          <div class="public-card">
            {safeCssUrl(theme.cover) ? <div class="public-cover" style={`background-image:url(${safeCssUrl(theme.cover)})`} /> : null}
            <div class="public-head">
              {safeCssUrl(theme.logo) ? <img class="public-logo" src={safeCssUrl(theme.logo)} alt="" /> : null}
              <h1>{formTitle}</h1>
              {locales.length > 1 ? <nav class="locale-switch" aria-label="Language"><a href="?lang=en" aria-current={locale === "en" ? "true" : undefined}>EN</a>{locales.filter((candidate) => candidate !== "en").map((candidate) => <a href={`?lang=${encodeURIComponent(candidate)}`} aria-current={locale === candidate ? "true" : undefined}>{candidate}</a>)}</nav> : null}
              {v2 && v2.settings.progressStyle !== "none" && pages.length > 1 ? (
                <><p data-progress-label>Page 1 of {pages.length}</p><div class="progress-track"><div class="progress-fill" data-progress-fill style="width:100%" /></div></>
              ) : null}
              {schema.blocks.length === 0 ? <p>This form has no fields yet.</p> : null}
            </div>
            <div class="public-body">
              <form method="post" action={endpoint} enctype="multipart/form-data" data-smart-form={v2 ? "true" : undefined}>
                <input type="text" name="_gotcha" style="display:none" tabindex={-1} autocomplete="off" />
                {trust?.startToken ? <input type="hidden" name="_started" value={trust.startToken} /> : null}
                {trust && trust.powBits > 0 ? <input type="hidden" name="_pow_challenge" value={trust.powChallenge} /> : null}
                {trust && trust.powBits > 0 ? <input type="hidden" name="_pow_nonce" value="" data-pow-bits={String(trust.powBits)} /> : null}
                {pageBlocks.map(({ page, blocks }) => (
                  <section class="page-section" data-page-id={page.id}>
                    {pageBlocks.length > 1 ? <h2>{translate(`page.${page.id}.title`, page.title)}</h2> : null}
                    {page.description ? <p class="hint" style="margin-top:-8px">{translate(`page.${page.id}.description`, pipeText(page.description, context))}</p> : null}
                    {blocks.map((block) => <BlockField block={block} errors={errors} values={values} context={context} translate={translate} />)}
                  </section>
                ))}
                {turnstileWidget}
                <div class="page-actions">
                  {v2 && pages.length > 1 ? <button class="btn btn-secondary" type="button" data-prev hidden>Previous</button> : null}
                  {v2 && pages.length > 1 ? <button class="btn btn-secondary" type="button" data-next hidden>Next</button> : null}
                  <button class="btn btn-primary" type="submit" data-submit style="width:100%;height:38px">{submitText}</button>
                </div>
                {v2 ? <div class="resume-note" data-resume-note>Your progress is saved securely as you type.</div> : null}
              </form>
            </div>
            <div class="public-foot">FormRelay · Powered by {origin}</div>
          </div>
        </div>
        {v2 ? <script type="application/json" id="fr-config" dangerouslySetInnerHTML={{ __html: runtimeConfig(v2, endpoint, locale) }} /> : null}
        {v2 ? <script src="/assets/form-runtime.js" defer /> : null}
        {trust && trust.powBits > 0 ? <script src="/assets/pow.js" defer /> : null}
      </body>
    </html>
  );
};
