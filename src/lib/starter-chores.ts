import type { HouseholdKind } from "@prisma/client";

type StarterChore = {
  key: string;
  title: string;
  category: string;
  minutes: number;
  recurrence: "DAILY" | "WEEKLY";
  weekdays: readonly number[];
  dueTime: string;
  /** Ticked by default on the setup screen. */
  suggested?: boolean;
};

/** A whole apartment or house: chores rotate across the kitchen, bathroom and living room. */
export const APARTMENT_CHORES: readonly StarterChore[] = [
  { key: "trash", title: "Take out trash & recycling", category: "trash", minutes: 10, recurrence: "WEEKLY", weekdays: [2, 5], dueTime: "21:00", suggested: true },
  { key: "dishes", title: "Run & empty the dishwasher", category: "kitchen", minutes: 15, recurrence: "DAILY", weekdays: [], dueTime: "21:00" },
  { key: "bathroom", title: "Clean the bathroom", category: "bathroom", minutes: 40, recurrence: "WEEKLY", weekdays: [6], dueTime: "18:00", suggested: true },
  { key: "vacuum", title: "Vacuum common areas", category: "cleaning", minutes: 25, recurrence: "WEEKLY", weekdays: [7], dueTime: "18:00" },
  { key: "kitchen", title: "Wipe down kitchen counters & stove", category: "kitchen", minutes: 15, recurrence: "WEEKLY", weekdays: [3, 7], dueTime: "21:00" },
  { key: "fridge", title: "Clear out old food from the fridge", category: "kitchen", minutes: 15, recurrence: "WEEKLY", weekdays: [4], dueTime: "20:00" },
];

/** A shared dorm room: the hall bathroom and kitchen are cleaned by the building, so the list is short. */
export const DORM_CHORES: readonly StarterChore[] = [
  { key: "trash", title: "Take the trash and recycling down the hall", category: "trash", minutes: 5, recurrence: "WEEKLY", weekdays: [1, 4], dueTime: "21:00", suggested: true },
  { key: "floor", title: "Sweep or vacuum the room floor", category: "cleaning", minutes: 10, recurrence: "WEEKLY", weekdays: [7], dueTime: "18:00", suggested: true },
  { key: "minifridge", title: "Clear out the mini-fridge", category: "kitchen", minutes: 10, recurrence: "WEEKLY", weekdays: [5], dueTime: "20:00", suggested: true },
  { key: "surfaces", title: "Wipe down shared desk, sink and mirror", category: "cleaning", minutes: 10, recurrence: "WEEKLY", weekdays: [3], dueTime: "21:00" },
  { key: "microwave", title: "Clean the microwave", category: "kitchen", minutes: 5, recurrence: "WEEKLY", weekdays: [6], dueTime: "18:00" },
];

export function starterChores(kind: HouseholdKind) {
  return kind === "DORM" ? DORM_CHORES : APARTMENT_CHORES;
}
