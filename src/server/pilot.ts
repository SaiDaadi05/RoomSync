import { createHash } from "node:crypto";
import { prisma } from "./db";
import { requireMember } from "./access";

/**
 * Pilot study summary: counts only, for one household, computed from data the household
 * already has. Nothing is tracked or sent anywhere. A roommate copies the summary and
 * pastes it into the pilot survey themselves, so sharing it is always their choice.
 *
 * Deliberately left out: names, emails, chore titles, item names, money amounts, notes,
 * receipts, and anything that identifies who did what. Fairness is shown only as the
 * largest share of chore time, with no name attached.
 */

/** Short code that stays the same for a household, so its before and after surveys can be matched. Not reversible. */
export function pilotCode(householdId: string) {
  const h = createHash("sha256").update(`roomsync-pilot:${householdId}`).digest("hex");
  return `${h.slice(0, 3)}-${h.slice(3, 6)}`.toUpperCase();
}

export type PilotStats = Awaited<ReturnType<typeof pilotStats>>;

const pct = (n: number, d: number) => (d === 0 ? null : Math.round((n / d) * 100));

export async function pilotStats(userId: string, householdId: string, days: number | null, now = new Date()) {
  await requireMember(userId, householdId);
  const inRange = days ? { gte: new Date(now.getTime() - days * 86_400_000), lte: now } : { lte: now };

  const [memberCount, occs, swaps, handoffs, shoppingAdded, shoppingBought, expenses, settlements, aiDrafts] = await Promise.all([
    prisma.membership.count({ where: { householdId, leftAt: null } }),
    prisma.taskOccurrence.findMany({
      where: { householdId, dueAt: inRange },
      select: { status: true, dueAt: true, completedAt: true, completedById: true, definition: { select: { estimatedMinutes: true } } },
    }),
    prisma.swapRequest.count({ where: { householdId, createdAt: inRange } }),
    prisma.handoffRequest.count({ where: { householdId, createdAt: inRange } }),
    prisma.shoppingItem.count({ where: { householdId, createdAt: inRange } }),
    prisma.shoppingItem.findMany({ where: { householdId, status: "PURCHASED", purchasedAt: inRange }, select: { purchasedById: true } }),
    prisma.expense.findMany({ where: { householdId, deletedAt: null, createdAt: inRange }, select: { createdById: true, receiptKey: true, recurringBillId: true } }),
    prisma.settlement.count({ where: { householdId, createdAt: inRange } }),
    prisma.assistantAction.groupBy({ by: ["status"], where: { householdId, createdAt: inRange }, _count: true }),
  ]);

  const done = occs.filter((o) => o.status === "DONE");
  const onTime = done.filter((o) => o.completedAt && o.completedAt <= o.dueAt).length;
  const skipped = occs.filter((o) => o.status === "SKIPPED").length;
  const missed = occs.filter((o) => o.status === "PENDING" && o.dueAt < now).length;

  // Share of chore time done by whoever did the most. Even split would be 100 / members.
  const minutesBy = new Map<string, number>();
  for (const o of done) if (o.completedById) minutesBy.set(o.completedById, (minutesBy.get(o.completedById) ?? 0) + o.definition.estimatedMinutes);
  const totalMinutes = [...minutesBy.values()].reduce((a, b) => a + b, 0);
  const topShare = totalMinutes ? Math.round((Math.max(...minutesBy.values()) / totalMinutes) * 100) : null;

  const active = new Set<string>([
    ...done.map((o) => o.completedById).filter((x): x is string => !!x),
    ...shoppingBought.map((s) => s.purchasedById).filter((x): x is string => !!x),
    ...expenses.filter((e) => !e.recurringBillId).map((e) => e.createdById),
  ]);

  const ai = Object.fromEntries(aiDrafts.map((g) => [g.status, g._count])) as Record<string, number>;
  const aiTotal = Object.values(ai).reduce((a, b) => a + b, 0);

  return {
    code: pilotCode(householdId),
    days,
    members: memberCount,
    activeMembers: active.size,
    chores: { due: occs.length, done: done.length, onTimePct: pct(onTime, done.length), skipped, missed, topSharePct: topShare, evenSharePct: memberCount ? Math.round(100 / memberCount) : null },
    swapsAndHandoffs: swaps + handoffs,
    shopping: { added: shoppingAdded, bought: shoppingBought.length },
    money: { expensesLogged: expenses.filter((e) => !e.recurringBillId).length, withReceipt: expenses.filter((e) => e.receiptKey).length, settleUps: settlements },
    ai: { drafts: aiTotal, confirmed: ai.CONFIRMED ?? 0 },
  };
}

/** Plain text a roommate can paste into the survey. */
export function pilotSummaryText(s: PilotStats) {
  const show = (n: number | null, suffix = "") => (n === null ? "n/a" : `${n}${suffix}`);
  return [
    `RoomSync pilot code: ${s.code}`,
    `Period: ${s.days ? `last ${s.days} days` : "since the house started"}`,
    `Roommates: ${s.members} (${s.activeMembers} active)`,
    `Chores due: ${s.chores.due}, done: ${s.chores.done}, on time: ${show(s.chores.onTimePct, "%")}, skipped: ${s.chores.skipped}, missed: ${s.chores.missed}`,
    `Largest share of chore time: ${show(s.chores.topSharePct, "%")} (even split: ${show(s.chores.evenSharePct, "%")})`,
    `Swaps and handoffs: ${s.swapsAndHandoffs}`,
    `Shopping items added: ${s.shopping.added}, bought: ${s.shopping.bought}`,
    `Expenses logged: ${s.money.expensesLogged} (${s.money.withReceipt} with receipt), settle-ups: ${s.money.settleUps}`,
    `AI drafts: ${s.ai.drafts}, confirmed: ${s.ai.confirmed}`,
  ].join("\n");
}
