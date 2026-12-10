import Link from "next/link";
import type { TaskDefinition, TaskOccurrence } from "@prisma/client";
import { Badge } from "./ui";
import { completeAction, reopenAction, claimAction } from "@/app/actions/tasks";
import { formatDue } from "@/lib/time";
import { NudgeButton } from "./nudge-button";
import { getLocale, getT } from "@/server/i18n";
import type { T } from "@/lib/i18n/translate";

type Member = { id: string; name: string };
export type OccWithDef = TaskOccurrence & { definition: TaskDefinition };

export const CATEGORY_EMOJI: Record<string, string> = {
  cleaning: "🧽", kitchen: "🍳", trash: "🗑️", laundry: "🧺", bathroom: "🛁", groceries: "🛒", errands: "🏃", bills: "🧾", other: "📌",
};

const CATEGORY_STYLE: Record<string, { tone: string; d: string }> = {
  cleaning: { tone: "bg-sky-100 text-sky-700", d: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2" },
  kitchen: { tone: "bg-amber-100 text-amber-700", d: "M4 10h16v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM2 10h2M20 10h2M9 6.5c0-1.2 1-1.3 1-2.5M14 6.5c0-1.2 1-1.3 1-2.5" },
  trash: { tone: "bg-emerald-100 text-emerald-700", d: "M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13M10 11v6M14 11v6" },
  laundry: { tone: "bg-violet-100 text-violet-700", d: "M8 4 3 7l2 4 3-1v10h8V10l3 1 2-4-5-3a4 4 0 0 1-8 0z" },
  bathroom: { tone: "bg-cyan-100 text-cyan-700", d: "M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" },
  groceries: { tone: "bg-peach-100 text-peach-700", d: "M5 7h14l-1.5 9h-11zM9 7V5a3 3 0 0 1 6 0v2" },
  errands: { tone: "bg-rose-100 text-rose-700", d: "M5 12h14M13 6l6 6-6 6" },
  bills: { tone: "bg-brand-100 text-ink", d: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" },
  other: { tone: "bg-slate-100 text-slate-600", d: "M12 8v8M8 12h8" },
};

/** A small colored tile per chore category, so lists are scannable at a glance. */
export function CategoryIcon({ category, className = "h-10 w-10" }: { category: string; className?: string }) {
  const c = CATEGORY_STYLE[category] ?? CATEGORY_STYLE.other!;
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full ${c.tone} ${className}`} aria-hidden>
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d={c.d} /></svg>
    </span>
  );
}

function TaskRow({ occ, members, tz, currentUserId, alsoMissed = 0, t, locale }: { occ: OccWithDef; members: Member[]; tz: string; currentUserId: string; alsoMissed?: number; t: T; locale: string }) {
  const assignee = members.find((m) => m.id === occ.assigneeId);
  const overdue = occ.status === "PENDING" && occ.dueAt < new Date();
  const done = occ.status === "DONE";
  const mine = occ.assigneeId === currentUserId;
  return (
    <li className="flex items-center gap-3.5 py-3.5">
      <CategoryIcon category={occ.definition.category} className="h-11 w-11" />
      <Link href={`/tasks/${occ.definitionId}`} className="min-w-0 flex-1">
        <p className={`truncate text-[16px] font-semibold ${occ.status !== "PENDING" ? "text-slate-500 line-through" : ""}`}>
          {occ.definition.title}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-muted">
          <span className={overdue ? "text-peach-700" : ""}>{overdue ? t("task.wasDue", { when: formatDue(occ.dueAt, tz, { t, locale }) }) : formatDue(occ.dueAt, tz, { t, locale })}</span>
          <span aria-hidden>·</span>
          <span>{t("common.minutes", { n: occ.definition.estimatedMinutes })}</span>
          {occ.definition.recurrence !== "NONE" && <span aria-label={t("task.repeats")}>↻</span>}
          {assignee && !mine && <span>· {assignee.name.split(" ")[0]}</span>}
          {occ.status === "SKIPPED" && <Badge>{t("task.skipped")}</Badge>}
          {alsoMissed > 0 && <Badge tone="red">{t("task.earlierMissed", { n: alsoMissed })}</Badge>}
          {occ.definition.kind === "ERRAND" && <Badge tone="violet">{t("task.errand")}</Badge>}
        </p>
      </Link>
      {overdue && assignee && assignee.id !== currentUserId && <NudgeButton occurrenceId={occ.id} name={assignee.name.split(" ")[0]} />}
      {occ.status !== "PENDING" ? (
        <form action={reopenAction}>
          <input type="hidden" name="occurrenceId" value={occ.id} />
          <button aria-label={t("task.undoLabel", { title: occ.definition.title })} className="btn min-h-9 rounded-lg px-3 text-sm text-muted underline underline-offset-4 hover:text-ink">
            {done ? `✓ ${t("task.done")}` : t("task.skipped")} · {t("task.undo")}
          </button>
        </form>
      ) : !assignee ? (
        <form action={claimAction}>
          <input type="hidden" name="occurrenceId" value={occ.id} />
          <button className="btn-peach min-h-9 whitespace-nowrap px-3.5 text-sm">{t("task.claim")}</button>
        </form>
      ) : (
        <form action={completeAction}>
          <input type="hidden" name="occurrenceId" value={occ.id} />
          <button aria-label={t("task.doneLabel", { title: occ.definition.title })} className="btn-secondary min-h-9 whitespace-nowrap px-3.5 text-sm">{t("task.done")}</button>
        </form>
      )}
      {done && occ.completedById && occ.completedById !== occ.assigneeId && (
        <span className="sr-only">{t("task.completedBy", { name: members.find((m) => m.id === occ.completedById)?.name ?? "" })}</span>
      )}
    </li>
  );
}

/**
 * `collapseRepeats` shows one row per recurring chore (the most recent missed one)
 * instead of a wall of identical overdue rows, with a count of the earlier ones.
 */
export async function TaskList({ items, members, tz, currentUserId, collapseRepeats = false }: { items: OccWithDef[]; members: Member[]; tz: string; currentUserId: string; collapseRepeats?: boolean }) {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const rows: { occ: OccWithDef; alsoMissed: number }[] = [];
  if (collapseRepeats) {
    const byKey = new Map<string, { occ: OccWithDef; alsoMissed: number }>();
    for (const o of items) {
      const key = `${o.definitionId}:${o.assigneeId ?? ""}`;
      const seen = byKey.get(key);
      if (!seen) { const r = { occ: o, alsoMissed: 0 }; byKey.set(key, r); rows.push(r); }
      else { seen.alsoMissed++; if (o.dueAt > seen.occ.dueAt) seen.occ = o; }
    }
  } else rows.push(...items.map((occ) => ({ occ, alsoMissed: 0 })));
  return (
    <ul className="divide-y divide-slate-200 border-b border-slate-200">
      {rows.map(({ occ, alsoMissed }) => <TaskRow key={occ.id} occ={occ} members={members} tz={tz} currentUserId={currentUserId} alsoMissed={alsoMissed} t={t} locale={locale} />)}
    </ul>
  );
}
