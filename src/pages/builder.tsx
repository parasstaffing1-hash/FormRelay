import { FC } from "hono/jsx";
import { AppShell, CommandItem } from "../ui/shell";
import { PageHead } from "../ui/components";
import { FormRow } from "../types";
import { FormSchema, BlockType, BLOCK_DEFS, isSchemaV2 } from "../blocks";

type Props = {
  form: FormRow;
  schema: FormSchema;
  origin: string;
  toastMsg?: string;
  commands: CommandItem[];
  formCount: number;
  submissionCount: number;
  editId?: string;
};

const GROUP_ORDER: Array<"Basic" | "Choice" | "Content" | "Advanced"> = ["Basic", "Choice", "Content", "Advanced"];

export const BuilderPage: FC<Props> = ({ form, schema, origin: _origin, toastMsg, commands, formCount, submissionCount, editId }) => {
  const groups = GROUP_ORDER.map((g) => ({
    group: g,
    types: (Object.keys(BLOCK_DEFS) as BlockType[]).filter((k) => BLOCK_DEFS[k].group === g),
  }));

  const schemaJson = JSON.stringify(schema, null, 2);
  const smart = isSchemaV2(schema) ? schema : null;

  return (
    <AppShell
      wide
      path={`/admin/forms/${form.id}/build`}
      crumbs={[
        { label: "Forms", href: "/admin/forms" },
        { label: form.name, href: `/admin/forms/${form.id}` },
        { label: "Build" },
      ]}
      toastMsg={toastMsg}
      commands={commands}
      formCount={formCount}
      submissionCount={submissionCount}
    >
      <div class="builder-screen">
        <PageHead
          title={`Build · ${form.name}`}
          sub={
            <span class="flex gap8">
              <span class={`badge ${form.status === "published" ? "badge-success" : "badge-neutral"}`}><span class="dot"></span>{form.status === "published" ? "Published" : "Draft"}</span>
              <span class="muted small">ID {form.id}</span>
              <a class="small" style="color:var(--primary)" href={`/admin/forms/${form.id}`}>Back to details</a>
            </span>
          }
          actions={
            <div class="builder-actions flex gap8">
              <a class="btn btn-secondary btn-sm" href={`/f/${form.id}`} target="_blank" rel="noreferrer">Preview</a>
              <a class="btn btn-secondary btn-sm" href={`/admin/forms/${form.id}/insights`}>Insights</a>
              <a class="btn btn-secondary btn-sm" href={`/admin/forms/${form.id}/health`}>Health check</a>
              <a class="btn btn-secondary btn-sm" href={`/admin/forms/${form.id}/versions`}>History</a>
              {form.status === "published" ? (
                <form method="post" action={`/admin/forms/${form.id}/unpublish`} style="display:inline">
                  <button type="submit" class="btn btn-secondary btn-sm">Unpublish</button>
                </form>
              ) : (
                <form method="post" action={`/admin/forms/${form.id}/publish`} style="display:inline">
                  <button type="submit" class="btn btn-secondary btn-sm">Publish</button>
                </form>
              )}
              <button type="submit" form="builder-save-form" class="btn btn-primary btn-sm">Save</button>
            </div>
          }
        />

      <form id="builder-save-form" method="post" action={`/admin/forms/${form.id}/schema`}>
        <textarea name="schema_json" id="schema_json" style="display:none">{schemaJson}</textarea>
      </form>

      <div class="builder-layout">
        {/* palette */}
        <aside class="builder-rail">
          <div class="card builder-panel builder-palette">
            <div class="card-h builder-panel-h"><span>Add block</span><span class="builder-panel-kicker">Schema</span></div>
            <div class="card-b" style="padding:10px 12px">
              {groups.map((g) => (
                <div class="palette-group">
                  <div class="palette-label">{g.group}</div>
                  {g.types.map((t) => (
                    <div class="palette-item flex between gap8">
                      <span style="font-size:13px">{BLOCK_DEFS[t].label}</span>
                      <button type="button" class="btn btn-secondary btn-sm palette-add" data-add-type={t}>Add</button>
                    </div>
                  ))}
                </div>
              ))}
              <p class="hint small" style="margin-top:8px;color:var(--subtle-foreground)">Blocks are added to the draft. Click Save to persist.</p>
            </div>
          </div>

          <div class="card mt16 builder-panel builder-settings">
            <div class="card-h builder-panel-h"><span>Settings</span><span class="builder-panel-kicker">Form</span></div>
            <div class="card-b">
              <div class="field">
                <label for="st-submit">Submit button text</label>
                <input class="input" id="st-submit" data-settings-key="submitText" value={schema.settings.submitText} placeholder="Submit" />
              </div>
              <div class="field">
                <label for="st-success">Success message</label>
                <input class="input" id="st-success" data-settings-key="successMessage" value={schema.settings.successMessage} placeholder="Thank you!" />
              </div>
              <div class="field">
                <label for="st-redirect">Redirect URL</label>
                <input class="input" id="st-redirect" data-settings-key="redirectUrl" value={schema.settings.redirectUrl} placeholder="https://..." />
              </div>
              {smart ? <>
                <div class="field"><label for="st-progress">Progress style</label><select class="select" id="st-progress" data-settings-key="progressStyle"><option value="bar" selected={smart.settings.progressStyle === "bar"}>Bar</option><option value="steps" selected={smart.settings.progressStyle === "steps"}>Steps</option><option value="none" selected={smart.settings.progressStyle === "none"}>None</option></select></div>
                <label class="checkbox-row field"><input type="checkbox" data-settings-key="conversational" checked={!!smart.settings.conversational} /><span>One question at a time</span></label>
                <label class="checkbox-row field"><input type="checkbox" data-settings-key="quizEnabled" checked={!!smart.settings.quizEnabled} /><span>Enable quiz scoring</span></label>
                <div class="flex gap8"><div class="field" style="flex:1"><label for="st-pass">Pass threshold (%)</label><input class="input" id="st-pass" type="number" min="0" max="100" data-settings-key="quizPassThreshold" value={smart.settings.quizPassThreshold ?? 0} /></div><label class="checkbox-row field" style="align-self:flex-end"><input type="checkbox" data-settings-key="quizShowScore" checked={smart.settings.quizShowScore !== false} /><span>Show score</span></label></div>
                <div class="field"><label for="st-locale">Default locale</label><input class="input" id="st-locale" data-settings-key="defaultLocale" value={smart.settings.defaultLocale ?? "en"} placeholder="en or hi-IN" /><div class="hint">Respondents can override it with <code>?lang=...</code>.</div></div>
                <div class="field"><label for="st-translations">Translations JSON</label><textarea class="textarea" id="st-translations" rows={5} data-settings-key="translations" placeholder={'{"es":{"form.submit":"Enviar"}}'}>{JSON.stringify(smart.settings.translations ?? {}, null, 2)}</textarea><div class="hint">Keys: <code>form.title</code>, <code>form.submit</code>, <code>form.success</code>, <code>page.PAGE_ID.title</code>, <code>block.BLOCK_ID.label</code>, <code>block.BLOCK_ID.help</code>, and <code>block.BLOCK_ID.option.N</code>.</div></div>
              </> : null}
              <p class="hint small">Saved with the schema.</p>
            </div>
          </div>
          {smart ? <>
            <div class="card mt16 builder-panel"><div class="card-h builder-panel-h"><span>Pages</span><button type="button" class="btn btn-secondary btn-sm" data-page-add>Add page</button></div><div class="card-b" id="builder-pages">{smart.pages.map((p) => <div class="field flex gap6" data-page-row={p.id}><input class="input" data-page-id={p.id} value={p.title} /><button type="button" class="btn btn-danger btn-sm" data-page-delete={p.id}>Delete</button></div>)}</div></div>
            <div class="card mt16 builder-panel"><div class="card-h builder-panel-h"><span>Variables &amp; calculations</span><button type="button" class="btn btn-secondary btn-sm" data-var-add>Add variable</button></div><div class="card-b" id="builder-variables">{smart.variables.map((v) => <div class="field" data-var-row={v.id}><div class="flex gap6"><input class="input" data-var-name={v.id} value={v.name} placeholder="name" /><select class="select" data-var-type={v.id}><option value="text" selected={v.type === "text"}>Text</option><option value="number" selected={v.type === "number"}>Number</option><option value="bool" selected={v.type === "bool"}>Boolean</option><option value="date" selected={v.type === "date"}>Date</option><option value="currency" selected={v.type === "currency"}>Currency</option></select><button type="button" class="btn btn-danger btn-sm" data-var-delete={v.id}>Delete</button></div><input class="input mt8" data-var-default={v.id} value={v.defaultValue == null ? "" : String(v.defaultValue)} placeholder="Default value" /><input class="input mt8" data-var-expression={v.id} value={v.expression ?? ""} placeholder="Optional calculation, e.g. quantity * price" /></div>)}</div></div>
            <div class="card mt16 builder-panel"><div class="card-h builder-panel-h"><span>Conditional logic</span><button type="button" class="btn btn-secondary btn-sm" data-rule-add>Add rule</button></div><div class="card-b" id="builder-rules">{smart.logic.map((r) => { const condition = r.conditions[0]; const action = r.actions[0]; return <div class="card" style="padding:10px;margin-bottom:8px" data-rule-row={r.id}><div class="small muted" style="margin-bottom:6px">When</div><div class="flex gap6" style="flex-wrap:wrap"><select class="select" data-rule-match={r.id}><option value="all" selected={r.match === "all"}>all</option><option value="any" selected={r.match === "any"}>any</option></select><select class="select" data-rule-source={r.id}><option value="answer" selected={condition?.source === "answer"}>answer</option><option value="var" selected={condition?.source === "var"}>variable</option><option value="url" selected={condition?.source === "url"}>URL</option><option value="meta" selected={condition?.source === "meta"}>meta</option></select><input class="input" data-rule-key={r.id} value={condition?.key ?? ""} placeholder="field or variable id" /><select class="select" data-rule-op={r.id}><option value="equals" selected={condition?.operator === "equals"}>equals</option><option value="not_equals" selected={condition?.operator === "not_equals"}>not equals</option><option value="contains" selected={condition?.operator === "contains"}>contains</option><option value="gt" selected={condition?.operator === "gt"}>greater than</option><option value="lt" selected={condition?.operator === "lt"}>less than</option><option value="is_empty" selected={condition?.operator === "is_empty"}>is empty</option><option value="is_not_empty" selected={condition?.operator === "is_not_empty"}>is not empty</option></select><input class="input" data-rule-value={r.id} value={condition?.value == null ? "" : String(condition.value)} placeholder="value" /></div><div class="small muted" style="margin:10px 0 6px">Then</div><div class="flex gap6" style="flex-wrap:wrap"><select class="select" data-action-type={r.id}><option value="show" selected={action?.type === "show"}>show</option><option value="hide" selected={action?.type === "hide"}>hide</option><option value="require" selected={action?.type === "require"}>require</option><option value="jump-to-page" selected={action?.type === "jump-to-page"}>jump to page</option><option value="jump-to-ending" selected={action?.type === "jump-to-ending"}>jump to ending</option><option value="disqualify" selected={action?.type === "disqualify"}>disqualify</option><option value="redirect" selected={action?.type === "redirect"}>redirect</option><option value="set-variable" selected={action?.type === "set-variable"}>set variable</option></select><input class="input" data-action-target={r.id} value={action?.target ?? ""} placeholder="target id or URL" />{action?.type === "set-variable" ? <input class="input" data-action-value={r.id} value={action.value} placeholder="expression" /> : null}<button type="button" class="btn btn-danger btn-sm" data-rule-delete={r.id}>Delete</button></div></div>; })}</div></div>
          <div class="card mt16 builder-panel"><div class="card-h builder-panel-h"><span>Logic simulator</span><span class="builder-panel-kicker">Local test</span></div><div class="card-b"><p class="hint">Test visibility, required fields, redirects, and outcomes before publishing. This runs locally in your browser and never submits a response.</p><textarea class="textarea" id="logic-sim-answers" rows={5} placeholder={'{"field_id":"value"}'}></textarea><button type="button" class="btn btn-secondary btn-sm" data-logic-sim style="margin-top:8px">Run simulation</button><pre id="logic-sim-result" class="mono small" style="white-space:pre-wrap;margin:12px 0 0;padding:10px;border:1px solid var(--border);border-radius:8px;background:var(--surface-subtle)">Enter answers and run a test.</pre></div></div>
          <div class="card mt16 builder-panel"><div class="card-h builder-panel-h"><span>Endings &amp; outcomes</span><button type="button" class="btn btn-secondary btn-sm" data-ending-add>Add ending</button></div><div class="card-b" id="builder-endings">{smart ? smart.endings.map((ending) => <div class="field" data-ending-row={ending.id}><div class="flex gap6"><input class="input" data-ending-title={ending.id} value={ending.title} placeholder="Outcome title" /><button type="button" class="btn btn-danger btn-sm" data-ending-delete={ending.id}>Delete</button></div><input class="input mt8" data-ending-message={ending.id} value={ending.message} placeholder="Outcome message" /><input class="input mt8" data-ending-redirect={ending.id} value={ending.redirectUrl ?? ""} placeholder="Optional redirect URL" /><label class="checkbox-row field"><input type="checkbox" data-ending-disqualified={ending.id} checked={!!ending.disqualified} /><span>Mark as disqualified</span></label></div>) : null}</div></div>
          </> : null}
        </aside>

        {/* canvas */}
        <section class="builder-stage">
          <div class="card builder-canvas-card">
            <div class="card-h builder-canvas-head">
              <div><div class="builder-eyebrow">FORM CANVAS</div><span>Build your experience</span></div>
              <span class="badge badge-neutral">{schema.blocks.length} block{schema.blocks.length === 1 ? "" : "s"}</span>
            </div>
            <div id="builder-canvas" class="builder-canvas">
              {schema.blocks.length === 0 ? (
                <div class="builder-empty">
                  <div class="builder-empty-mark">✦</div>
                  <h3>Your form starts here</h3>
                  <p>Add a block from the left to turn this blank canvas into a polished, production-ready form.</p>
                  <div class="builder-empty-hint"><span class="dot"></span> Changes stay in draft until you save and publish.</div>
                </div>
              ) : (
                schema.blocks.map((b, idx) => (
                  <div class="card" id={`blk-${b.id}`} style="margin-bottom:8px;border:1px solid var(--border)" data-blk-id={b.id}>
                    <div class="flex between gap8" style="padding:10px 12px;align-items:center">
                      <div style="min-width:0;flex:1">
                        <div class="cell-main truncate" style="max-width:360px">{b.label || "(untitled)"}</div>
                        <div class="flex gap6" style="flex-wrap:wrap;margin-top:4px;align-items:center">
                          <span class="badge badge-neutral">{BLOCK_DEFS[b.type]?.label ?? b.type}</span>
                          <span class="mono muted small">{b.type}</span>
                          {b.required ? <span class="badge badge-warning">required</span> : null}
                          <span class="mono muted small">{b.id}</span>
                        </div>
                      </div>
                      <div class="flex gap6" style="flex-shrink:0;flex-wrap:wrap;justify-content:flex-end">
                        <button type="button" class="btn btn-secondary btn-sm" data-move="up" data-id={b.id} disabled={idx === 0}>↑</button>
                        <button type="button" class="btn btn-secondary btn-sm" data-move="down" data-id={b.id} disabled={idx === schema.blocks.length - 1}>↓</button>
                        <button type="button" class="btn btn-secondary btn-sm" data-dup={b.id}>Duplicate</button>
                        <button type="button" class="btn btn-danger btn-sm" data-del={b.id}>Delete</button>
                        {editId === b.id ? (
                          <a class="btn btn-primary btn-sm" href={`/admin/forms/${form.id}/build`}>Done</a>
                        ) : (
                          <a class="btn btn-secondary btn-sm" href={`/admin/forms/${form.id}/build?edit=${b.id}`}>Edit</a>
                        )}
                      </div>
                    </div>

                    {editId === b.id ? (
                      <div style="border-top:1px solid var(--border);padding:12px;background:var(--surface-subtle)">
                        <div class="field">
                          <label>Label</label>
                          <input class="input" data-blk={b.id} data-key="label" value={b.label} />
                        </div>
                        <div class="field">
                          <label>Placeholder</label>
                          <input class="input" data-blk={b.id} data-key="placeholder" value={b.placeholder ?? ""} placeholder="Optional" />
                        </div>
                        <div class="field">
                          <label>Help text</label>
                          <input class="input" data-blk={b.id} data-key="help" value={b.help ?? ""} placeholder="Optional" />
                        </div>
                        {b.type === "hidden" ? (
                          <div class="field">
                            <label>Default value</label>
                            <input class="input" data-blk={b.id} data-key="defaultValue" value={b.defaultValue ?? ""} placeholder="Optional fallback value" />
                          </div>
                        ) : null}
                        {(b.type === "short_text" || b.type === "long_text" || b.type === "email" || b.type === "phone" || b.type === "url") ? (
                          <div class="flex gap8"><div class="field"><label>Min length</label><input class="input" type="number" min="0" data-blk={b.id} data-key="minLength" value={b.minLength ?? ""} /></div><div class="field"><label>Max length</label><input class="input" type="number" min="1" data-blk={b.id} data-key="maxLength" value={b.maxLength ?? ""} /></div></div>
                        ) : null}
                        {b.type === "datetime" ? (
                          <div class="flex gap8"><div class="field"><label>Earliest</label><input class="input" type="datetime-local" data-blk={b.id} data-key="dateMin" value={b.dateMin ?? ""} /></div><div class="field"><label>Latest</label><input class="input" type="datetime-local" data-blk={b.id} data-key="dateMax" value={b.dateMax ?? ""} /></div></div>
                        ) : null}
                        {b.type === "signature" ? (
                          <div class="flex gap8"><div class="field"><label>Canvas height</label><input class="input" type="number" min="100" max="320" data-blk={b.id} data-key="signatureHeight" value={b.signatureHeight ?? 160} /></div><div class="field"><label>Pen color</label><input class="input" type="text" data-blk={b.id} data-key="signatureColor" value={b.signatureColor ?? "#15161a"} placeholder="#15161a" /></div></div>
                        ) : null}
                        {b.type === "number" ? (
                          <div class="field"><label>Calculation (optional)</label><input class="input" data-blk={b.id} data-key="calculation" value={b.calculation ?? ""} placeholder="quantity * price" /><div class="hint">Use field IDs or variable names with +, −, ×, and ÷. Calculated values are recomputed on the server.</div></div>
                        ) : null}
                        {smart && !["heading", "paragraph", "divider", "page", "file", "signature"].includes(b.type) ? (
                          <div class="flex gap8"><div class="field"><label>Quiz points</label><input class="input" type="number" min="0" step="1" data-blk={b.id} data-key="points" value={b.points ?? ""} placeholder="Optional" /></div><div class="field" style="flex:1"><label>Correct answer</label><input class="input" data-blk={b.id} data-key="correctAnswer" value={Array.isArray(b.correctAnswer) ? b.correctAnswer.join(", ") : b.correctAnswer ?? ""} placeholder="Enable quiz, then enter answer" /><div class="hint">For multiple choice, separate answers with commas. The answer key is never sent to respondents.</div></div></div>
                        ) : null}
                        <label class="checkbox-row field">
                          <input type="checkbox" data-blk={b.id} data-key="required" checked={!!b.required} />
                          <span>Required</span>
                        </label>
                        {smart ? <div class="field"><label>Page</label><select class="select" data-blk={b.id} data-key="page_id">{smart.pages.map((p) => <option value={p.id} selected={(b.page_id ?? smart.pages[0]?.id) === p.id}>{p.title}</option>)}</select></div> : null}
                        {(b.type === "select" || b.type === "radio" || b.type === "checkbox_choice") ? (
                          <div class="field">
                            <label>Options (one per line)</label>
                            <textarea class="textarea" data-blk={b.id} data-key="options" rows={4}>{(b.options ?? []).join("\n")}</textarea>
                          </div>
                        ) : null}
                        {b.type === "file" ? (
                          <label class="checkbox-row field">
                            <input type="checkbox" data-blk={b.id} data-key="multiple" checked={!!b.multiple} />
                            <span>Allow multiple files</span>
                          </label>
                        ) : null}
                        <div class="flex gap8">
                          <a class="btn btn-secondary btn-sm" href={`/admin/forms/${form.id}/build`}>Close</a>
                          <span class="muted small" style="align-self:center">Changes apply on Save.</span>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </div>

          <div class="card mt16 builder-endpoint">
            <div class="card-b">
              <p class="small t2">Endpoint for this form: <code class="mono">{_origin}/f/{form.id}</code></p>
              <p class="hint small">After saving, Publish to make the draft live at the public renderer.</p>
            </div>
          </div>
        </section>
      </div>

        <script src="/assets/builder.js" defer />
      </div>
    </AppShell>
  );
};

export const BUILDER_JS = String.raw`
(function(){
  var ta = document.getElementById('schema_json');
  if(!ta) return;
  var schema;
  try{ schema = JSON.parse(ta.value); }catch(e){ schema = {version:2, blocks:[], settings:{submitText:"Submit", successMessage:"", redirectUrl:"", progressStyle:"bar", conversational:false, quizEnabled:false, quizPassThreshold:0, quizShowScore:true, defaultLocale:"en", translations:{}}, pages:[{id:"page_1",title:"Page 1"}], variables:[], logic:[], endings:[]}; }
  if(!schema.blocks) schema.blocks = [];
  if(!schema.settings) schema.settings = {submitText:"Submit", successMessage:"", redirectUrl:"", progressStyle:"bar", conversational:false, quizEnabled:false, quizPassThreshold:0, quizShowScore:true, defaultLocale:"en", translations:{}};
  if(schema.version===2){ schema.settings.quizEnabled=!!schema.settings.quizEnabled; schema.settings.quizPassThreshold=Number(schema.settings.quizPassThreshold||0); schema.settings.quizShowScore=schema.settings.quizShowScore!==false; schema.settings.defaultLocale=schema.settings.defaultLocale||"en"; schema.settings.translations=schema.settings.translations||{}; }
  if(schema.version===2){ if(!schema.pages||!schema.pages.length) schema.pages=[{id:"page_1",title:"Page 1"}]; if(!schema.variables) schema.variables=[]; if(!schema.logic) schema.logic=[]; if(!schema.endings) schema.endings=[]; }

  function persist(){ ta.value = JSON.stringify(schema); }

  function genId(){
    var a="abcdefghijkmnopqrstuvwxyz23456789";
    var b=crypto.getRandomValues(new Uint8Array(10));
    var s="blk_";
    for(var i=0;i<b.length;i++) s+=a[b[i]%a.length];
    return s;
  }
  function defaultsFor(type){
    var labelMap = {short_text:"Short text", long_text:"Long text", email:"Email", number:"Number", phone:"Phone", url:"URL", date:"Date", datetime:"Date & time", select:"Dropdown", radio:"Single choice", checkbox_choice:"Multiple choice", checkbox:"Checkbox (consent)", rating:"Rating 1–5", hidden:"Hidden field", signature:"Signature", file:"File upload", heading:"Section heading", paragraph:"Add some helpful text for respondents.", divider:"Divider", page:"Next page"};
    var lbl = labelMap[type] || type;
    var blk = {id: genId(), type: type, label: lbl, required:false, page_id:(schema.pages&&schema.pages[0]?schema.pages[0].id:"page_1")};
    if(type==="select"||type==="radio"||type==="checkbox_choice") blk.options=["Option 1","Option 2"];
    if(type==="file") blk.multiple=false;
    return blk;
  }
  function esc(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

  function getEditId(){ try{ return new URLSearchParams(location.search).get("edit"); }catch(e){ return null; } }

  function render(){
    var canvas = document.getElementById('builder-canvas');
    if(!canvas) return;
    var editId = getEditId();
    if(schema.blocks.length===0){
      canvas.innerHTML = '<div class="empty" style="padding:28px 12px"><p class="t2 small">No blocks yet. Add one from the palette.</p></div>';
      persist();
      return;
    }
    var defLabels = {short_text:"Short text", long_text:"Long text", email:"Email", number:"Number", phone:"Phone", url:"URL", date:"Date", datetime:"Date & time", select:"Dropdown", radio:"Single choice", checkbox_choice:"Multiple choice", checkbox:"Checkbox (consent)", rating:"Rating 1–5", hidden:"Hidden field", signature:"Signature", file:"File upload", heading:"Heading", paragraph:"Paragraph", divider:"Divider", page:"Page break"};
    var html = "";
    for(var i=0;i<schema.blocks.length;i++){
      var b = schema.blocks[i];
      var typeLabel = defLabels[b.type] || b.type;
      var req = b.required ? '<span class="badge badge-warning">required</span>' : '';
      var isEdit = editId === b.id;
      html += '<div class="card" id="blk-'+esc(b.id)+'" style="margin-bottom:8px;border:1px solid var(--border)" data-blk-id="'+esc(b.id)+'">';
      html += '<div class="flex between gap8" style="padding:10px 12px;align-items:center">';
      html += '<div style="min-width:0;flex:1"><div class="cell-main truncate" style="max-width:360px">'+esc(b.label||"(untitled)")+'</div>';
      html += '<div class="flex gap6" style="flex-wrap:wrap;margin-top:4px;align-items:center"><span class="badge badge-neutral">'+esc(typeLabel)+'</span><span class="mono muted small">'+esc(b.type)+'</span>'+req+'<span class="mono muted small">'+esc(b.id)+'</span></div></div>';
      html += '<div class="flex gap6" style="flex-shrink:0;flex-wrap:wrap;justify-content:flex-end">';
      html += '<button type="button" class="btn btn-secondary btn-sm" data-move="up" data-id="'+esc(b.id)+'" '+(i===0?'disabled':'')+'>\u2191</button>';
      html += '<button type="button" class="btn btn-secondary btn-sm" data-move="down" data-id="'+esc(b.id)+'" '+(i===schema.blocks.length-1?'disabled':'')+'>\u2193</button>';
      html += '<button type="button" class="btn btn-secondary btn-sm" data-dup="'+esc(b.id)+'">Duplicate</button>';
      html += '<button type="button" class="btn btn-danger btn-sm" data-del="'+esc(b.id)+'">Delete</button>';
      if(isEdit){ html += '<a class="btn btn-primary btn-sm" href="'+esc(location.pathname)+'">Done</a>'; }
      else { html += '<a class="btn btn-secondary btn-sm" href="'+esc(location.pathname)+'?edit='+esc(b.id)+'">Edit</a>'; }
      html += '</div></div>';
      if(isEdit){
        html += '<div style="border-top:1px solid var(--border);padding:12px;background:var(--surface-subtle)">';
        html += '<div class="field"><label>Label</label><input class="input" data-blk="'+esc(b.id)+'" data-key="label" value="'+esc(b.label)+'"></div>';
        html += '<div class="field"><label>Placeholder</label><input class="input" data-blk="'+esc(b.id)+'" data-key="placeholder" value="'+esc(b.placeholder||'')+'" placeholder="Optional"></div>';
        html += '<div class="field"><label>Help text</label><input class="input" data-blk="'+esc(b.id)+'" data-key="help" value="'+esc(b.help||'')+'" placeholder="Optional"></div>';
        if(b.type==="hidden") html += '<div class="field"><label>Default value</label><input class="input" data-blk="'+esc(b.id)+'" data-key="defaultValue" value="'+esc(b.defaultValue||'')+'" placeholder="Optional fallback value"></div>';
        if(b.type==="short_text"||b.type==="long_text"||b.type==="email"||b.type==="phone"||b.type==="url") html += '<div class="flex gap8"><div class="field"><label>Min length</label><input class="input" type="number" min="0" data-blk="'+esc(b.id)+'" data-key="minLength" value="'+esc(b.minLength==null?'':b.minLength)+'"></div><div class="field"><label>Max length</label><input class="input" type="number" min="1" data-blk="'+esc(b.id)+'" data-key="maxLength" value="'+esc(b.maxLength==null?'':b.maxLength)+'"></div></div>';
        if(b.type==="datetime") html += '<div class="flex gap8"><div class="field"><label>Earliest</label><input class="input" type="datetime-local" data-blk="'+esc(b.id)+'" data-key="dateMin" value="'+esc(b.dateMin||'')+'"></div><div class="field"><label>Latest</label><input class="input" type="datetime-local" data-blk="'+esc(b.id)+'" data-key="dateMax" value="'+esc(b.dateMax||'')+'"></div></div>';
        if(b.type==="signature") html += '<div class="flex gap8"><div class="field"><label>Canvas height</label><input class="input" type="number" min="100" max="320" data-blk="'+esc(b.id)+'" data-key="signatureHeight" value="'+esc(b.signatureHeight||160)+'"></div><div class="field"><label>Pen color</label><input class="input" type="text" data-blk="'+esc(b.id)+'" data-key="signatureColor" value="'+esc(b.signatureColor||'#15161a')+'"></div></div>';
        if(b.type==="number") html += '<div class="field"><label>Calculation (optional)</label><input class="input" data-blk="'+esc(b.id)+'" data-key="calculation" value="'+esc(b.calculation||'')+'" placeholder="quantity * price"><div class="hint">Use field IDs or variable names. Calculated values are recomputed on the server.</div></div>';
        if(schema.version===2 && ["heading","paragraph","divider","page","file","signature"].indexOf(b.type)<0) html += '<div class="flex gap8"><div class="field"><label>Quiz points</label><input class="input" type="number" min="0" step="1" data-blk="'+esc(b.id)+'" data-key="points" value="'+esc(b.points==null?'':b.points)+'" placeholder="Optional"></div><div class="field" style="flex:1"><label>Correct answer</label><input class="input" data-blk="'+esc(b.id)+'" data-key="correctAnswer" value="'+esc(Array.isArray(b.correctAnswer)?b.correctAnswer.join(', '):(b.correctAnswer||''))+'" placeholder="Enable quiz, then enter answer"><div class="hint">For multiple choice, separate answers with commas.</div></div></div>';
        html += '<label class="checkbox-row field"><input type="checkbox" data-blk="'+esc(b.id)+'" data-key="required" '+(b.required?'checked':'')+'><span>Required</span></label>';
        if(schema.version===2){ html += '<div class="field"><label>Page</label><select class="select" data-blk="'+esc(b.id)+'" data-key="page_id">'; for(var pi=0;pi<schema.pages.length;pi++){ html += '<option value="'+esc(schema.pages[pi].id)+'" '+((b.page_id||schema.pages[0].id)===schema.pages[pi].id?'selected':'')+'>'+esc(schema.pages[pi].title)+'</option>'; } html += '</select></div>'; }
        if(b.type==="select"||b.type==="radio"||b.type==="checkbox_choice"){
          var opts = (b.options||[]).join("\n");
          html += '<div class="field"><label>Options (one per line)</label><textarea class="textarea" data-blk="'+esc(b.id)+'" data-key="options" rows="4">'+esc(opts)+'</textarea></div>';
        }
        if(b.type==="file"){
          html += '<label class="checkbox-row field"><input type="checkbox" data-blk="'+esc(b.id)+'" data-key="multiple" '+(b.multiple?'checked':'')+'><span>Allow multiple files</span></label>';
        }
        html += '<div class="flex gap8"><a class="btn btn-secondary btn-sm" href="'+esc(location.pathname)+'">Close</a><span class="muted small" style="align-self:center">Changes apply on Save.</span></div>';
        html += '</div>';
      }
      html += '</div>';
    }
    canvas.innerHTML = html;
  }

  function sel(value, options){ var h=''; for(var i=0;i<options.length;i++) h+='<option value="'+esc(options[i][0])+'" '+(value===options[i][0]?'selected':'')+'>'+esc(options[i][1])+'</option>'; return h; }
  function renderRule(r){
    var h='<div class="card" style="padding:10px;margin-bottom:8px" data-rule-row="'+esc(r.id)+'"><div class="small muted" style="margin-bottom:6px">When <select class="select" data-rule-match="'+esc(r.id)+'" style="margin-left:6px">'+sel(r.match||'all',[['all','all conditions'],['any','any condition']])+'</select></div>';
    (r.conditions||[]).forEach(function(c,i){var key=esc(r.id)+'|'+i;h+='<div class="flex gap6" style="flex-wrap:wrap;margin-bottom:6px"><select class="select" data-rule-condition-source="'+key+'">'+sel(c.source||'answer',[['answer','answer'],['var','variable'],['url','URL'],['meta','meta']])+'</select><input class="input" data-rule-condition-key="'+key+'" value="'+esc(c.key||'')+'" placeholder="field or variable id"><select class="select" data-rule-condition-op="'+key+'">'+sel(c.operator||'equals',[['equals','equals'],['not_equals','not equals'],['contains','contains'],['gt','greater than'],['lt','less than'],['gte','greater/equal'],['lte','less/equal'],['is_empty','is empty'],['is_not_empty','is not empty'],['includes_any','includes any'],['includes_all','includes all']])+'</select><input class="input" data-rule-condition-value="'+key+'" value="'+esc(c.value==null?'':c.value)+'" placeholder="value">'+(r.conditions.length>1?'<button type="button" class="btn btn-danger btn-sm" data-rule-condition-delete="'+key+'">Remove</button>':'')+'</div>';});
    h+='<button type="button" class="btn btn-secondary btn-sm" data-rule-condition-add="'+esc(r.id)+'">+ Condition</button><div class="small muted" style="margin:10px 0 6px">Then</div>';
    (r.actions||[]).forEach(function(a,i){var key=esc(r.id)+'|'+i;h+='<div class="flex gap6" style="flex-wrap:wrap;margin-bottom:6px"><select class="select" data-rule-action-type="'+key+'">'+sel(a.type||'show',[['show','show'],['hide','hide'],['require','require'],['jump-to-page','jump to page'],['jump-to-ending','jump to ending'],['disqualify','disqualify'],['redirect','redirect'],['set-variable','set variable']])+'</select><input class="input" data-rule-action-target="'+key+'" value="'+esc(a.target||'')+'" placeholder="target id or URL">'+(a.type==='set-variable'?'<input class="input" data-rule-action-value="'+key+'" value="'+esc(a.value||'')+'" placeholder="expression">':'')+(r.actions.length>1?'<button type="button" class="btn btn-danger btn-sm" data-rule-action-delete="'+key+'">Remove</button>':'')+'</div>';});
    return h+'<button type="button" class="btn btn-secondary btn-sm" data-rule-action-add="'+esc(r.id)+'">+ Action</button> <button type="button" class="btn btn-danger btn-sm" data-rule-delete="'+esc(r.id)+'">Delete rule</button></div>';
  }
  function renderMeta(){
    if(schema.version!==2) return;
    var pe=document.getElementById('builder-pages'); if(pe){ var ph=''; schema.pages.forEach(function(p){ ph+='<div class="field flex gap6" data-page-row="'+esc(p.id)+'"><input class="input" data-page-id="'+esc(p.id)+'" value="'+esc(p.title||'')+'"><button type="button" class="btn btn-danger btn-sm" data-page-delete="'+esc(p.id)+'">Delete</button></div>'; }); pe.innerHTML=ph; }
    var ve=document.getElementById('builder-variables'); if(ve){ var vh=''; schema.variables.forEach(function(v){ vh+='<div class="field" data-var-row="'+esc(v.id)+'"><div class="flex gap6"><input class="input" data-var-name="'+esc(v.id)+'" value="'+esc(v.name||'')+'" placeholder="name"><select class="select" data-var-type="'+esc(v.id)+'">'+sel(v.type||'text',[["text","Text"],["number","Number"],["bool","Boolean"],["date","Date"],["currency","Currency"]])+'</select><button type="button" class="btn btn-danger btn-sm" data-var-delete="'+esc(v.id)+'">Delete</button></div><input class="input mt8" data-var-default="'+esc(v.id)+'" value="'+esc(v.defaultValue==null?'':v.defaultValue)+'" placeholder="Default value"><input class="input mt8" data-var-expression="'+esc(v.id)+'" value="'+esc(v.expression||'')+'" placeholder="Optional calculation, e.g. quantity * price"></div>'; }); ve.innerHTML=vh; }
    var re=document.getElementById('builder-rules'); if(re){ var rh=''; schema.logic.forEach(function(r){ var c=r.conditions&&r.conditions[0]||{source:'answer',key:'',operator:'equals',value:''}; var a=r.actions&&r.actions[0]||{type:'show',target:''}; rh+='<div class="card" style="padding:10px;margin-bottom:8px" data-rule-row="'+esc(r.id)+'"><div class="small muted" style="margin-bottom:6px">When</div><div class="flex gap6" style="flex-wrap:wrap"><select class="select" data-rule-match="'+esc(r.id)+'">'+sel(r.match||'all',[["all","all"],["any","any"]])+'</select><select class="select" data-rule-source="'+esc(r.id)+'">'+sel(c.source||'answer',[["answer","answer"],["var","variable"],["url","URL"],["meta","meta"]])+'</select><input class="input" data-rule-key="'+esc(r.id)+'" value="'+esc(c.key||'')+'" placeholder="field or variable id"><select class="select" data-rule-op="'+esc(r.id)+'">'+sel(c.operator||'equals',[["equals","equals"],["not_equals","not equals"],["contains","contains"],["gt","greater than"],["lt","less than"],["is_empty","is empty"],["is_not_empty","is not empty"]])+'</select><input class="input" data-rule-value="'+esc(r.id)+'" value="'+esc(c.value==null?'':c.value)+'" placeholder="value"></div><div class="small muted" style="margin:10px 0 6px">Then</div><div class="flex gap6" style="flex-wrap:wrap"><select class="select" data-action-type="'+esc(r.id)+'">'+sel(a.type||'show',[["show","show"],["hide","hide"],["require","require"],["jump-to-page","jump to page"],["jump-to-ending","jump to ending"],["disqualify","disqualify"],["redirect","redirect"],["set-variable","set variable"]])+'</select><input class="input" data-action-target="'+esc(r.id)+'" value="'+esc(a.target||'')+'" placeholder="target id or URL"><input class="input" data-action-value="'+esc(r.id)+'" value="'+esc(a.value||'')+'" placeholder="expression (optional)"><button type="button" class="btn btn-danger btn-sm" data-rule-delete="'+esc(r.id)+'">Delete</button></div></div>'; }); re.innerHTML=rh; }
    var enhancedRules=document.getElementById('builder-rules'); if(enhancedRules){ var enhancedHtml=''; schema.logic.forEach(function(r){ enhancedHtml+=renderRule(r); }); enhancedRules.innerHTML=enhancedHtml; }
    var ee=document.getElementById('builder-endings'); if(ee){ var eh=''; schema.endings.forEach(function(en){ eh+='<div class="field" data-ending-row="'+esc(en.id)+'"><div class="flex gap6"><input class="input" data-ending-title="'+esc(en.id)+'" value="'+esc(en.title||'')+'" placeholder="Outcome title"><button type="button" class="btn btn-danger btn-sm" data-ending-delete="'+esc(en.id)+'">Delete</button></div><input class="input mt8" data-ending-message="'+esc(en.id)+'" value="'+esc(en.message||'')+'" placeholder="Outcome message"><input class="input mt8" data-ending-redirect="'+esc(en.id)+'" value="'+esc(en.redirectUrl||'')+'" placeholder="Optional redirect URL"><label class="checkbox-row field"><input type="checkbox" data-ending-disqualified="'+esc(en.id)+'" '+(en.disqualified?'checked':'')+'><span>Mark as disqualified</span></label></div>'; }); ee.innerHTML=eh; }
  }

  function runLogicSimulation(){
    var out=document.getElementById('logic-sim-result'), input=document.getElementById('logic-sim-answers');
    if(!out||!input) return;
    var answers={};
    try { answers=JSON.parse(input.value||'{}'); if(!answers||typeof answers!=='object'||Array.isArray(answers)) throw new Error('Answers must be a JSON object.'); }
    catch(e){ out.textContent='Enter valid JSON, for example: {"'+(schema.blocks[0]?schema.blocks[0].id:'field_id')+'":"value"}'; return; }
    var visible={}, required={}, variables={}; (schema.variables||[]).forEach(function(v){variables[v.name]=v.defaultValue==null?'':v.defaultValue;});
    function text(v){return Array.isArray(v)?v.join(', '):String(v==null?'':v).toLowerCase();}
    function list(v){return Array.isArray(v)?v.map(String):[String(v==null?'':v)];}
    function condition(c){var a=c.source==='answer'?answers[c.key]:c.source==='var'?variables[c.key]:'';var b=c.value,as=text(a),bs=text(b);if(c.operator==='is_empty')return as==='';if(c.operator==='is_not_empty')return as!=='';if(c.operator==='equals')return as===bs;if(c.operator==='not_equals')return as!==bs;if(c.operator==='contains')return as.indexOf(bs)>=0;if(['gt','lt','gte','lte'].indexOf(c.operator)>=0){var an=Number(a),bn=Number(b);return c.operator==='gt'?an>bn:c.operator==='lt'?an<bn:c.operator==='gte'?an>=bn:an<=bn;}if(c.operator==='includes_any')return list(a).some(function(x){return list(b).indexOf(x)>=0});if(c.operator==='includes_all')return list(b).every(function(x){return list(a).indexOf(x)>=0});return false;}
    var page=null, ending=null, redirect=null, disqualified=false;
    (schema.logic||[]).forEach(function(r){var ok=r.match==='any'?(r.conditions||[]).some(condition):(r.conditions||[]).every(condition);if(!ok)return;(r.actions||[]).forEach(function(a){if(a.type==='show'||a.type==='show-section')visible[a.target]=true;if(a.type==='hide'||a.type==='hide-section')visible[a.target]=false;if(a.type==='require')required[a.target]=a.value!==false;if(a.type==='jump-to-page')page=a.target;if(a.type==='jump-to-ending')ending=a.target;if(a.type==='disqualify'){ending=a.target;disqualified=true;}if(a.type==='redirect')redirect=a.target;});});
    var fields=(schema.blocks||[]).filter(function(b){return ['heading','paragraph','divider','page'].indexOf(b.type)<0;}).map(function(b){return {id:b.id,label:b.label,visible:visible[b.id]!==false,required:required[b.id]===true};});
    out.textContent=JSON.stringify({matchedRules:(schema.logic||[]).filter(function(r){return (r.match==='any'?(r.conditions||[]).some(condition):(r.conditions||[]).every(condition));}).map(function(r){return r.id;}),fields:fields,page:page,ending:ending,redirect:redirect,disqualified:disqualified},null,2);
  }

  document.addEventListener('click', function(e){
    var sim=e.target.closest('[data-logic-sim]'); if(sim){ runLogicSimulation(); return; }
    if(schema.version===2){
      var pa=e.target.closest('[data-page-add]'); if(pa){ schema.pages.push({id:'page_'+Date.now(),title:'Page '+(schema.pages.length+1)}); persist(); renderMeta(); render(); return; }
      var pd=e.target.closest('[data-page-delete]'); if(pd){ if(schema.pages.length<=1){ alert('A form needs at least one page.'); return; } if(!confirm('Delete this page? Blocks on it will move to the first page.')) return; var pid=pd.getAttribute('data-page-delete'); schema.pages=schema.pages.filter(function(p){return p.id!==pid}); schema.blocks.forEach(function(b){if(b.page_id===pid)b.page_id=schema.pages[0].id}); persist(); renderMeta(); render(); return; }
      var va=e.target.closest('[data-var-add]'); if(va){ schema.variables.push({id:'var_'+Date.now(),name:'variable'+(schema.variables.length+1),type:'text',defaultValue:''}); persist(); renderMeta(); return; }
      var vd=e.target.closest('[data-var-delete]'); if(vd){ if(!confirm('Delete this variable?')) return; var vid=vd.getAttribute('data-var-delete'); schema.variables=schema.variables.filter(function(v){return v.id!==vid}); persist(); renderMeta(); return; }
      var ra=e.target.closest('[data-rule-add]'); if(ra){ var first=schema.blocks[0]; schema.logic.push({id:'rule_'+Date.now(),match:'all',conditions:[{source:'answer',key:first?first.id:'',operator:'equals',value:''}],actions:[{type:'show',target:''}]}); persist(); renderMeta(); return; }
      var ca=e.target.closest('[data-rule-condition-add]'); if(ca){ var cr=schema.logic.find(function(r){return r.id===ca.getAttribute('data-rule-condition-add')}); if(cr){ cr.conditions.push({source:'answer',key:schema.blocks[0]?schema.blocks[0].id:'',operator:'equals',value:''}); persist(); renderMeta(); } return; }
      var cd=e.target.closest('[data-rule-condition-delete]'); if(cd){ var cp=(cd.getAttribute('data-rule-condition-delete')||'').split('|'), crr=schema.logic.find(function(r){return r.id===cp[0]}); var ci=Number(cp[1]); if(crr&&crr.conditions.length>1&&Number.isInteger(ci)){crr.conditions.splice(ci,1);persist();renderMeta()} return; }
      var aa=e.target.closest('[data-rule-action-add]'); if(aa){ var ar=schema.logic.find(function(r){return r.id===aa.getAttribute('data-rule-action-add')}); if(ar){ar.actions.push({type:'show',target:''});persist();renderMeta()} return; }
      var ad=e.target.closest('[data-rule-action-delete]'); if(ad){ var ap=(ad.getAttribute('data-rule-action-delete')||'').split('|'), arrRule=schema.logic.find(function(r){return r.id===ap[0]}); var ai=Number(ap[1]); if(arrRule&&arrRule.actions.length>1&&Number.isInteger(ai)){arrRule.actions.splice(ai,1);persist();renderMeta()} return; }
      var rd=e.target.closest('[data-rule-delete]'); if(rd){ if(!confirm('Delete this rule?')) return; var rid=rd.getAttribute('data-rule-delete'); schema.logic=schema.logic.filter(function(r){return r.id!==rid}); persist(); renderMeta(); return; }
      var ea=e.target.closest('[data-ending-add]'); if(ea){ schema.endings.push({id:'ending_'+Date.now(),title:'Thank you',message:'Your response has been received.',conditions:[]}); persist(); renderMeta(); return; }
      var ed=e.target.closest('[data-ending-delete]'); if(ed){ if(!confirm('Delete this ending?')) return; var eid=ed.getAttribute('data-ending-delete'); schema.endings=schema.endings.filter(function(en){return en.id!==eid}); persist(); renderMeta(); return; }
    }
    var add = e.target.closest('[data-add-type]');
    if(add){
      var t = add.getAttribute('data-add-type');
      if(!t) return;
      schema.blocks.push(defaultsFor(t));
      persist();
      render();
      return;
    }
    var dup = e.target.closest('[data-dup]');
    if(dup){
      var id = dup.getAttribute('data-dup');
      var idx = schema.blocks.findIndex(function(x){ return x.id===id; });
      if(idx!==-1){
        var orig = schema.blocks[idx];
        var copy = JSON.parse(JSON.stringify(orig));
        copy.id = genId();
        schema.blocks.splice(idx+1,0,copy);
        persist();
        render();
      }
      return;
    }
    var del = e.target.closest('[data-del]');
    if(del){
      var did = del.getAttribute('data-del');
      if(!confirm('Delete this block?')) return;
      schema.blocks = schema.blocks.filter(function(x){ return x.id!==did; });
      persist();
      render();
      return;
    }
    var mv = e.target.closest('[data-move]');
    if(mv){
      var mid = mv.getAttribute('data-id');
      var dir = mv.getAttribute('data-move');
      var mi = schema.blocks.findIndex(function(x){ return x.id===mid; });
      if(mi===-1) return;
      if(dir==="up" && mi>0){ var tmp=schema.blocks[mi-1]; schema.blocks[mi-1]=schema.blocks[mi]; schema.blocks[mi]=tmp; }
      if(dir==="down" && mi < schema.blocks.length-1){ var tmp2=schema.blocks[mi+1]; schema.blocks[mi+1]=schema.blocks[mi]; schema.blocks[mi]=tmp2; }
      persist();
      render();
      return;
    }
  });

  function findBlock(id){ for(var i=0;i<schema.blocks.length;i++) if(schema.blocks[i].id===id) return schema.blocks[i]; return null; }
  function updateRuleControl(t){
    var attrs=['data-rule-condition-source','data-rule-condition-key','data-rule-condition-op','data-rule-condition-value','data-rule-action-type','data-rule-action-target','data-rule-action-value','data-rule-match'];
    var name=null;for(var i=0;i<attrs.length;i++)if(t.getAttribute(attrs[i])!==null){name=attrs[i];break}if(!name)return false;
    var raw=t.getAttribute(name)||'';var p=raw.split('|');var rid=p[0];var rule=schema.logic.find(function(r){return r.id===rid});if(!rule)return true;
    if(name==='data-rule-match'){rule.match=t.value;persist();return true}
    var index=Number(p[1]);if(!Number.isInteger(index))return true;
    if(name.indexOf('condition')>=0){var c=rule.conditions[index];if(!c)return true;if(name==='data-rule-condition-source')c.source=t.value;if(name==='data-rule-condition-key')c.key=t.value;if(name==='data-rule-condition-op')c.operator=t.value;if(name==='data-rule-condition-value')c.value=t.value;persist();return true}
    var a=rule.actions[index];if(!a)return true;if(name==='data-rule-action-type'){a.type=t.value;persist();renderMeta();return true}if(name==='data-rule-action-target')a.target=t.value;if(name==='data-rule-action-value')a.value=t.value;persist();return true;
  }

  document.addEventListener('input', function(e){
    var t = e.target;
    if(!t || !t.getAttribute) return;
    if(updateRuleControl(t)) return;
    var blk = t.getAttribute('data-blk');
    var key = t.getAttribute('data-key');
    if(!blk || !key) {
      var sk = t.getAttribute('data-settings-key');
      if(sk){
        if(sk==="submitText") schema.settings.submitText = t.value;
        if(sk==="successMessage") schema.settings.successMessage = t.value;
        if(sk==="redirectUrl") schema.settings.redirectUrl = t.value;
        if(sk==="progressStyle") schema.settings.progressStyle = t.value;
        if(sk==="quizPassThreshold") schema.settings.quizPassThreshold = Math.max(0, Math.min(100, Number(t.value||0)));
        if(sk==="defaultLocale") schema.settings.defaultLocale = t.value.trim() || "en";
        if(sk==="translations"){ try { var parsedTranslations=JSON.parse(t.value||"{}"); schema.settings.translations=parsedTranslations&&typeof parsedTranslations==='object'?parsedTranslations:{}; } catch(e) {} }
        persist();
      }
      var pageId=t.getAttribute('data-page-id'); if(pageId){ var pg=schema.pages&&schema.pages.find(function(p){return p.id===pageId}); if(pg)pg.title=t.value; persist(); return; }
      var varId=t.getAttribute('data-var-name')||t.getAttribute('data-var-type')||t.getAttribute('data-var-default')||t.getAttribute('data-var-expression'); if(varId&&schema.version===2){ var vid=varId; var vv=schema.variables.find(function(v){return v.id===vid}); if(vv){ if(t.getAttribute('data-var-name'))vv.name=t.value; if(t.getAttribute('data-var-type'))vv.type=t.value; if(t.getAttribute('data-var-default'))vv.defaultValue=t.value; if(t.getAttribute('data-var-expression'))vv.expression=t.value; persist(); } return; }
      var endingId=t.getAttribute('data-ending-title')||t.getAttribute('data-ending-message')||t.getAttribute('data-ending-redirect'); if(endingId&&schema.version===2){ var en=schema.endings.find(function(x){return x.id===endingId}); if(en){ if(t.getAttribute('data-ending-title'))en.title=t.value; if(t.getAttribute('data-ending-message'))en.message=t.value; if(t.getAttribute('data-ending-redirect'))en.redirectUrl=t.value; persist(); } return; }
      var ruleId=t.getAttribute('data-rule-match')||t.getAttribute('data-rule-source')||t.getAttribute('data-rule-key')||t.getAttribute('data-rule-op')||t.getAttribute('data-rule-value')||t.getAttribute('data-action-type')||t.getAttribute('data-action-target')||t.getAttribute('data-action-value'); if(ruleId&&schema.version===2){ var rr=schema.logic.find(function(r){return r.id===ruleId}); if(rr){ var cc=rr.conditions[0]||(rr.conditions[0]={source:'answer',key:'',operator:'equals',value:''}); var aa=rr.actions[0]||(rr.actions[0]={type:'show',target:''}); if(t.getAttribute('data-rule-match'))rr.match=t.value; if(t.getAttribute('data-rule-source'))cc.source=t.value; if(t.getAttribute('data-rule-key'))cc.key=t.value; if(t.getAttribute('data-rule-op'))cc.operator=t.value; if(t.getAttribute('data-rule-value'))cc.value=t.value; if(t.getAttribute('data-action-type'))aa.type=t.value; if(t.getAttribute('data-action-target'))aa.target=t.value; if(t.getAttribute('data-action-value'))aa.value=t.value; persist(); } return; }
      return;
    }
    var b = findBlock(blk);
    if(!b) return;
    if(key==="label") b.label = t.value;
    else if(key==="placeholder") b.placeholder = t.value;
    else if(key==="help") b.help = t.value;
    else if(key==="page_id") b.page_id = t.value;
    else if(key==="defaultValue") b.defaultValue = t.value;
    else if(key==="dateMin") b.dateMin = t.value;
    else if(key==="dateMax") b.dateMax = t.value;
    else if(key==="signatureColor") b.signatureColor = t.value;
    else if(key==="minLength") b.minLength = t.value === "" ? null : Math.max(0, Number(t.value));
    else if(key==="maxLength") b.maxLength = t.value === "" ? null : Math.max(1, Number(t.value));
    else if(key==="signatureHeight") b.signatureHeight = t.value === "" ? 160 : Math.max(100, Math.min(320, Number(t.value)));
    else if(key==="calculation") b.calculation = t.value;
    else if(key==="points") b.points = t.value === "" ? null : Math.max(0, Math.floor(Number(t.value)));
    else if(key==="correctAnswer") b.correctAnswer = t.value.indexOf(",")>=0 ? t.value.split(",").map(function(s){return s.trim()}).filter(Boolean) : t.value;
    else if(key==="options") {
      var lines = t.value.split("\n").map(function(s){ return s.trim(); }).filter(function(s){ return s.length>0; });
      b.options = lines;
    }
    persist();
    // update title in canvas without full render for label changes
    var card = document.getElementById('blk-'+blk);
    if(card && key==="label"){
      var title = card.querySelector('.cell-main');
      if(title) title.textContent = t.value || "(untitled)";
    }
  });
  document.addEventListener('change', function(e){
    var t = e.target;
    if(!t || !t.getAttribute) return;
    if(updateRuleControl(t)) return;
    var sk=t.getAttribute('data-settings-key'); if(sk==='conversational'||sk==='quizEnabled'||sk==='quizShowScore'){ schema.settings[sk]=!!t.checked; persist(); return; }
    var endingDisqualified=t.getAttribute('data-ending-disqualified'); if(endingDisqualified){ var end=schema.endings.find(function(x){return x.id===endingDisqualified}); if(end){ end.disqualified=!!t.checked; persist(); } return; }
    var blk = t.getAttribute('data-blk');
    var key = t.getAttribute('data-key');
    if(!blk || !key) return;
    var b = findBlock(blk);
    if(!b) return;
    if(key==="required") b.required = !!t.checked;
    if(key==="multiple") b.multiple = !!t.checked;
    persist();
    render();
  });

  // keep textarea in sync on load
  persist();
  renderMeta();
})();
`;
