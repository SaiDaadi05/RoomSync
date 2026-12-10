"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/session";
import { toActionError, type ActionState } from "@/server/action";
import { isFeedbackAdmin, setFeedbackStatus, submitFeedback } from "@/server/feedback";
import { getLocale, getT } from "@/server/i18n";

export async function sendFeedbackAction(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const user = await requireUser();
    await submitFeedback(user.id, await getLocale(), {
      kind: fd.get("kind"),
      message: fd.get("message"),
      page: fd.get("page"),
      canReply: fd.get("canReply") === "on",
    });
    return { ok: true, message: (await getT())("feedback.thanks") };
  } catch (e) {
    return toActionError(e);
  }
}

export async function setFeedbackStatusAction(fd: FormData) {
  const user = await requireUser();
  if (!isFeedbackAdmin(user.email)) return;
  await setFeedbackStatus(String(fd.get("id")), String(fd.get("status")));
  revalidatePath("/feedback/inbox");
}
