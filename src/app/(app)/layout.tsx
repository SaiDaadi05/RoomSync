import Link from "next/link";
import { requireHousehold } from "@/server/session";
import { unreadCount } from "@/server/notifications";
import { BottomNav, PlannerShortcut, TopNav } from "@/components/nav";
import { Avatar, DemoBanner, Logo } from "@/components/ui";
import { HouseholdSwitcher } from "@/components/household-switcher";
import { TourProvider } from "@/components/tour/tour";
import { getT } from "@/server/i18n";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, household, households } = await requireHousehold();
  const unread = await unreadCount(user.id);
  const t = await getT();
  return (
    <TourProvider autoStart={household.isDemo}>
    <div className="min-h-dvh pb-24 md:pb-10">
      {household.isDemo && <DemoBanner text={t("demo.banner")} />}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 md:px-6">
          <Link href="/home" className="flex items-center gap-2" aria-label={t("nav.appHome")}>
            <Logo />
          </Link>
          {households.length > 1 ? (
            <HouseholdSwitcher current={household.id} households={households.map((h) => ({ id: h.id, name: h.name }))} />
          ) : (
            <Link href="/household" className="min-w-0 truncate font-semibold">{household.name}</Link>
          )}
          <div className="ms-auto flex items-center gap-1">
            <TopNav />
            <PlannerShortcut />
            <Link href="/notifications" className="relative rounded-full p-2 text-ink hover:bg-slate-100" aria-label={unread ? t("nav.notificationsUnread", { count: unread }) : t("nav.notifications")}>
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden><path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0" strokeLinecap="round" strokeLinejoin="round" /></svg>
              {unread > 0 && <span className="absolute end-1 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-peach-500 px-1 text-[10px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>}
            </Link>
            <Link href="/household" aria-label={t("nav.householdSettings")} className="rounded-full p-0.5">
              <Avatar id={user.id} name={user.name} />
            </Link>
          </div>
        </div>
      </header>
      {/* Pages are a comfortable reading width; a page can opt into the full width with data-wide (Home does). */}
      <main className="mx-auto max-w-3xl px-4 py-6 has-[[data-wide]]:max-w-6xl md:px-6">{children}</main>
      <BottomNav />
    </div>
    </TourProvider>
  );
}
