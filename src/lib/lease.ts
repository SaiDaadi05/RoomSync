import { DateTime } from "luxon";
import { splitEqually } from "./money";

/** One-time tasks for moving out, due this many days before the lease ends. */
export const MOVE_OUT_CHECKLIST = [
  { title: "Confirm the move-out date with the landlord in writing", daysBefore: 60, minutes: 15 },
  { title: "Book the move-out inspection", daysBefore: 30, minutes: 10 },
  { title: "Decide who keeps, sells or donates shared furniture", daysBefore: 21, minutes: 30 },
  { title: "Set up mail forwarding", daysBefore: 14, minutes: 10 },
  { title: "Cancel or transfer the internet", daysBefore: 7, minutes: 15 },
  { title: "Patch nail holes and wipe down walls", daysBefore: 5, minutes: 45 },
  { title: "Deep clean the kitchen: oven, fridge, cabinets", daysBefore: 3, minutes: 90 },
  { title: "Deep clean the bathrooms", daysBefore: 3, minutes: 60 },
  { title: "Take photos of every room for the deposit", daysBefore: 1, minutes: 15 },
  { title: "Return keys, fobs and parking passes", daysBefore: 0, minutes: 15 },
] as const;

/** Due dates for the checklist; anything already past is due today instead. */
export function checklistDates(leaseEnd: string, today: string) {
  const end = DateTime.fromISO(leaseEnd);
  return MOVE_OUT_CHECKLIST.map((c) => {
    const due = end.minus({ days: c.daysBefore }).toISODate()!;
    return { ...c, due: due < today ? today : due };
  });
}

export function daysUntil(date: string, today: string) {
  return Math.round(DateTime.fromISO(date).diff(DateTime.fromISO(today), "days").days);
}

/**
 * The deposit split equally across `n` roommates, and what each gets back once the
 * landlord's deductions come off. Both lists sum exactly to their totals.
 */
export function depositSplit(depositCents: number, deductionCents: number, n: number) {
  const back = Math.max(0, depositCents - deductionCents);
  return {
    shares: splitEqually(depositCents, n),
    refundCents: back,
    refunds: back > 0 ? splitEqually(back, n) : Array.from({ length: n }, () => 0),
  };
}
