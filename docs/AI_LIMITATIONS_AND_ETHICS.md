# AI limitations and ethics

Last updated December 10, 2026. Shown in the app at `/ai` (keep the two in step).

RoomSync uses Claude (Anthropic, model `claude-opus-5-5` at low effort, set by `ASSISTANT_MODEL`) for three things. Everything else works the same with AI off (no `ANTHROPIC_API_KEY`).

## What the AI does

- **Quick add in plain words** (Home). "split the $12 pizza with Sam" or "trash every Tuesday, Jordan" becomes drafts: a cost, shopping items, or a chore.
- **Receipt photos** (camera button in the same box). Claude reads the lines, matches them to the shopping list, and drafts one itemized split. Matched list items are marked bought on confirm.
- **Planner explanations.** One sentence on why the planner picked each person and time. The planner is ordinary code (`src/lib/scheduling.ts`); Claude only explains.

Code: `src/server/assistant/` (`run.ts` loop, `tools.ts` read/draft tools, `actions.ts` confirm, `explain.ts` planner lines), `src/components/ai-quick-add.tsx`.

## A person confirms every change

- The model can only create drafts (`AssistantAction`). Each draft shows the exact change, with Confirm and Discard.
- Only the person who asked can confirm, once, within 24 hours.
- Confirming runs the normal service functions, so membership checks, integer-cents money and exact split totals still apply. Split math is RoomSync code, not the model.
- Planner explanations change nothing. Moves need the people involved to accept.

## What data the AI sees

Sent to Anthropic's API only when the user asks:

- The message and up to six earlier messages from the same quick-add thread.
- Household first names and member ids, timezone, today's date.
- What it looks up: open shopping list, recent expenses and balances, open chores, this week's workload.
- Receipts: the photo, shrunk on the device to 1,600 px on the long side. RoomSync does not store it.
- Planner: suggested chores, times, deadlines, the planner's reasons, minutes of chores per person.

Never sent: passwords, emails, calendar event details, tokens, other households' data. Every lookup re-checks membership.

Anthropic deletes API inputs and outputs within 30 days by default ([privacy center](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-commercial-api-data)); its commercial terms don't allow training on API content. RoomSync keeps draft summaries and payloads, deleted with the account.

## When the model is wrong

- Misread receipt, price or name: every line and amount is shown before saving; discard or edit afterwards.
- Unreadable receipt lines are left out, not guessed; the total covers them and the remainder is shared in proportion. Lines can never exceed the total (server check).
- Wrong list match: matched lines are labelled "on the list" in the draft.
- Ambiguous names: the model is told to ask; it can only use household members.
- API down, busy or refusal: a plain message, nothing changes. Manual forms always work.
- Explanations can sound too certain: the planner's factual reason is always shown under them.

## Misuse and limits

| Risk | Mitigation |
|---|---|
| Roommate inflates what others owe | Same expense rules as manual entry; itemized lines visible to the house; expenses editable |
| Prompt injection via item names, chore titles, receipt text | Treated as data in the prompt; model can only draft; only the asker confirms |
| Cross-household data access | Server-side membership checks on every tool and draft; tested in `tests/assistant.test.ts` |
| Cost abuse | 20 requests / 10 min per user (per server instance), 2,000-char messages, 4 MB photos, 6 tool rounds; set a monthly spend limit on the key in the Anthropic Console |
| Sensitive info in photos | Photos aren't stored, but go to Anthropic; users are told to crop |
| Unfair chore assignment | AI never assigns; a fixed rule does, and reassignment needs consent |

## Cost per household (estimate)

List price for `claude-opus-5-5`: $4 / M input, $20 / M output.

| Action | About | Each |
|---|---|---|
| Quick add | 2 calls, ~8k in, ~600 out | ~$0.04 |
| Receipt | 3 calls, ~18k in (photo ~2.5k), ~1.5k out | ~$0.10 |
| Planner explanation | 1 call, ~1.5k in, ~600 out | ~$0.02 |

Three roommates, ~2 quick adds a day, 2 receipts a week, weekly planning: about **$3/month**; light use about $1. These are estimates from prompt sizes. Each call logs `ai-usage feature=… in=… out=…` so real numbers can replace them. `claude-haiku-5-5` would be ~40x cheaper but needs receipt-accuracy testing first.

## Known limits

- English only.
- Handwritten or very long receipts are less reliable.
- The rate limit is per server instance (a guardrail, not a hard cap); the Console spend limit is the hard cap.
- No memory across quick-add threads.
