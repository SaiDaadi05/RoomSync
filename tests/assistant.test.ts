import { describe, expect, it } from "vitest";
import { makeHousehold } from "./helpers";
import { runAssistant } from "@/server/assistant/run";
import { confirmAction, discardAction, listPendingActions } from "@/server/assistant/actions";
import { TOOL_BY_NAME, loadContext } from "@/server/assistant/tools";
import { addShoppingItem } from "@/server/shopping";
import { computeBalances } from "@/server/expenses";
import { prisma } from "@/server/db";
import { explainWeekPlan } from "@/server/assistant/explain";
import { createTask } from "@/server/tasks";
import { DateTime } from "luxon";

type Block = { type: "text"; text: string } | { type: "tool_use"; id: string; name: string; input: unknown };

/** A scripted stand-in for the Messages API: returns the given responses in order. */
function fakeClient(script: ((req: { messages: unknown[] }) => { stop_reason: string; content: Block[] })[]) {
  const calls: { messages: unknown[]; tools: { name: string }[] }[] = [];
  return {
    calls,
    client: {
      beta: {
        messages: {
          create: (async (req: { messages: unknown[]; tools: { name: string }[] }) => {
            calls.push(JSON.parse(JSON.stringify(req)));
            const step = script[calls.length - 1];
            if (!step) throw new Error("unexpected extra call");
            return step(req);
          }) as never,
        },
      },
    },
  };
}

