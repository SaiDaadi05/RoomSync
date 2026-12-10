"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireHousehold, requireUser } from "@/server/session";
import { toActionError, type ActionState } from "@/server/action";
import { acceptSchedule, addAvailability, cancelSwap, deleteAvailability, requestSwap, respondToSwap, syncOccurrenceToGoogle, unscheduleOccurrence } from "@/server/planner";
import { revokeGoogle } from "@/server/calendar/google";
import { deleteFeed, resetFeed } from "@/server/calendar/feed";
import { cancelHandoff, createHandoff, respondHandoff } from "@/server/handoffs";
import { addClass, deleteClass } from "@/server/classes";
import { hhmmToMinutes, localToUtc } from "@/lib/time";
import { prisma } from "@/server/db";
import { invalid } from "@/server/errors";

function refresh() {
  revalidatePath("/planner", "layout");
  revalidatePath("/home");
  revalidatePath("/tasks", "layout");
}

export async function acceptProposalsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const { user, household } = await requireHousehold();
    const items = fd.getAll("proposal").map((v) => JSON.parse(String(v)));
    const results = await acceptSchedule(user.id, household.id, items);
    refresh();
    const failed = results.filter((r) => !r.ok);
    if (failed.length) return { error: `${results.length - failed.length} planned, ${failed.length} couldn't be: ${failed.map((f) => f.error).join("; ")}` };
    return { ok: true, message: `Planned ${results.length} task${results.length === 1 ? "" : "s"}` };
  } catch (e) {
    return toActionError(e);
  }
}

export async function planManuallyAction(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const { user, household } = await requireHousehold();
    const occ = await prisma.taskOccurrence.findUnique({ where: { id: String(fd.get("occurrenceId")) }, include: { definition: true } });
    if (!occ || occ.householdId !== household.id) throw invalid("Task not found");
    const start = localToUtc(String(fd.get("date")), String(fd.get("time")), user.timezone);
    const end = new Date(start.getTime() + occ.definition.estimatedMinutes * 60_000);
    const [r] = await acceptSchedule(user.id, household.id, [{ occurrenceId: occ.id, assigneeId: occ.assigneeId ?? user.id, start, end }]);
    if (!r.ok) return { error: r.error };
    refresh();
    return { ok: true, message: "Planned" };
  } catch (e) {
    return toActionError(e);
  }
}

export async function unscheduleAction(fd: FormData) {
  const user = await requireUser();
  await unscheduleOccurrence(user.id, String(fd.get("occurrenceId")));
  refresh();
}

export async function syncToGoogleAction(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const user = await requireUser();
    await syncOccurrenceToGoogle(user.id, String(fd.get("occurrenceId")));
    refresh();
    return { ok: true, message: "Added to your Google Calendar" };
  } catch (e) {
    return toActionError(e);
  }
}

export async function swapAction(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const user = await requireUser();
    await requestSwap(user.id, String(fd.get("mine")), String(fd.get("theirs")), String(fd.get("message") ?? ""));
    refresh();
    return { ok: true, message: "Swap request sent. Nothing changes unless they accept." };
  } catch (e) {
    return toActionError(e);
  }
}

export async function respondSwapAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let outcome: "ACCEPTED" | "DECLINED";
  try {
    const user = await requireUser();
    outcome = await respondToSwap(user.id, String(fd.get("id")), fd.get("answer") === "accept");
  } catch (e) {
    refresh();
    return toActionError(e);
  }
  refresh();
  // The request card disappears once answered, so confirm on the page itself.
  redirect(`/planner?swap=${outcome === "ACCEPTED" ? "accepted" : "declined"}#swaps`);
}

export async function cancelSwapAction(fd: FormData) {
  const user = await requireUser();
  await cancelSwap(user.id, String(fd.get("id")));
  refresh();
}

export async function addAvailabilityAction(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const user = await requireUser();
    const days = fd.getAll("weekday").map(Number);
    if (!days.length) throw invalid("Pick at least one day");
    const startMin = hhmmToMinutes(String(fd.get("start")));
    const endMin = hhmmToMinutes(String(fd.get("end")));
    for (const weekday of days) await addAvailability(user.id, { weekday, startMin, endMin });
    revalidatePath("/planner", "layout");
    return { ok: true, message: "Availability added" };
  } catch (e) {
    return toActionError(e);
  }
}

export async function deleteAvailabilityAction(fd: FormData) {
  const user = await requireUser();
  await deleteAvailability(user.id, String(fd.get("id")));
  revalidatePath("/planner", "layout");
}

export async function disconnectCalendarAction(fd: FormData) {
  const user = await requireUser();
  if (fd.get("provider") === "GOOGLE") await revokeGoogle(user.id);
  redirect("/household");
}

// Handoffs: each of these removes the row it was submitted from, so the result is
// shown as a banner on the planner instead of inside the form.
export async function createHandoffAction(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const user = await requireUser();
    await createHandoff(user.id, {
      occurrenceId: String(fd.get("occurrenceId") ?? ""),
      toUserId: String(fd.get("toUserId") ?? ""),
      message: String(fd.get("message") ?? ""),
      source: fd.get("source") === "rebalance" ? "rebalance" : "manual",
    });
  } catch (e) {
    return toActionError(e);
  }
  refresh();
  redirect(`/planner?week=${Number(fd.get("week")) || 0}&handoff=sent#handoffs`);
}

export async function respondHandoffAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const accept = fd.get("answer") === "accept";
  try {
    const user = await requireUser();
    await respondHandoff(user.id, String(fd.get("id") ?? ""), accept);
  } catch (e) {
    return toActionError(e);
  }
  refresh();
  redirect(`/planner?handoff=${accept ? "accepted" : "declined"}#handoffs`);
}

export async function cancelHandoffAction(fd: FormData) {
  const user = await requireUser();
  await cancelHandoff(user.id, String(fd.get("id") ?? ""));
  refresh();
  redirect("/planner?handoff=cancelled#handoffs");
}

export async function resetCalendarFeedAction() {
  const { user, household } = await requireHousehold();
  await resetFeed(user.id, household.id);
  revalidatePath("/household");
  redirect("/household?feed=ready#calendars");
}

export async function deleteCalendarFeedAction() {
  const { user, household } = await requireHousehold();
  await deleteFeed(user.id, household.id);
  revalidatePath("/household");
  redirect("/household?feed=off#calendars");
}

export async function addClassAction(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const { user, household } = await requireHousehold();
    const n = await addClass(user.id, household.id, {
      label: fd.get("label"),
      weekdays: fd.getAll("weekday").map(Number),
      startMin: hhmmToMinutes(String(fd.get("start"))),
      endMin: hhmmToMinutes(String(fd.get("end"))),
    });
    revalidatePath("/planner", "layout");
    revalidatePath("/home");
    return { ok: true, message: n === 1 ? "Class added" : `Class added on ${n} days` };
  } catch (e) {
    return toActionError(e);
  }
}

export async function deleteClassAction(fd: FormData) {
  const user = await requireUser();
  for (const id of fd.getAll("id")) await deleteClass(user.id, String(id));
  revalidatePath("/planner", "layout");
  revalidatePath("/home");
}
