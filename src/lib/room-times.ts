import { DateTime } from "luxon";

/** A weekly block in minutes after local midnight. weekday is ISO (1=Mon..7=Sun). */
export type WeeklyBlock = { userId: string; weekday: number; startMin: number; endMin: number };
export type Span = { startMin: number; endMin: number };

/** The waking hours we look for free room time in. */
export const ROOM_DAY: Span = { startMin: 8 * 60, endMin: 23 * 60 };

function merge(spans: Span[]): Span[] {
  const sorted = [...spans].sort((a, b) => a.startMin - b.startMin);
  const out: Span[] = [];
  for (const s of sorted) {
    const last = out[out.length - 1];
    if (last && s.startMin <= last.endMin) last.endMin = Math.max(last.endMin, s.endMin);
    else out.push({ ...s });
  }
  return out;
}

function intersect(a: Span[], b: Span[]): Span[] {
  const out: Span[] = [];
  for (const x of a) for (const y of b) {
    const startMin = Math.max(x.startMin, y.startMin), endMin = Math.min(x.endMin, y.endMin);
    if (endMin > startMin) out.push({ startMin, endMin });
  }
  return merge(out);
}

function subtract(from: Span[], cut: Span[]): Span[] {
  let out = from.map((s) => ({ ...s }));
  for (const c of cut) {
    out = out.flatMap((s) => {
      if (c.endMin <= s.startMin || c.startMin >= s.endMin) return [s];
      const parts: Span[] = [];
      if (c.startMin > s.startMin) parts.push({ startMin: s.startMin, endMin: c.startMin });
      if (c.endMin < s.endMin) parts.push({ startMin: c.endMin, endMin: s.endMin });
      return parts;
    });
  }
  return out;
}

/**
 * When `viewerId` has the room to themselves on `weekday`: every roommate is out (in class)
 * and the viewer isn't. Roommates who haven't added any classes count as "might be in", so
 * the answer is empty until everyone has added theirs. Spans shorter than `minMinutes` are dropped.
 */
export function roomToYourself(blocks: WeeklyBlock[], memberIds: string[], viewerId: string, weekday: number, minMinutes = 30, day: Span = ROOM_DAY): Span[] {
  const others = memberIds.filter((id) => id !== viewerId);
  if (others.length === 0) return [];
  const outFor = (id: string) => merge(blocks.filter((b) => b.userId === id && b.weekday === weekday));
  let free: Span[] = [day];
  for (const id of others) free = intersect(free, outFor(id));
  free = subtract(free, outFor(viewerId));
  return free.filter((s) => s.endMin - s.startMin >= minMinutes);
}

/** Times on `weekday` when nobody is in class: good for a room clean or a talk. */
export function everyoneFree(blocks: WeeklyBlock[], memberIds: string[], weekday: number, minMinutes = 30, day: Span = ROOM_DAY): Span[] {
  const busy = merge(blocks.filter((b) => b.weekday === weekday && memberIds.includes(b.userId)));
  return subtract([day], busy).filter((s) => s.endMin - s.startMin >= minMinutes);
}

/** Expand weekly blocks into real instants between `from` and `to`, in the household timezone. */
export function expandWeekly(blocks: Omit<WeeklyBlock, "userId">[], from: number, to: number, tz: string) {
  const out: { start: number; end: number }[] = [];
  let day = DateTime.fromMillis(from, { zone: tz }).startOf("day");
  while (day.toMillis() < to) {
    for (const b of blocks) {
      if (b.weekday !== day.weekday) continue;
      const start = day.plus({ minutes: b.startMin }).toMillis(), end = day.plus({ minutes: b.endMin }).toMillis();
      if (end > from && start < to) out.push({ start, end });
    }
    day = day.plus({ days: 1 });
  }
  return out;
}

/** 13:30 -> "1:30 PM" */
export function fmtMin(min: number): string {
  return DateTime.fromObject({ year: 2000, month: 1, day: 1 }).plus({ minutes: min }).toFormat("h:mm a");
}

export function fmtSpan(s: Span): string {
  return `${fmtMin(s.startMin)} to ${fmtMin(s.endMin)}`;
}
