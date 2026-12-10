import { z } from "zod";
import { prisma } from "./db";
import { isLocale } from "@/lib/i18n/config";

export const FEEDBACK_KINDS = ["bug", "idea", "confusing", "translation", "other"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

const input = z.object({
  kind: z.enum(FEEDBACK_KINDS, { errorMap: () => ({ message: "Pick what kind of feedback this is" }) }),
  message: z.string().trim().min(3, "Write a few words first").max(4000, "Keep it under 4,000 characters"),
  page: z.string().trim().max(200).optional().nullable(),
  canReply: z.boolean().default(false),
});

export async function submitFeedback(userId: string, locale: string, raw: unknown) {
  const d = input.parse(raw);
  // Only keep a same-site path, never a full URL with someone's query string.
  const page = d.page && /^\/[\w\-/]*$/.test(d.page) ? d.page : null;
  return prisma.feedback.create({
    data: { userId, kind: d.kind, message: d.message, page, canReply: d.canReply, locale: isLocale(locale) ? locale : "en" },
  });
}

/** People who can read the inbox: emails listed in FEEDBACK_ADMIN_EMAILS (comma-separated). */
export function isFeedbackAdmin(email: string) {
  const list = (process.env.FEEDBACK_ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return list.includes(email.toLowerCase());
}

export async function listFeedback(take = 200) {
  const rows = await prisma.feedback.findMany({
    orderBy: { createdAt: "desc" },
    take,
    include: { user: { select: { name: true, email: true } } },
  });
  // Contact details only when the person said it's fine to reply.
  return rows.map(({ user, ...f }) => ({ ...f, from: f.canReply && user ? `${user.name} <${user.email}>` : null }));
}

export async function setFeedbackStatus(id: string, status: string) {
  if (!["new", "planned", "done", "wont_do"].includes(status)) throw new Error("Unknown status");
  await prisma.feedback.update({ where: { id }, data: { status } });
}
