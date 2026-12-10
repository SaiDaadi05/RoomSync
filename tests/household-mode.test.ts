import { describe, expect, it } from "vitest";
import { makeHousehold, makeUser } from "./helpers";
import { createHousehold, updateHouseholdMode } from "@/server/households";
import { APARTMENT_CHORES, DORM_CHORES, starterChores } from "@/lib/starter-chores";

describe("dorm or apartment", () => {
  it("defaults to an apartment with Money shown", async () => {
    const u = await makeUser("Ava");
    const h = await createHousehold(u.id, { name: "4B", timezone: "America/New_York" });
    expect(h.kind).toBe("APARTMENT");
    expect(h.moneyEnabled).toBe(true);
  });

  it("starts a dorm room with Money hidden", async () => {
    const u = await makeUser("Ava");
    const h = await createHousehold(u.id, { name: "Pollock 312", timezone: "America/New_York", kind: "DORM" });
    expect(h.kind).toBe("DORM");
    expect(h.moneyEnabled).toBe(false);
  });

  it("treats an unknown kind as an apartment", async () => {
    const u = await makeUser("Ava");
    const h = await createHousehold(u.id, { name: "4B", timezone: "America/New_York", kind: "CASTLE" });
    expect(h.kind).toBe("APARTMENT");
  });

  it("lets only the owner switch modes", async () => {
    const { owner, members, household } = await makeHousehold(1);
    await expect(updateHouseholdMode(members[1].id, household.id, { kind: "DORM", moneyEnabled: false })).rejects.toThrow();
    const res = await updateHouseholdMode(owner.id, household.id, { kind: "DORM", moneyEnabled: true });
    expect(res).toEqual({ kind: "DORM", moneyEnabled: true });
  });

  it("keeps outsiders out", async () => {
    const { household } = await makeHousehold(0);
    const stranger = await makeUser("Mallory");
    await expect(updateHouseholdMode(stranger.id, household.id, { kind: "DORM", moneyEnabled: false })).rejects.toThrow();
  });

  it("offers a shorter chore list for dorms", () => {
    expect(starterChores("DORM")).toBe(DORM_CHORES);
    expect(starterChores("APARTMENT")).toBe(APARTMENT_CHORES);
    expect(DORM_CHORES.length).toBeLessThan(APARTMENT_CHORES.length);
    expect(DORM_CHORES.some((c) => /bathroom/i.test(c.title))).toBe(false);
    for (const list of [DORM_CHORES, APARTMENT_CHORES]) expect(new Set(list.map((c) => c.key)).size).toBe(list.length);
  });
});
