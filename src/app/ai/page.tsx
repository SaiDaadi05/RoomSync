import Link from "next/link";
import { ASSISTANT_MODEL } from "@/server/assistant/run";
import { Bullets, Part, PublicPage } from "@/components/legal/public-page";

export const metadata = {
  title: "AI limitations and ethics",
  description: "What RoomSync's AI features see, what they can and can't do, what happens when they're wrong, and what they cost.",
};

// Keep in step with docs/AI_LIMITATIONS_AND_ETHICS.md.
export default function AiEthicsPage() {
  return (
    <PublicPage kicker="RoomSync and AI" title="AI limitations and ethics" updated="December 10, 2026">
      <p>
        RoomSync uses Claude, a model made by Anthropic, for three things. This page says what it sees, what it can and can&apos;t do,
        what happens when it gets something wrong, how misuse is limited, and what it costs. Everything else in RoomSync (chores,
        the shopping list, money, the planner) works the same with AI turned off.
      </p>

      <Part title="What the AI does">
        <Bullets items={[
          <><b>Quick add in plain words.</b> Type &ldquo;split the $12 pizza with Sam&rdquo; or &ldquo;trash every Tuesday, Jordan&rdquo; on Home. Claude turns it into drafts: a cost, shopping items, or a chore.</>,
          <><b>Receipt photos.</b> Snap a receipt. Claude reads the lines, matches them to your shopping list, and drafts one itemized split. Matched list items are marked bought when you confirm.</>,
          <><b>Planner explanations.</b> When the planner suggests who does a chore and when, Claude writes one sentence on why. The planner itself is ordinary code; Claude only explains its choice.</>,
        ]} />
      </Part>

      <Part title="A person confirms every change">
        <p>
          The AI can&apos;t save anything. It can only create drafts. Each draft shows exactly what would happen (amounts, who pays what,
          which list items get marked bought) with Confirm and Discard buttons. Only the person who asked can confirm, a draft can be
          confirmed once, and drafts expire after 24 hours.
        </p>
        <p>
          Confirming runs the same server code as doing it by hand, so the usual checks still apply: everyone named must be in your
          household, money is whole cents, and splits must add up exactly to the total. The math is done by RoomSync, not by the model.
        </p>
        <p>
          Planner explanations change nothing. Suggestions are made by a fixed scheduling rule (free time, deadlines, recent workload), and a
          chore only moves when the people involved accept it.
        </p>
      </Part>

      <Part title="What data the AI sees">
        <p>Only what the request needs, sent to Anthropic&apos;s API at the moment you ask:</p>
        <Bullets items={[
          "Your message, and up to the last six messages of the same quick-add conversation.",
          "Your household's first names and member ids, its timezone, and today's date.",
          "Whatever it looks up to answer: the open shopping list, recent expenses and balances, open chores, and this week's workload.",
          "For a receipt: the photo, shrunk on your phone to 1,600 pixels on its longest side. RoomSync does not store the photo.",
          "For a planner explanation: the suggested chores, times, deadlines, the planner's reasons, and each person's minutes of chores.",
        ]} />
        <p>
          It never sees passwords, email addresses, calendar event details, push or calendar tokens, or anything from another household.
          Every lookup re-checks that you belong to the household.
        </p>
        <p>
          Anthropic says it deletes API inputs and outputs within 30 days by default (
          <a className="underline underline-offset-2" href="https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-commercial-api-data">Anthropic privacy center</a>),
          and its commercial terms don&apos;t allow training models on API content. RoomSync keeps the drafts (a one-line summary and the
          proposed change) so you can confirm them, and deletes them with your account.
        </p>
      </Part>

      <Part title="When the model is wrong">
        <Bullets items={[
          "It can misread a blurry receipt, a price or a name. You'll see every line and amount before anything is saved; discard the draft or fix the expense afterwards like any other.",
          "On a receipt, it's told to leave out lines it can't read instead of guessing. The total still covers them, and the leftover is shared in proportion. The lines can never add up to more than the total.",
          "It can match a receipt line to the wrong list item. Matches are marked “on the list” in the draft so you can check them.",
          "It can pick the wrong person when a name is ambiguous. It's told to ask instead, and it can only use people in your household.",
          "If the AI is down, busy or refuses, you get a plain message and nothing changes. The old quick add and every manual form still work.",
          "Planner explanations can sound more certain than they are. The planner's own factual reason is always shown underneath.",
        ]} />
      </Part>

      <Part title="Misuse, and how it's limited">
        <Bullets items={[
          <><b>A roommate inflating what others owe.</b> AI drafts go through the same expense rules as manual ones, everyone in the house sees the itemized lines and who paid, and any expense can be edited. AI doesn&apos;t make this easier than typing a number by hand.</>,
          <><b>Instructions hidden in text.</b> Item names, chore titles and receipt text are treated as data, not instructions. Even if the model were fooled, it can only draft, and only the person who asked can confirm.</>,
          <><b>Seeing another household&apos;s data.</b> Every lookup and every draft checks membership on the server. This is covered by automated tests.</>,
          <><b>Running up the bill.</b> Each person gets at most 20 AI requests per 10 minutes, a message is capped at 2,000 characters, a photo at 4 MB, and one request at 6 lookup rounds. The API key should also have a monthly spend limit set in the Anthropic Console.</>,
          <><b>Sensitive things in photos.</b> A receipt can show part of a card number. Photos aren&apos;t stored by RoomSync, but they are sent to Anthropic, so crop out anything you don&apos;t want to share.</>,
          <><b>Fairness.</b> The AI never decides who does a chore. That&apos;s a fixed rule based on free time and recent workload, and anything that reassigns someone needs their yes.</>,
        ]} />
      </Part>

      <Part title="What it costs">
        <p>
          RoomSync uses <code>{ASSISTANT_MODEL}</code> at low effort. At Anthropic&apos;s list price ($4 per million input tokens and $20 per million output tokens), our estimates are:
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead><tr className="border-b border-slate-300"><th className="py-2 pe-4">Action</th><th className="py-2 pe-4">About</th><th className="py-2">Cost each</th></tr></thead>
            <tbody>
              <tr className="border-b border-slate-200"><td className="py-2 pe-4">Quick add</td><td className="py-2 pe-4">2 model calls, ~8,000 tokens in, ~600 out</td><td className="py-2">~4¢</td></tr>
              <tr className="border-b border-slate-200"><td className="py-2 pe-4">Receipt photo</td><td className="py-2 pe-4">3 calls, ~18,000 in (the photo is ~2,500), ~1,500 out</td><td className="py-2">~10¢</td></tr>
              <tr><td className="py-2 pe-4">Planner explanation</td><td className="py-2 pe-4">1 call, ~1,500 in, ~600 out</td><td className="py-2">~2¢</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          A household of three that uses quick add about twice a day, scans two receipts a week and plans weekly comes to roughly
          <b> $3 a month</b>; light use is closer to $1. These are estimates from the size of the prompts, not measured bills: every call
          logs its token counts so real numbers can replace them. Switching to Anthropic&apos;s smallest current model would cost about
          40 times less, at some risk to receipt accuracy, so it would need testing first.
        </p>
      </Part>

      <Part title="Known limits">
        <Bullets items={[
          "English only for now.",
          "Handwritten or very long receipts are read less reliably.",
          "The request limit is kept per server instance, so it's a guardrail, not a hard cap. The Console spend limit is the hard cap.",
          "The AI doesn't remember past conversations. Each quick-add thread starts fresh after you clear it or reload.",
        ]} />
        <p>Questions or a problem with an AI draft? Open an issue on the <a className="underline underline-offset-2" href="https://github.com/SaiDaadi05/RoomSync/issues">RoomSync GitHub page</a>. See also the <Link href="/privacy" className="underline underline-offset-2">privacy policy</Link>.</p>
      </Part>
    </PublicPage>
  );
}
