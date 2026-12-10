import { describe, expect, it } from "vitest";
import { makeHousehold, makeUser } from "./helpers";
import { addMoveOutChecklist, updateLease } from "@/server/lease";
import { checklistDates, depositSplit, MOVE_OUT_CHECKLIST } from "@/lib/lease";
import { prisma } from "@/server/db";

describe("deposit split", () => {
  it("splits the deposit and the refund to the cent", () => {
    const d = depositSplit(100_000, 10_001, 3);
    expect(d.shares.reduce((a, b) => a + b, 0)).toBe(100_000);
    expect(d.refundCents).toBe(89_999);
    expect(d.refunds.reduce((a, b) => a + b, 0)).toBe(89_999);
  });

  it("handles the landlord keeping everything", () => {
    expect(depositSplit(50_000, 50_000, 2).refunds).toEqual([0, 0]);
  });
});

describe("move-out checklist dates", () => {
  it("counts back from the lease end, never into the past", () => {
    const d = checklistDates("2027-07-31", "2027-07-20");
    expect(d).toHaveLength(MOVE_OUT_CHECKLIST.length);
    expect(d.at(-1)!.due).toBe("2027-07-31");
    expect(d[0].due).toBe("2027-07-20"); // 60 days before is already past
  });
});

describe("lease", () => {
  it("lets only the owner edit and validates the numbers", async () => {
    const { household, owner, members } = await makeHousehold(1);
    await expect(updateLease(members[1].id, household.id, { leaseStart: "2026-08-15", leaseEnd: "2027-07-31" })).rejects.toThrow();
    await expect(updateLease(owner.id, household.id, { leaseStart: "2027-08-15", leaseEnd: "2027-07-31" })).rejects.toThrow(/end after/);
    await expect(updateLease(owner.id, household.id, { deposit: "100", deductions: "200" })).rejects.toThrow(/more than the deposit/);
    await expect(updateLease(owner.id, household.id, { deposit: "abc" })).rejects.toThrow();
    const res = await updateLease(owner.id, household.id, { leaseStart: "2026-08-15", leaseEnd: "2027-07-31", deposit: "$2,400", deductions: "" });
    expect(res).toEqual({ leaseStart: "2026-08-15", leaseEnd: "2027-07-31", depositCents: 240_000, depositDeductionCents: null });
  });

  it("keeps outsiders out", async () => {
    const { household } = await makeHousehold(0);
    const stranger = await makeUser("Mallory");
    await expect(updateLease(stranger.id, household.id, { leaseEnd: "2027-07-31" })).rejects.toThrow();
    await expect(addMoveOutChecklist(stranger.id, household.id)).rejects.toThrow();
  });

  it("adds the move-out checklist once, as up-for-grabs one-time tasks", async () => {
    const { household, owner, members } = await makeHousehold(1);
    await expect(addMoveOutChecklist(members[1].id, household.id)).rejects.toThrow(/lease end/);
    await updateLease(owner.id, household.id, { leaseEnd: "2099-07-31" });
    expect(await addMoveOutChecklist(members[1].id, household.id)).toBe(MOVE_OUT_CHECKLIST.length);
    await expect(addMoveOutChecklist(owner.id, household.id)).rejects.toThrow(/already/);
    const defs = await prisma.taskDefinition.findMany({ where: { householdId: household.id } });
    expect(defs).toHaveLength(MOVE_OUT_CHECKLIST.length);
    expect(defs.every((d) => d.recurrence === "NONE" && d.assignmentMode === "UNASSIGNED")).toBe(true);
  });
});
