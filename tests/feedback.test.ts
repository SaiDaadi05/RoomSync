import { describe, expect, it } from "vitest";
import { makeUser } from "./helpers";
import { isFeedbackAdmin, listFeedback, submitFeedback } from "@/server/feedback";
import { deleteAccount } from "@/server/account";
import { prisma } from "@/server/db";

describe("feedback", () => {
  it("saves feedback and only shows contact details when the person allowed a reply", async () => {
    const a = await makeUser("Ana");
    const b = await makeUser("Ben");
    await submitFeedback(a.id, "es", { kind: "translation", message: "“Tareas” should be “Quehaceres”", page: "/home", canReply: true });
    await submitFeedback(b.id, "xx", { kind: "bug", message: "The Add button did nothing", page: "https://evil.example/?q=1", canReply: false });
    const rows = await listFeedback();
    const fromA = rows.find((r) => r.kind === "translation")!;
    const fromB = rows.find((r) => r.kind === "bug")!;
    expect(fromA.from).toContain(a.email);
    expect(fromA.locale).toBe("es");
    expect(fromB.from).toBeNull();
    expect(fromB.page).toBeNull(); // only same-site paths are kept
    expect(fromB.locale).toBe("en");
  });

  it("rejects empty or unknown feedback", async () => {
    const a = await makeUser();
    await expect(submitFeedback(a.id, "en", { kind: "bug", message: " " })).rejects.toThrow();
    await expect(submitFeedback(a.id, "en", { kind: "rant", message: "hello there" })).rejects.toThrow();
  });

  it("unlinks feedback when the account is deleted", async () => {
    const a = await makeUser();
    await submitFeedback(a.id, "en", { kind: "idea", message: "Dark mode please", canReply: true });
    await deleteAccount(a.id, "password123");
    const [row] = await prisma.feedback.findMany();
    expect(row!.userId).toBeNull();
    expect(row!.canReply).toBe(false);
  });

  it("limits the inbox to listed emails", () => {
    process.env.FEEDBACK_ADMIN_EMAILS = "Team@Example.com, other@example.com";
    expect(isFeedbackAdmin("team@example.com")).toBe(true);
    expect(isFeedbackAdmin("someone@example.com")).toBe(false);
    delete process.env.FEEDBACK_ADMIN_EMAILS;
    expect(isFeedbackAdmin("team@example.com")).toBe(false);
  });
});