describe("assistant", () => {
  it("drafts a cross-area request and changes nothing until confirmed", async () => {
    const { household, owner, members: [, mate] } = await makeHousehold(1);
    const item = await addShoppingItem(owner.id, household.id, { name: "Paper towels" });
    const fake = fakeClient([
      () => ({ stop_reason: "tool_use", content: [{ type: "tool_use", id: "t1", name: "shopping_list", input: {} }] }),
      () => ({
        stop_reason: "tool_use",
        content: [
          { type: "tool_use", id: "t2", name: "shopping_draft_mark_bought", input: { item_ids: [item.id] } },
          { type: "tool_use", id: "t3", name: "expenses_draft_expense", input: { description: "Paper towels", amount_cents: 801, paid_by: owner.id, split_between: [owner.id, mate.id], category: "household supplies", date: "2031-01-05" } },
        ],
      }),
      () => ({ stop_reason: "end_turn", content: [{ type: "text", text: "Drafted both. Tap Confirm." }] }),
    ]);
    const r = await runAssistant(owner.id, household.id, "I bought the paper towels for $8.01, split it", [], { client: fake.client });
    expect(r.reply).toBe("Drafted both. Tap Confirm.");
    expect(r.drafts.map((d) => d.kind)).toEqual(["mark_bought", "add_expense"]);
    expect(r.drafts[1].summary).toContain("$4.01");
    expect(r.drafts[1].summary).toContain("$4.00");
    // Every tool area was offered, and read results were fed back.
    expect(fake.calls[0].tools.map((t) => t.name)).toContain("chores_draft_task");
    expect(JSON.stringify(fake.calls[1].messages)).toContain("Paper towels");

    // Nothing changed yet.
    expect((await prisma.shoppingItem.findUniqueOrThrow({ where: { id: item.id } })).status).not.toBe("PURCHASED");
    expect(await prisma.expense.count({ where: { householdId: household.id } })).toBe(0);

    // The roommate can't confirm someone else's draft.
    await expect(confirmAction(mate.id, r.drafts[1].id)).rejects.toThrow(/person who asked/);

    for (const d of r.drafts) await confirmAction(owner.id, d.id);
    expect((await prisma.shoppingItem.findUniqueOrThrow({ where: { id: item.id } })).status).toBe("PURCHASED");
    const { balances } = await computeBalances(owner.id, household.id);
    expect(balances.find((b) => b.userId === owner.id)?.cents).toBe(400);
    // Confirming twice does nothing.
    await expect(confirmAction(owner.id, r.drafts[1].id)).rejects.toThrow(/already handled/);
    expect(await prisma.expense.count({ where: { householdId: household.id } })).toBe(1);
  });

  it("rejects drafts that name people outside the household and reports it to the model", async () => {
    const { household, owner } = await makeHousehold(1);
    const outsider = await makeHousehold(0);
    const fake = fakeClient([
      () => ({ stop_reason: "tool_use", content: [{ type: "tool_use", id: "t1", name: "expenses_draft_settlement", input: { from_user: owner.id, to_user: outsider.owner.id, amount_cents: 500, note: "" } }] }),
      (req) => {
        const last = JSON.stringify(req.messages[req.messages.length - 1]);
        expect(last).toContain('"is_error":true');
        return { stop_reason: "end_turn", content: [{ type: "text", text: "They aren't in your household." }] };
      },
    ]);
    const r = await runAssistant(owner.id, household.id, "I paid Pat back $5", [], { client: fake.client });
    expect(r.drafts).toHaveLength(0);
    expect(await prisma.assistantAction.count({ where: { householdId: household.id } })).toBe(0);
  });

  it("read tools never expose another household's data", async () => {
    const a = await makeHousehold(1);
    const b = await makeHousehold(1);
    await addShoppingItem(b.owner.id, b.household.id, { name: "Secret snacks" });
    const ctx = await loadContext(a.owner.id, a.household.id);
    expect(await TOOL_BY_NAME.get("shopping_list")!.run(ctx, {})).not.toContain("Secret snacks");
    await expect(loadContext(a.owner.id, b.household.id)).rejects.toThrow(/not a member/);
    // An item id from another household can't be drafted.
    const theirItem = await prisma.shoppingItem.findFirstOrThrow({ where: { householdId: b.household.id } });
    await expect(TOOL_BY_NAME.get("shopping_draft_mark_bought")!.run(ctx, { item_ids: [theirItem.id] })).rejects.toThrow(/not found/);
  });

  it("drafts a weekly chore and discards cleanly", async () => {
    const { household, owner, members: [, mate] } = await makeHousehold(1);
    const ctx = await loadContext(owner.id, household.id);
    const out = await TOOL_BY_NAME.get("chores_draft_task")!.run(ctx, {
      title: "Take out trash", due_date: "2031-03-03", due_time: "19:00", assignee: mate.id, estimated_minutes: 10, repeat: "weekly", weekdays: [1, 4],
    });
    expect(out).toContain("every Mon/Thu at 19:00");
    const [draft] = await listPendingActions(owner.id, household.id);
    await discardAction(owner.id, draft.id);
    await expect(confirmAction(owner.id, draft.id)).rejects.toThrow(/already handled/);
    expect(await prisma.taskDefinition.count({ where: { householdId: household.id } })).toBe(0);

    await TOOL_BY_NAME.get("chores_draft_task")!.run(ctx, { title: "Water plants", due_date: "2031-03-03", due_time: "09:00", assignee: "", estimated_minutes: 5, repeat: "none", weekdays: [] });
    const [d2] = await listPendingActions(owner.id, household.id);
    const done = await confirmAction(owner.id, d2.id);
    expect(done.resultLink).toMatch(/^\/tasks\//);
  });

  it("handles a refusal without drafting anything", async () => {
    const { household, owner } = await makeHousehold(0);
    const fake = fakeClient([() => ({ stop_reason: "refusal", content: [] })]);
    const r = await runAssistant(owner.id, household.id, "something", [], { client: fake.client });
    expect(r.reply).toMatch(/can't help/);
    expect(r.drafts).toHaveLength(0);
  });

  it("sends a receipt photo to the model and drafts one itemized expense that marks list items bought", async () => {
    const { household, owner, members: [, mate] } = await makeHousehold(1);
    const milk = await addShoppingItem(owner.id, household.id, { name: "Milk" });
    const fake = fakeClient([
      () => ({ stop_reason: "tool_use", content: [{ type: "tool_use", id: "t1", name: "shopping_list", input: {} }] }),
      () => ({
        stop_reason: "tool_use",
        content: [{
          type: "tool_use", id: "t2", name: "expenses_draft_receipt", input: {
            store: "Corner Market", date: "2031-02-01", total_cents: 1100, paid_by: owner.id, category: "groceries",
            lines: [
              { name: "Milk", amount_cents: 400, shared_by: [owner.id, mate.id], shopping_item_id: milk.id },
              { name: "Shampoo", amount_cents: 600, shared_by: [mate.id], shopping_item_id: null },
            ],
          },
        }],
      }),
      () => ({ stop_reason: "end_turn", content: [{ type: "text", text: "Drafted the receipt." }] }),
    ]);
    const r = await runAssistant(owner.id, household.id, "the shampoo is Sam's", [], { client: fake.client, image: { mediaType: "image/jpeg", base64: "aGVsbG8=" } });
    // The photo went to the model as an image block alongside the note.
    const first = JSON.stringify(fake.calls[0].messages);
    expect(first).toContain('"type":"image"');
    expect(first).toContain("aGVsbG8=");
    expect(r.drafts).toHaveLength(1);
    expect(r.drafts[0].summary).toContain("Tax and fees $1.00");
    expect(r.drafts[0].summary).toContain("Marks bought on the list: Milk");
    // Nothing saved, nothing marked, until confirm.
    expect(await prisma.expense.count({ where: { householdId: household.id } })).toBe(0);
    expect((await prisma.shoppingItem.findUniqueOrThrow({ where: { id: milk.id } })).status).not.toBe("PURCHASED");

    await confirmAction(owner.id, r.drafts[0].id);
    const e = await prisma.expense.findFirstOrThrow({ where: { householdId: household.id }, include: { splits: true } });
    expect(e.splitMethod).toBe("ITEMIZED");
    // Milk 2.00 each; shampoo 6.00 to mate; $1 tax shared 2:8 → owner 2.20, mate 8.80.
    expect(e.splits.find((s) => s.userId === owner.id)?.amountCents).toBe(220);
    expect(e.splits.find((s) => s.userId === mate.id)?.amountCents).toBe(880);
    expect((await prisma.shoppingItem.findUniqueOrThrow({ where: { id: milk.id } })).status).toBe("PURCHASED");
  });

  it("rejects receipt drafts whose lines exceed the total or that use another household's list item", async () => {
    const a = await makeHousehold(0);
    const b = await makeHousehold(0);
    const theirs = await addShoppingItem(b.owner.id, b.household.id, { name: "Eggs" });
    const ctx = await loadContext(a.owner.id, a.household.id);
    const base = { store: "Shop", date: "2031-02-01", paid_by: a.owner.id, category: "groceries" };
    await expect(TOOL_BY_NAME.get("expenses_draft_receipt")!.run(ctx, { ...base, total_cents: 100, lines: [{ name: "Eggs", amount_cents: 500, shared_by: [a.owner.id], shopping_item_id: null }] })).rejects.toThrow(/more than the total/);
    await expect(TOOL_BY_NAME.get("expenses_draft_receipt")!.run(ctx, { ...base, total_cents: 500, lines: [{ name: "Eggs", amount_cents: 500, shared_by: [a.owner.id], shopping_item_id: theirs.id }] })).rejects.toThrow(/not found/);
  });

  it("rejects a photo that isn't an image", async () => {
    const { household, owner } = await makeHousehold(0);
    const fake = fakeClient([]);
    await expect(runAssistant(owner.id, household.id, "", [], { client: fake.client, image: { mediaType: "application/pdf" as never, base64: "aGVsbG8=" } })).rejects.toThrow(/JPEG, PNG or WebP/);
    expect(fake.calls).toHaveLength(0);
  });

  it("explains planner picks from the planner's facts and ignores ids it wasn't given", async () => {
    const { household, owner, members: [, mate] } = await makeHousehold(1);
    const day = DateTime.now().setZone("America/New_York").plus({ days: 1 }).toISODate()!;
    await createTask(owner.id, household.id, { title: "Clean fridge", startsOn: day, dueTime: "21:00", estimatedMinutes: 30, assignmentMode: "FIXED", assigneeId: mate.id });
    let sent = "";
    const client = {
      beta: {
        messages: {
          create: (async (req: { messages: { content: string }[]; output_config: unknown }) => {
            sent = req.messages[0].content;
            expect(JSON.stringify(req.output_config)).toContain("json_schema");
            const facts = JSON.parse(sent.slice(sent.indexOf("{")));
            const lines = facts.suggestions.map((s: { id: string; person: string }) => ({ id: s.id, line: `${s.person} has time before it's due.` }));
            lines.push({ id: "someone-elses-id", line: "ignore me" });
            return { stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ lines }) }] };
          }) as never,
        },
      },
    };
    let out: Record<string, string> = {};
    for (const week of [0, 1]) {
      out = await explainWeekPlan(owner.id, household.id, week, { client });
      if (Object.keys(out).length) break;
    }
    expect(sent).toContain("Clean fridge");
    expect(sent).toContain("planner_reason");
    expect(Object.values(out)).toHaveLength(1);
    expect(Object.values(out)[0]).toMatch(/has time before it's due/);
    expect(out["someone-elses-id"]).toBeUndefined();
    // Not a member: no explanation.
    const other = await makeHousehold(0);
    await expect(explainWeekPlan(other.owner.id, household.id, 0, { client })).rejects.toThrow(/not a member/);
  });
});

describe("assistant language", () => {
  it("asks the model to answer in the person's app language", async () => {
    const { household, owner } = await makeHousehold(0);
    const fake = fakeClient([() => ({ stop_reason: "end_turn", content: [{ type: "text", text: "¿Cuánto costó?" }] })]);
    const r = await runAssistant(owner.id, household.id, "divide la pizza", [], { client: fake.client, locale: "es" });
    expect(r.reply).toBe("¿Cuánto costó?");
    const system = JSON.stringify((fake.calls[0] as unknown as { system: unknown }).system);
    expect(system).toContain("Reply in Spanish");
  });
});
