import { describe, expect, it } from "vitest";
import { makeHousehold } from "./helpers";
import { createTask } from "@/server/tasks";
import { createExpense } from "@/server/expenses";
import { pilotCode, pilotStats, pilotSummaryText } from "@/server/pilot";
import { prisma } from "@/server/db";

const NOW = new Date("2026-03-10T12:00:00Z");
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000);

async function chore(userId: string, householdId: string, title: string, minutes: number, due: Date, patch: Record<string, unknown>) {
  const t = await createTask(userId, householdId, { title, startsOn: "2026-03-01", estimatedMinutes: minutes });
  const occ = await prisma.taskOccurrence.findFirstOrThrow({ where: { definitionId: t.id } });
  await prisma.taskOccurrence.update({ where: { id: occ.id }, data: { dueAt: due, ...patch } });
}

describe("pilot summary", () => {
  it("counts activity without names, titles or amounts", async () => {
    const { household, owner, members } = await makeHousehold(1);
    const mate = members[1];
    await chore(owner.id, household.id, "Secret vacuum", 30, daysAgo(2), { status: "DONE", completedById: mate.id, completedAt: daysAgo(3) });
    await chore(owner.id, household.id, "Dishes", 10, daysAgo(1), { status: "DONE", completedById: owner.id, completedAt: daysAgo(0.5) }); // late
    await chore(owner.id, household.id, "Bathroom", 20, daysAgo(1), { assigneeId: owner.id }); // missed
    await chore(owner.id, household.id, "Old", 20, daysAgo(30), { status: "DONE", completedById: owner.id, completedAt: daysAgo(30) }); // outside 7 days
    const exp = await createExpense(owner.id, household.id, { payerId: owner.id, amountCents: 4321, date: "2026-03-09", description: "Pizza night", category: "food", splitMethod: "EQUAL", participants: [{ userId: owner.id }, { userId: mate.id }] });
    await prisma.expense.update({ where: { id: exp.id }, data: { createdAt: daysAgo(1) } });

    const s = await pilotStats(owner.id, household.id, 7, NOW);
    expect(s.members).toBe(2);
    expect(s.chores).toMatchObject({ due: 3, done: 2, onTimePct: 50, missed: 1, topSharePct: 75, evenSharePct: 50 });
    expect(s.money.expensesLogged).toBe(1);
    expect(s.activeMembers).toBe(2);
    expect(s.code).toBe(pilotCode(household.id));
    expect(s.code).toMatch(/^[0-9A-F]{3}-[0-9A-F]{3}$/);

    const text = pilotSummaryText(s);
    for (const leak of ["Secret vacuum", "Pizza", "43.21", "4321", owner.name, mate.name, owner.email, household.name, household.id]) {
      expect(text).not.toContain(leak);
    }

    const all = await pilotStats(mate.id, household.id, null, NOW);
    expect(all.chores.done).toBe(3);
  });

  it("refuses people outside the household", async () => {
    const a = await makeHousehold(0);
    const b = await makeHousehold(0);
    await expect(pilotStats(b.owner.id, a.household.id, 7, NOW)).rejects.toThrow();
  });
});
