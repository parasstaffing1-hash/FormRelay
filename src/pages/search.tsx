import { FC } from "hono/jsx";
import { AppShell, CommandItem } from "../ui/shell";
import { EmptyState, PageHead } from "../ui/components";
import { ContactRow, FormWithStats, SubmissionWithContext } from "../types";
import { fmtNumber, relTime, submissionRef } from "../util";
import { IconSearch } from "../ui/icons";

export const SearchPage: FC<{
  path: string;
  query: string;
  forms: FormWithStats[];
  contacts: ContactRow[];
  submissions: SubmissionWithContext[];
  toastMsg?: string;
  commands: CommandItem[];
  formCount: number;
  submissionCount: number;
}> = ({ path, query, forms, contacts, submissions, toastMsg, commands, formCount, submissionCount }) => {
  const total = forms.length + contacts.length + submissions.length;
  return (
    <AppShell path={path} crumbs={[{ label: "Search" }]} toastMsg={toastMsg} commands={commands} formCount={formCount} submissionCount={submissionCount}>
      <PageHead title="Search everything" sub={query ? `${fmtNumber(total)} result${total === 1 ? "" : "s"} for “${query}”` : "Find forms, responses, and contacts in this workspace."} />
      <form method="get" action="/admin/search" class="flex gap8 mb24" style="max-width:640px">
        <input class="input input-search" type="search" name="q" value={query} placeholder="Search forms, responses, contacts…" aria-label="Search everything" autofocus />
        <button class="btn btn-primary" type="submit"><IconSearch size={14} /> Search</button>
      </form>
      {!query ? <EmptyState icon={<IconSearch size={20} />} title="Start searching" desc="Search names, emails, companies, response values, and referrers." /> : total === 0 ? <EmptyState icon={<IconSearch size={20} />} title="No results" desc="Try a shorter phrase or search for an email address." /> : (
        <div style="display:grid;gap:20px;max-width:900px">
          {forms.length ? <section><h2 class="section-title">Forms</h2><div class="card">{forms.map((form) => <a class="list-item" href={`/admin/forms/${form.id}`}><div class="grow"><div class="cell-main">{form.name}</div><div class="cell-sub">{fmtNumber(form.submission_count)} submissions · {form.archived ? "Archived" : "Active"}</div></div><span class="mono muted small">{form.id}</span></a>)}</div></section> : null}
          {contacts.length ? <section><h2 class="section-title">Contacts</h2><div class="card">{contacts.map((contact) => <a class="list-item" href={`/admin/contacts/${contact.id}`}><div class="grow"><div class="cell-main">{contact.name || contact.email || contact.phone}</div><div class="cell-sub">{contact.email || contact.phone} · {contact.company || "No company"}</div></div><span class="badge badge-neutral">{contact.status}</span></a>)}</div></section> : null}
          {submissions.length ? <section><h2 class="section-title">Responses</h2><div class="card">{submissions.map((submission) => { let preview = ""; try { const value = JSON.parse(submission.data) as Record<string, unknown>; preview = Object.entries(value).filter(([key]) => !key.startsWith("_")).slice(0, 2).map(([key, item]) => `${key}: ${Array.isArray(item) ? item.join(", ") : String(item ?? "")}`).join(" · "); } catch {} return <a class="list-item" href={`/admin/submissions/${submission.id}`}><div class="grow"><div class="cell-main">{submission.form_name} · {submissionRef(submission.id)}</div><div class="cell-sub truncate">{preview || "No visible fields"}</div></div><span class="muted small">{relTime(submission.created_at)}</span></a>; })}</div></section> : null}
        </div>
      )}
    </AppShell>
  );
};
