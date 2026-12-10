import Link from "next/link";
import { requireHousehold } from "@/server/session";
import { pilotStats, pilotSummaryText } from "@/server/pilot";
import { PageHeader, Section } from "@/components/ui";
import { CopyButton } from "@/components/copy-button";

export const metadata = { title: "Pilot summary" };

const RANGES = [
  { key: "7", label: "Last 7 days", days: 7 },
  { key: "14", label: "Last 14 days", days: 14 },
  { key: "all", label: "Since the house started", days: null },
] as const;

export default async function PilotPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const { range } = await searchParams;
  const picked = RANGES.find((r) => r.key === range) ?? RANGES[0];
  const { user, household } = await requireHousehold();
  const s = await pilotStats(user.id, household.id, picked.days);
  const text = pilotSummaryText(s);

  return (
    <>
      <PageHeader title="Pilot summary" subtitle="For roommates taking part in the RoomSync pilot study." />

      <nav className="mb-5 flex flex-wrap gap-4 text-sm font-medium" aria-label="Choose period">
        {RANGES.map((r) => (
          <Link key={r.key} href={`/pilot?range=${r.key}`} aria-current={r.key === picked.key ? "page" : undefined}
            className={r.key === picked.key ? "text-ink underline underline-offset-4" : "text-brand-700"}>
            {r.label}
          </Link>
        ))}
      </nav>

      <Section title="What you'd share">
        <div className="card space-y-3 p-4">
          <pre className="whitespace-pre-wrap font-mono text-[13px] leading-relaxed text-ink">{text}</pre>
          <div className="flex items-center gap-3">
            <CopyButton text={text} label="Copy" />
            <span className="text-xs text-muted">Paste it into the pilot survey if you want to.</span>
          </div>
        </div>
      </Section>

      <Section title="What this is">
        <div className="card space-y-2 p-4 text-sm">
          <p>These are counts worked out from what your house already has in RoomSync. Nothing on this page is tracked or sent anywhere. It only leaves the app if you copy it yourself.</p>
          <p>It leaves out names, emails, chore and item names, money amounts, notes and receipts. The fairness line shows the largest share of chore time with no name attached.</p>
          <p>The pilot code is the same each time for your house, so your before and after surveys can be matched without your name. It can&apos;t be turned back into your house.</p>
        </div>
      </Section>
    </>
  );
}
