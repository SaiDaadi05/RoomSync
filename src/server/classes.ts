import { z } from "zod";
import { prisma } from "./db";
import { activeMembers, requireMember } from "./access";
import { invalid, notFound } from "./errors";

const classSchema = z.object({
  label: z.string().trim().min(1, "Name the class").max(60),
  weekdays: z.array(z.number().int().min(1).max(7)).min(1, "Pick at least one day"),
  startMin: z.number().int().min(0).max(1439),
  endMin: z.number().int().min(1).max(1440),
}).refine((v) => v.endMin > v.startMin, { message: "The class has to end after it starts" });

/** Everyone's classes in this household. Members only; roommates see each other's so they can plan around them. */
export async function listClasses(viewerId: string, householdId: string) {
  await requireMember(viewerId, householdId);
  const ids = (await activeMembers(householdId)).map((m) => m.id);
  return prisma.classBlock.findMany({
    where: { householdId, userId: { in: ids } },
    orderBy: [{ weekday: "asc" }, { startMin: "asc" }],
  });
}

/** Add one of your own classes, on one or more weekdays. */
export async function addClass(viewerId: string, householdId: string, input: unknown) {
  await requireMember(viewerId, householdId);
  const c = classSchema.parse(input);
  const days = [...new Set(c.weekdays)];
  const clash = await prisma.classBlock.findFirst({
    where: { householdId, userId: viewerId, weekday: { in: days }, startMin: { lt: c.endMin }, endMin: { gt: c.startMin } },
  });
  if (clash) throw invalid(`That overlaps ${clash.label}`);
  await prisma.classBlock.createMany({
    data: days.map((weekday) => ({ householdId, userId: viewerId, label: c.label, weekday, startMin: c.startMin, endMin: c.endMin })),
  });
  return days.length;
}

/** Only the person whose class it is can remove it. */
export async function deleteClass(viewerId: string, id: string) {
  const res = await prisma.classBlock.deleteMany({ where: { id, userId: viewerId } });
  if (!res.count) throw notFound("Class");
}
