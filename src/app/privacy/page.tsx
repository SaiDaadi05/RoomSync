import Link from "next/link";
import { Bullets, Part, PublicPage } from "@/components/legal/public-page";

export const metadata = {
  title: "Privacy policy",
  description: "What RoomSync collects, who processes it, and how to delete it.",
};

// Keep in step with docs/PRIVACY.md.
export default function PrivacyPage() {
  return (
    <PublicPage kicker="RoomSync" title="Privacy policy" updated="December 10, 2026">
      <p>
        RoomSync is a student project for sharing chores, a shopping list and costs with roommates. It collects only what that needs.
        It has no ads, no tracking scripts, and it doesn&apos;t sell or share your data for marketing.
      </p>

      <Part title="What we keep">
        <Bullets items={[
          "Your account: name, email, a hashed password (never the password itself), timezone, preferred hours, and notification settings.",
          "What your household adds: chores and their history, the shopping list, expenses, splits, settle-ups, recurring bills, and receipt files you upload to an expense.",
          "Optional extras you choose to add: Venmo, PayPal or Cash App handles (shown to your roommates), free-time windows, push notification subscriptions, and a calendar link or Google Calendar connection. From Google we read only busy and free times, and its tokens are stored encrypted.",
          "Security records: login sessions, recent failed login attempts by email (to slow down password guessing), and password reset requests.",
          "AI drafts: a short summary of each change the AI proposed, until it's confirmed, discarded or your account is deleted.",
          "Feedback you send: the message, the page you sent it from and your language. Your name and email are attached only if you tick \"you can reply to me\".",
          "Your language choice, in a cookie on your device.",
        ]} />
        <p>Your roommates see what you add to a shared household. People outside your household can&apos;t see any of it.</p>
      </Part>

      <Part title="Who processes it">
        <Bullets items={[
          "Vercel hosts the app and stores uploaded receipt files.",
          "Neon hosts the database.",
          <>Anthropic processes the text, receipt photos and household details sent to the AI features, only when you use them. See <Link href="/ai" className="underline underline-offset-2">AI limitations and ethics</Link> for exactly what is sent.</>,
          "Google, only if you connect Google Calendar.",
          "An email provider, only if email reminders or password resets are turned on.",
          "Your browser's speech service, only when you tap the microphone. RoomSync never receives the audio, only the text that lands in the box. Chrome and Edge send the audio to Google or Microsoft to turn it into text; Safari may do it on your device or send it to Apple.",
        ]} />
      </Part>

      <Part title="Your choices">
        <Bullets items={[
          "Don't use the AI features and nothing goes to Anthropic. Everything else works without them.",
          "Disconnect Google Calendar, turn off push, or reset your calendar link at any time in Settings.",
          "Move out of a household when you leave. Your past expenses stay in that household's books so balances remain correct, shown as “Former roommate”.",
          "Skip the microphone and type instead. Voice input is optional.",
          "Delete your account from Settings. It removes your profile, sessions, devices, calendars, availability, notifications and AI drafts, and unlinks your name from any feedback you sent.",
        ]} />
      </Part>

      <Part title="Demo houses">
        <p>&ldquo;Open the demo house&rdquo; creates a throwaway household with made-up roommates. Demo houses and their data are deleted after 48 hours.</p>
      </Part>

      <Part title="Contact">
        <p>
          Questions or a deletion request: open an issue on the <a className="underline underline-offset-2" href="https://github.com/SaiDaadi05/RoomSync/issues">RoomSync GitHub page</a>.
          If this policy changes, the date at the top changes too.
        </p>
      </Part>
    </PublicPage>
  );
}
