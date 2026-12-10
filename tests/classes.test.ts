import { describe, expect, it } from "vitest";
import { DateTime } from "luxon";
import { createTask } from "@/server/tasks";
import { buildProposals } from "@/server/planner";
import { makeHousehold, makeUser } from "./helpers";
import { addClass, deleteClass, listClasses } from "@/server/classes";
import { everyoneFree, expandWeekly, roomToYourself, type WeeklyBlock } from "@/lib/room-times";

const h = (hh: number, mm = 0) => hh * 60 + mm;

describe("room times", () => {
  const blocks: WeeklyBlock[] = [
    { userId: "a", weekday: 1, startMin: h(9), endMin: h(12) },
    { userId: "b", weekday: 1, startMin: h(10), endMin: h(14) },
    { userId: "b", weekday: 1, startMin: h(13), endMin: h(15) }, // overlaps the one before
  ];

  it("finds when your roommate is out and you aren't", () => {
    expect(roomToYourself(blocks, ["a", "b"], "a", 1)).toEqual([{ startMin: h(12), endMin: h(15) }]);
    expect(roomToYourself(blocks, ["a", "b"], "b", 1)).toEqual([{ startMin: h(9), endMin: h(10) }]);
  });

  it("needs every other roommate out", () => {
    const three = [...blocks, { userId: "c", weekday: 1, startMin: h(13), endMin: h(14) }];
    expect(roomToYourself(three, ["a", "b", "c"], "a", 1)).toEqual([{ startMin: h(13), endMin: h(14) }]);
  });

  it("drops slivers and empty days", () => {
    expect(roomToYourself(blocks, ["a", "b"], "a", 1, 200)).toEqual([]);
    expect(roomToYourself(blocks, ["a", "b"], "a", 2)).toEqual([]);
    expect(roomToYourself(blocks, ["a"], "a", 1)).toEqual([]);
  });

  it("finds hours when nobody has class", () => {
    expect(everyoneFree(blocks, ["a", "b"], 1, 60)).toEqual([{ startMin: h(8), endMin: h(9) }, { startMin: h(15), endMin: h(23) }]);
  });

  it("expands weekly blocks into real times in the household timezone", () => {
    const from = Date.parse("2026-03-02T05:00:00Z"); // Mon 00:00 New York
    const to = from + 7 * 86400_000;
    const out = expandWeekly([{ weekday: 1, startMin: h(9), endMin: h(10) }], from, to, "America/New_York");
    expect(out).toEqual([{ start: Date.parse("2026-03-02T14:00:00Z"), end: Date.parse("2026-03-02T15:00:00Z") }]);
  });
});

describe("classes", () => {
  it("adds a class on several days and shares it with roommates", async () => {
    const { household, owner, members } = await makeHousehold(1);
    expect(await addClass(owner.id, household.id, { label: "CHEM 110", weekdays: [1, 3, 5], startMin: h(10, 10), endMin: h(11) })).toBe(3);
    const seen = await listClasses(members[1].id, household.id);
    expect(seen.map((c) => c.weekday)).toEqual([1, 3, 5]);
  });

  it("rejects overlaps and backwards times", async () => {
    const { household, owner } = await makeHousehold(0);
    await addClass(owner.id, household.id, { label: "CHEM 110", weekdays: [1], startMin: h(10), endMin: h(11) });
    await expect(addClass(owner.id, household.id, { label: "MATH 140", weekdays: [1], startMin: h(10, 30), endMin: h(12) })).rejects.toThrow(/CHEM 110/);
    await expect(addClass(owner.id, household.id, { label: "Late", weekdays: [2], startMin: h(12), endMin: h(11) })).rejects.toThrow();
  });

  it("keeps outsiders out and only lets you remove your own", async () => {
    const { household, owner, members } = await makeHousehold(1);
    const stranger = await makeUser("Mallory");
    await expect(listClasses(stranger.id, household.id)).rejects.toThrow();
    await expect(addClass(stranger.id, household.id, { label: "X", weekdays: [1], startMin: h(9), endMin: h(10) })).rejects.toThrow();
    await addClass(owner.id, household.id, { label: "CHEM 110", weekdays: [1], startMin: h(10), endMin: h(11) });
    const [c] = await listClasses(owner.id, household.id);
    await expect(deleteClass(members[1].id, c.id)).rejects.toThrow();
    await deleteClass(owner.id, c.id);
    expect(await listClasses(owner.id, household.id)).toEqual([]);
  });
});

describe("classes in the planner", () => {
  it("never suggests a chore during someone's class", async () => {
    const { household, owner } = await makeHousehold(0);
    const startsOn = DateTime.now().setZone("America/New_York").plus({ days: 2 }).toISODate()!;
    await createTask(owner.id, household.id, { title: "Sweep", startsOn, dueTime: "21:00", estimatedMinutes: 30, assignmentMode: "FIXED", assigneeId: owner.id });
    const range = { from: new Date(), to: new Date(Date.now() + 7 * 86400_000) };
    expect((await buildProposals(owner.id, household.id, range)).proposals[0].ok).toBe(true);
    await addClass(owner.id, household.id, { label: "All day lab", weekdays: [1, 2, 3, 4, 5, 6, 7], startMin: 0, endMin: 1440 });
    expect((await buildProposals(owner.id, household.id, range)).proposals[0].ok).toBe(false);
  });
});
