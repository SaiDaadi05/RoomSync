import Link from "next/link";
import { DateTime } from "luxon";
import { requireHousehold } from "@/server/session";
import { listClasses } from "@/server/classes";
import { activeMembers } from "@/server/access";
import { WEEKDAY_LABELS } from "@/lib/time";
import { everyoneFree, fmtMin, fmtSpan, roomToYourself } from "@/lib/room-times";
import { PageHeader, Section } from "@/components/ui";
import { ClassForm } from "@/components/planner-forms";
import { deleteClassAction } from "@/app/actions/planner";

export const metadata = { title: "Classes" };

export default async function ClassesPage() {
  const { user, household } = await requireHousehold();
  const [classes, members] = await Promise.all([listClasses(user.id, household.id), activeMembers(household.id)]);
  const ids = members.map((m) => m.id);
  const nameOf = (id: string) => (id === user.id ? "You" : (members.find((m) => m.id === id)?.name.split(" ")[0] ?? "Someone"));
  const missing = members.filter((m) => m.id !== user.id && !classes.some((c) => c.userId === m.id));
  const today = DateTime.now().setZone(household.timezone).weekday;
  const week = Array.from({ length: 7 }, (_, i) => ((today - 1 + i) % 7) + 1);
  // One row per class, with its days, rather than one row per day.
  const groups: { ids: string[]; userId: string; label: string; startMin: number; endMin: number; days: number[] }[] = [];
  for (const c of [...classes].sort((a, b) => (a.userId === user.id ? 0 : 1) - (b.userId === user.id ? 0 : 1) || a.startMin - b.startMin)) {
    const g = groups.find((x) => x.userId === c.userId && x.label === c.label && x.startMin === c.startMin && x.endMin === c.endMin);
    if (g) { g.ids.push(c.id); g.days.push(c.weekday); } else groups.push({ ids: [c.id], userId: c.userId, label: c.label, startMin: c.startMin, endMin: c.endMin, days: [c.weekday] });
  }
  groups.forEach((g) => g.days.sort());
  const room = household.kind === "DORM" ? "room" : "place";

  return (
    <>
      <Link href="/planner" className="mb-3 inline-block text-sm font-medium text-brand-700">← Planner</Link>
      <PageHeader title="Classes" subtitle={`Add your weekly classes so everyone knows when the ${room} is free. The planner won't suggest chores during them.`} />
      <div className="card mb-6 p-4"><ClassForm /></div>

      <Section title={`When you have the ${room} to yourself`}>
        <div className="card p-4 text-sm">
          {members.length === 1 ? (
            <p className="text-muted">Once your roommate joins and adds their classes, this shows when they're out.</p>
          ) : missing.length > 0 ? (
            <p className="text-muted">Waiting on {missing.map((m) => m.name.split(" ")[0]).join(" and ")} to add their classes. Until then we can't tell when they're out.</p>
          ) : (
            <ul className="space-y-1.5">
              {week.map((d) => {
                const spans = roomToYourself(classes, ids, user.id, d);
                return (
                  <li key={d} className="flex gap-3">
                    <span className="w-16 shrink-0 font-semibold">{d === today ? "Today" : WEEKDAY_LABELS[d - 1]}</span>
                    <span className={spans.length ? "" : "text-muted"}>{spans.length ? spans.map(fmtSpan).join(", ") : "Not on this day"}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Section>

      {members.length > 1 && classes.length > 0 && (
        <Section title="When everyone's free">
          <div className="card p-4 text-sm">
            <p className="mb-2 text-muted">Nobody has class then: a good time for a room clean-up or a quick check-in.</p>
            <ul className="space-y-1.5">
              {week.map((d) => {
                const spans = everyoneFree(classes, ids, d, 60);
                return (
                  <li key={d} className="flex gap-3">
                    <span className="w-16 shrink-0 font-semibold">{d === today ? "Today" : WEEKDAY_LABELS[d - 1]}</span>
                    <span className={spans.length ? "" : "text-muted"}>{spans.length ? spans.map(fmtSpan).join(", ") : "No shared free hour"}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </Section>
      )}

      <Section title="Everyone's classes">
        {classes.length === 0 ? (
          <p className="card p-4 text-sm text-muted">No classes yet.</p>
        ) : (
          <ul className="card divide-y divide-slate-100">
            {groups.map((g) => (
              <li key={g.ids[0]} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <span className="flex-1">
                  <span className="block font-medium">{g.label}</span>
                  <span className="text-xs text-muted">{nameOf(g.userId)} · {g.days.length === 7 ? "Every day" : g.days.map((d) => WEEKDAY_LABELS[d - 1]).join(", ")} · {fmtMin(g.startMin)} to {fmtMin(g.endMin)}</span>
                </span>
                {g.userId === user.id && (
                  <form action={deleteClassAction}>{g.ids.map((id) => <input key={id} type="hidden" name="id" value={id} />)}<button className="text-xs text-slate-500 hover:text-red-700">Remove</button></form>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>
      <p className="text-xs text-muted">Only the class name and time are shared, and only with people in {household.name}.</p>
    </>
  );
}
