import { z } from "zod";
import { prisma } from "./db";
import { requireMember, requireOwner } from "./access";
import { invalid } from "./errors";
import { createTask } from "./tasks";
import { parseMoneyToCents } from "@/lib/money";
import { checklistDates } from "@/lib/lease";
import { todayIn } from "@/lib/time";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2027-07-31");
const optDate = z.union([date, z.literal(""), z.null(), z.undefined()]).transform((v) => v || null);
const optMoney = z.union([z.string(), z.null(), z.undefined()]).transform((v, ctx) => {
  if (!v || !v.trim()) return null;
  try {
    const cents = parseMoneyToCents(v);
    if (cents < 0) throw new Error("Amounts can't be negative");
    return cents;
  } catch (e) {
    ctx.addIssue({ code: "custom", message: (e as Error).message });
    return z.NEVER;
  }
});

const leaseSchema = z.object({
  leaseStart: optDate,
  leaseEnd: optDate,
  deposit: optMoney,
  deductions: optMoney,
}).refine((v) => !v.leaseStart || !v.leaseEnd || v.leaseEnd > v.leaseStart, { message: "The lease has to end after it starts" })
  .refine((v) => v.deductions === null || (v.deposit !== null && v.deductions <= v.deposit), { message: "Deductions can't be more than the deposit" });

/** Lease dates and the security deposit. Owners edit; everyone reads them on the Household page. */
export async function updateLease(userId: string, householdId: string, input: unknown) {
  await requireOwner(userId, householdId);
  const v = leaseSchema.parse(input);
  return prisma.household.update({
    where: { id: householdId },
    data: { leaseStart: v.leaseStart, leaseEnd: v.leaseEnd, depositCents: v.deposit, depositDeductionCents: v.deductions },
    select: { leaseStart: true, leaseEnd: true, depositCents: true, depositDeductionCents: true },
  });
}

/**
 * Add the move-out checklist as one-time, up-for-grabs chores counting back from the lease end.
 * Any roommate can do it, once per household (a double tap adds nothing twice).
 */
export async function addMoveOutChecklist(userId: string, householdId: string) {
  const m = await requireMember(userId, householdId);
  const h = m.household;
  if (!h.leaseEnd) throw invalid("Add the lease end date first");
  const claimed = await prisma.household.updateMany({ where: { id: householdId, moveOutChecklistAt: null }, data: { moveOutChecklistAt: new Date() } });
  if (claimed.count !== 1) throw invalid("The move-out checklist is already on the chore list");
  const items = checklistDates(h.leaseEnd, todayIn(h.timezone));
  for (const c of items) {
    await createTask(userId, householdId, { title: c.title, kind: "ERRAND", category: "move-out", estimatedMinutes: c.minutes, recurrence: "NONE", startsOn: c.due, dueTime: "20:00" });
  }
  return items.length;
}
