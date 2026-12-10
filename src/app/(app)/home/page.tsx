import Link from "next/link";
import { DateTime } from "luxon";
import { requireHousehold } from "@/server/session";
import { listOccurrences } from "@/server/tasks";
import { activeMembers } from "@/server/access";
import { computeBalances } from "@/server/expenses";
import { listShopping } from "@/server/shopping";
import { listSwapRequests } from "@/server/planner";
import { formatCents } from "@/lib/money";
import { isAwayOn } from "@/lib/away";
import { CategoryIcon, TaskList } from "@/components/task-row";
import { QuickAddTask } from "@/components/quick-add";
import { AiQuickAdd } from "@/components/ai-quick-add";
import { assistantConfigured } from "@/server/assistant/run";
import { listPendingActions } from "@/server/assistant/actions";
import { InstallPrompt } from "@/components/pwa";
import { TourPrompt } from "@/components/tour/tour";
import { Avatar, EmptyState, LinkButton, Section } from "@/components/ui";
import { getLocale, getT } from "@/server/i18n";

export async function generateMetadata() {
  return { title: (await getT())("nav.home") };
}

export default async function HomePage() {
  const { user, household } = await requireHousehold();
  const tz = household.timezone;
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const cur = household.currency;
  const now = DateTime.now().setZone(tz).setLocale(locale);
  const aiOn = assistantConfigured();
  const aiDrafts = aiOn ? await listPendingActions(user.id, household.id) : [];
  const [pending, members, { balances, suggestions }, { open }, recentDone, swaps] = await Promise.all([
    listOccurrences(user.id, household.id, { status: "PENDING", to: now.plus({ days: 7 }).endOf("day").toJSDate() }),
    activeMembers(household.id),
    computeBalances(user.id, household.id),
    listShopping(user.id, household.id),
    listOccurrences(user.id, household.id, { status: "DONE", from: now.minus({ days: 14 }).toJSDate(), take: 30 }),
    listSwapRequests(user.id, household.id),
  ]);
  const nowJs = now.toJSDate();
  const endToday = now.endOf("day").toJSDate();
  const in3 = now.plus({ days: 3 }).endOf("day").toJSDate();
  const firstName = (name: string) => name.split(" ")[0];
  const nameOf = (id: string) => firstName(members.find((m) => m.id === id)?.name ?? balances.find((b) => b.userId === id)?.name ?? t("common.someone"));

  // What's on my plate: late + due today, mine first. Unclaimed chores are their own "up for grabs" group.
  const dueByToday = pending.filter((o) => o.dueAt <= endToday);
  const mineNow = dueByToday.filter((o) => o.assigneeId === user.id);
  const mineLate = mineNow.filter((o) => o.dueAt < nowJs);
  const upForGrabs = dueByToday.filter((o) => o.assigneeId === null);
  const upcoming = pending.filter((o) => o.dueAt > endToday && o.dueAt <= in3 && o.assigneeId === user.id);
  const othersLate = members
    .filter((m) => m.id !== user.id)
    .map((m) => ({ ...m, late: new Set(pending.filter((o) => o.assigneeId === m.id && o.dueAt < nowJs).map((o) => o.definitionId)).size }))
    .filter((m) => m.late > 0);

  const myBalance = balances.find((b) => b.userId === user.id)?.cents ?? 0;
  const myPayments = suggestions.filter((s) => s.fromUserId === user.id || s.toUserId === user.id);
  const myShopping = open.filter((i) => i.claimedById === user.id).length;

  const workload = members.map((m) => ({
    ...m,
    minutes: pending.filter((o) => o.assigneeId === m.id).reduce((s, o) => s + o.definition.estimatedMinutes, 0),
  }));
  const maxMin = Math.max(30, ...workload.map((w) => w.minutes));
  const minMin = Math.min(...workload.map((w) => w.minutes));
  const busiest = [...workload].sort((a, b) => b.minutes - a.minutes)[0];
  const balanced = maxMin - minMin <= 20;

  const greeting = t(now.hour < 5 ? "home.greetNight" : now.hour < 12 ? "home.greetMorning" : now.hour < 18 ? "home.greetAfternoon" : "home.greetEvening");
  const uniqueMine = new Set(mineNow.map((o) => o.definitionId)).size;
  const uniqueLate = new Set(mineLate.map((o) => o.definitionId)).size;
  const headline =
    uniqueMine === 0 ? t("home.caughtUp") :
    uniqueLate > 0 ? t("home.choresTodayLate", { count: uniqueMine, late: uniqueLate }) :
    t("home.choresToday", { count: uniqueMine });

  const firstPayment = myPayments[0];
  const moneyLabel = !firstPayment ? t("nav.money") : firstPayment.fromUserId === user.id ? t("home.youOwe", { name: nameOf(firstPayment.toUserId) }) : t("home.owesYou", { name: nameOf(firstPayment.fromUserId) });
  const moneyValue = !firstPayment ? t("home.allSquare") : formatCents(firstPayment.amountCents, cur);

  const totalMin = workload.reduce((t, w) => t + w.minutes, 0) || 1;
  const activity = recentDone
    .filter((o) => o.completedAt && o.completedById)
    .sort((x, y) => y.completedAt!.getTime() - x.completedAt!.getTime())
    .slice(0, 5);
  const ago = (d: Date) => DateTime.fromJSDate(d).setZone(tz).toRelative({ base: now, locale }) ?? "";

  return (
    <div data-wide>
      {/* Header: the day, who lives here, and the three numbers people check most */}
      <div className="mb-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted">{now.toLocaleString({ weekday: "long", month: "long", day: "numeric" })} · {t("home.roommates", { count: members.length })}</p>
          <div className="flex -space-x-2" aria-label={members.map((m) => m.name).join(", ")}>
            {members.slice(0, 5).map((m) => <Avatar key={m.id} id={m.id} name={m.name} size="sm" />)}
          </div>
        </div>
        <h1 className="mt-1 text-[1.9rem] font-bold leading-tight md:text-[2.25rem]">{t("home.greetName", { greeting, name: firstName(user.name) })}</h1>
        <p className="mt-1 text-[15px] text-muted">{headline}</p>
        {(() => {
          const away = members.filter((m) => m.id !== user.id && isAwayOn(m, now.toISODate()!));
          return away.length > 0 && <p className="mt-1 text-sm text-muted">{away.map((m) => t("home.awayUntil", { name: firstName(m.name), date: DateTime.fromISO(m.awayUntil!).setLocale(locale).toLocaleString({ weekday: "short", month: "short", day: "numeric" }) })).join(" · ")}</p>;
        })()}
      </div>

      <InstallPrompt />

      {swaps.incoming.length > 0 && (
        <Link href="/planner#swaps" className="card mb-6 flex items-center gap-3 p-4 hover:border-slate-300">
          <p className="flex-1 text-sm font-medium">{t("home.swapRequests", { count: swaps.incoming.length })}</p>
          <span className="text-sm font-semibold text-peach-700">{t("home.review")}</span>
        </Link>
      )}

      <div className="mb-8 grid grid-cols-3 gap-2.5 md:max-w-2xl md:gap-3">
        <Link href="/expenses" className="card block min-w-0 p-3 transition hover:shadow-[0_6px_16px_rgba(0,0,0,0.12)] md:p-4">
          <span className="block truncate text-[13px] text-muted">{moneyLabel}</span>
          <span className={`mt-0.5 block truncate text-lg font-bold md:text-xl ${firstPayment && firstPayment.fromUserId !== user.id ? "text-emerald-700" : ""}`}>{moneyValue}</span>
        </Link>
        <Link href="/shopping" className="card block min-w-0 p-3 transition hover:shadow-[0_6px_16px_rgba(0,0,0,0.12)] md:p-4">
          <span className="block truncate text-[13px] text-muted">{t("home.toBuy")}</span>
          <span className="mt-0.5 block truncate text-lg font-bold md:text-xl">{open.length === 0 ? t("home.nothing") : t("home.items", { count: open.length })}</span>
        </Link>
        <Link href="/planner" className="card block min-w-0 p-3 transition hover:shadow-[0_6px_16px_rgba(0,0,0,0.12)] md:p-4">
          <span className="block truncate text-[13px] text-muted">{t("home.yourShare")}</span>
          <span className="mt-0.5 block truncate text-lg font-bold md:text-xl">{Math.round(((workload.find((w) => w.id === user.id)?.minutes ?? 0) / totalMin) * 100)}%</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-x-12 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <div className="mb-8">
            {aiOn
              ? <AiQuickAdd today={now.toISODate()!} initialDrafts={aiDrafts.map((d) => ({ id: d.id, summary: d.summary }))} />
              : <QuickAddTask today={now.toISODate()!} tz={tz} currentUserId={user.id} members={members.map((m) => ({ id: m.id, name: m.name }))} />}
          </div>

          <TourPrompt />

          {members.length === 1 && (
            <div className="card mb-8 flex items-center gap-3 p-4">
              <p className="flex-1 text-sm"><b>{t("home.betterTogether")}</b> {t("home.inviteBody")}</p>
              <LinkButton href="/household#invite" variant="peach">{t("home.invite")}</LinkButton>
            </div>
          )}

          <Section title={t("home.yourTurn")} action={<Link href="/tasks" className="text-sm font-semibold underline underline-offset-4">{t("home.showAll")}</Link>}>
            {mineNow.length === 0 ? (
              <EmptyState icon="☕" title={t("home.emptyTitle")} body={upForGrabs.length > 0 ? t("home.emptyGrabs") : t("home.emptyRest")} />
            ) : (
              <TaskList items={mineNow} members={members} tz={tz} currentUserId={user.id} collapseRepeats />
            )}
          </Section>

          {upForGrabs.length > 0 && (
            <Section title={t("home.upForGrabs")} hint={t("home.upForGrabsHint")}>
              <TaskList items={upForGrabs} members={members} tz={tz} currentUserId={user.id} collapseRepeats />
            </Section>
          )}

          {upcoming.length > 0 && (
            <Section title={t("home.comingUp")}>
              <TaskList items={upcoming} members={members} tz={tz} currentUserId={user.id} />
            </Section>
          )}
        </div>

        <aside className="min-w-0">
          {members.length > 1 && (
            <Section title={t("home.whoDoingWhat")} hint={balanced ? t("home.balanced") : busiest!.id === user.id ? t("home.youMost") : t("home.theyMost", { name: firstName(busiest!.name) })}>
              <div className="card p-4">
                <div className="mb-4 flex h-3 overflow-hidden rounded-full" aria-hidden>
                  {workload.map((w, i) => (
                    <div key={w.id} className={(w.id === user.id ? "bg-peach-400" : ["bg-ink", "bg-slate-400", "bg-slate-300", "bg-slate-500"][i % 4])} style={{ width: `${(w.minutes / totalMin) * 100}%` }} />
                  ))}
                </div>
                <ul className="space-y-3">
                  {workload.map((w, i) => {
                    const late = othersLate.find((m) => m.id === w.id)?.late ?? 0;
                    return (
                      <li key={w.id} className="flex items-center gap-3">
                        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${(w.id === user.id ? "bg-peach-400" : ["bg-ink", "bg-slate-400", "bg-slate-300", "bg-slate-500"][i % 4])}`} aria-hidden />
                        <Avatar id={w.id} name={w.name} size="sm" />
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                          {w.id === user.id ? t("common.you") : firstName(w.name)}
                          {late > 0 && <span className="ms-1.5 text-xs font-normal text-peach-700">{t("home.late", { count: late })}</span>}
                        </span>
                        <span className="text-sm font-semibold tabular-nums">{Math.round((w.minutes / totalMin) * 100)}%</span>
                        <span className="w-12 text-end text-xs tabular-nums text-muted">{t("common.minutesShort", { n: w.minutes })}</span>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-4 border-t border-slate-200 pt-3 text-xs text-muted">{t("home.shareNote")} <Link href="/planner" className="font-semibold text-ink underline underline-offset-2">{t("home.evenOut")}</Link></p>
              </div>
            </Section>
          )}

          <Section title={t("home.shoppingList")} action={<Link href="/shopping" className="text-sm font-semibold underline underline-offset-4">{t("home.openList")}</Link>}>
            <div className="card p-4">
              {open.length === 0 ? (
                <p className="text-sm text-muted">{t("home.shoppingEmpty")}</p>
              ) : (
                <ul className="space-y-2.5">
                  {open.slice(0, 5).map((i) => (
                    <li key={i.id} className="flex items-center gap-3 text-sm">
                      <span className="h-4 w-4 shrink-0 rounded border border-slate-400" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{i.name}</span>
                      {i.claimedById && <span className="text-xs text-muted">{i.claimedById === user.id ? t("home.youGetting") : t("home.theyGetting", { name: nameOf(i.claimedById) })}</span>}
                    </li>
                  ))}
                  {open.length > 5 && <li className="ps-5 text-xs font-semibold text-muted">{t("home.more", { n: open.length - 5 })}</li>}
                </ul>
              )}
              {myShopping > 0 && <p className="mt-3 text-xs text-muted">{t("home.youPickUp", { n: myShopping })}</p>}
            </div>
          </Section>

          {activity.length > 0 && (
            <Section title={t("home.recentlyDone")}>
              <ul className="card divide-y divide-slate-200">
                {activity.map((o) => (
                  <li key={o.id} className="flex items-center gap-3 px-4 py-3">
                    <CategoryIcon category={o.definition.category} className="h-9 w-9" />
                    <p className="min-w-0 flex-1 text-sm">
                      {t("home.didTask", { who: o.completedById === user.id ? t("common.you") : nameOf(o.completedById!), task: o.definition.title })}
                      <span className="block text-xs text-muted">{ago(o.completedAt!)}</span>
                    </p>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Link href="/recap" className="card flex min-w-0 items-center gap-3 p-4 hover:border-slate-400">
            <span className="min-w-0 flex-1"><span className="block font-semibold">{t("home.recap")}</span><span className="text-sm text-muted">{t("home.recapHint")}</span></span>
            <span className="text-sm font-semibold text-peach-700">{t("common.open")}</span>
          </Link>
          <p className="mt-4 text-center text-xs text-muted">
            <Link href="/feedback?from=/home" className="underline underline-offset-2">{t("feedback.link")}</Link>
          </p>
        </aside>
      </div>
    </div>
  );
}
