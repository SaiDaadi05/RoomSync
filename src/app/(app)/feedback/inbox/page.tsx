import { notFound } from "next/navigation";
import { requireUser } from "@/server/session";
import { isFeedbackAdmin, listFeedback } from "@/server/feedback";
import { setFeedbackStatusAction } from "@/app/actions/feedback";
import { Badge, PageHeader } from "@/components/ui";

export const metadata = { title: "Feedback inbox" };

const STATUSES = [["new", "New"], ["planned", "Planned"], ["done", "Done"], ["wont_do", "Won't do"]] as const;

/** Team-only list of feedback. Shown only to emails in FEEDBACK_ADMIN_EMAILS; everyone else gets a 404. English only. */
export default async function FeedbackInbox() {
  const user = await requireUser();
  if (!isFeedbackAdmin(user.email)) notFound();
  const rows = await listFeedback();
  const open = rows.filter((r) => r.status === "new").length;
  return (
    <>
      <PageHeader title="Feedback inbox" subtitle={`${rows.length} messages, ${open} not looked at yet`} />
      {rows.length === 0 && <p className="text-sm text-muted">Nothing yet.</p>}
      <ul className="space-y-3">
        {rows.map((f) => (
          <li key={f.id} className="card p-4 text-sm">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted">
              <Badge tone={f.kind === "bug" ? "red" : f.kind === "translation" ? "amber" : "slate"}>{f.kind}</Badge>
              <span>{f.createdAt.toISOString().slice(0, 10)}</span>
              <span>language: {f.locale}</span>
              {f.page && <span>from {f.page}</span>}
              <span>{f.from ? `reply to ${f.from}` : "no reply wanted"}</span>
            </div>
            <p className="whitespace-pre-line">{f.message}</p>
            <form action={setFeedbackStatusAction} className="mt-3 flex flex-wrap gap-1.5">
              <input type="hidden" name="id" value={f.id} />
              {STATUSES.map(([v, label]) => (
                <button key={v} name="status" value={v} aria-pressed={f.status === v}
                  className={`rounded-md border px-2.5 py-1 text-xs ${f.status === v ? "border-ink bg-ink text-white" : "border-slate-300 hover:bg-slate-100"}`}>{label}</button>
              ))}
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
