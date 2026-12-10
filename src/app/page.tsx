import { Logo } from "@/components/ui";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/session";
import { demoEnabled } from "@/server/demo";
import { startDemoAction } from "@/app/actions/demo";
import { CategoryIcon } from "@/components/task-row";
import { SubmitButton } from "@/components/forms";
import { getT, localeIsChosen } from "@/server/i18n";
import { LanguagePicker } from "@/components/language-picker";
import type { T } from "@/lib/i18n/translate";

const FEATURES = [
  ["cleaning", "landing.f1t", "landing.f1b"],
  ["bills", "landing.f2t", "landing.f2b"],
  ["errands", "landing.f3t", "landing.f3b"],
  ["groceries", "landing.f4t", "landing.f4b"],
  ["kitchen", "landing.f5t", "landing.f5b"],
  ["trash", "landing.f6t", "landing.f6b"],
] as const;

export default async function Landing() {
  if (await getCurrentUser()) redirect("/home");
  const [t, langChosen] = await Promise.all([getT(), localeIsChosen()]);
  return (
    <main>
      {/* Hero */}
      <section className="border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-5 pb-14 pt-6 md:px-8 md:pb-20">
          <nav className="flex items-center gap-2.5">
            <Logo className="h-9 w-9" />
            <span className="text-xl font-bold text-peach-400">RoomSync</span>
            <Link href="/how-it-works" className="ms-auto rounded-full px-4 py-2 text-sm font-semibold hover:bg-slate-100">{t("landing.howItWorks")}</Link>
            <Link href="/login" className="rounded-full px-4 py-2 text-sm font-semibold hover:bg-slate-100">{t("auth.login")}</Link>
          </nav>
          <div className="mt-10 grid items-center gap-12 md:mt-16 md:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="text-sm font-semibold text-muted">{t("landing.kicker")}</p>
              <h1 className="mt-3 text-[2.5rem] font-bold leading-[1.05] tracking-tight md:text-6xl">
                {t("landing.h1a")}<br /><span className="text-peach-400">{t("landing.h1b")}</span>
              </h1>
              <p className="mt-5 max-w-lg text-lg text-muted">{t("landing.lead")}</p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/signup" className="btn-peach px-6 text-base">{t("landing.cta")}</Link>
                <Link href="/how-it-works" className="btn-secondary px-5 text-base">{t("landing.seeHow")}</Link>
              </div>
              {demoEnabled() && (
                <form action={startDemoAction} className="mt-3 text-sm text-muted">
                  {t("landing.demoAsk")}{" "}
                  <SubmitButton className="font-semibold text-ink underline underline-offset-2" pendingText={t("demo.settingUp")}>{t("demo.open")}</SubmitButton>
                </form>
              )}
            </div>
            <PhonePreview t={t} />
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-5 py-16 md:px-8">
        <h2 className="max-w-2xl text-3xl font-bold leading-tight md:text-4xl">{t("landing.featuresTitle")}</h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([cat, title, body]) => (
            <li key={title} className="card p-5">
              <CategoryIcon category={cat} className="h-12 w-12" />
              <p className="mt-4 text-lg font-semibold">{t(title)}</p>
              <p className="mt-1 text-[15px] text-muted">{t(body)}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-5 pb-16 md:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          {([
            ["landing.s1t", "landing.s1b"],
            ["landing.s2t", "landing.s2b"],
            ["landing.s3t", "landing.s3b"],
          ] as const).map(([title, body], i) => (
            <div key={title} className="flex gap-4 border-t border-slate-300 pt-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink text-lg font-semibold">{i + 1}</span>
              <div><p className="font-semibold">{t(title)}</p><p className="mt-0.5 text-sm text-muted">{t(body)}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-slate-200 bg-slate-100">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-5 px-5 py-12 md:flex-row md:items-center md:px-8">
          <p className="flex-1 text-2xl font-bold md:text-3xl">{t("landing.closing")}</p>
          <Link href="/signup" className="btn-peach px-6 text-base">{t("landing.cta")}</Link>
        </div>
      </section>
      <footer className="mx-auto flex max-w-6xl flex-wrap gap-5 border-t border-slate-300 px-5 py-6 text-sm text-muted md:px-8">
        <Link href="/ai" className="underline underline-offset-2">{t("footer.ai")}</Link>
        <Link href="/privacy" className="underline underline-offset-2">{t("footer.privacy")}</Link>
        <span className="ms-auto"><LanguagePicker chosen={langChosen} compact /></span>
      </footer>
    </main>
  );
}

/** A static preview of the Home screen inside a phone frame. */
function PhonePreview({ t }: { t: T }) {
  const rows: [string, string, string, string][] = [
    ["trash", t("preview.recycling"), t("preview.dueLastNight"), "late"],
    ["bathroom", t("preview.bathroom"), t("preview.today45"), "today"],
    ["kitchen", t("preview.dishwasher"), t("preview.today15"), "grab"],
  ];
  return (
    <div className="mx-auto w-full max-w-[320px]" aria-hidden>
      <div className="rounded-[2.4rem] border border-slate-300 bg-white p-5 shadow-[0_12px_40px_rgba(0,0,0,0.12)]">
        <p className="text-xs text-muted">{t("preview.date")}</p>
        <p className="mt-1 text-xl font-bold">{t("home.greetName", { greeting: t("home.greetEvening"), name: "Alex" })}</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[[t("home.youOwe", { name: "Sam" }), "$35.89"], [t("home.toBuy"), t("home.items", { count: 5 })], [t("home.yourShare"), "39%"]].map(([l, v]) => (
            <div key={l} className="rounded-xl border border-slate-300 p-2"><p className="truncate text-[10px] text-muted">{l}</p><p className="text-sm font-bold">{v}</p></div>
          ))}
        </div>
        <p className="mb-1 mt-5 font-bold">{t("home.yourTurn")}</p>
        <div className="divide-y divide-slate-200">
          {rows.map(([cat, title, sub, kind]) => (
            <div key={title} className="flex items-center gap-2.5 py-2.5">
              <CategoryIcon category={cat} className="h-9 w-9" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold">{title}</p>
                <p className={`text-[11px] ${kind === "late" ? "text-peach-700" : "text-muted"}`}>{sub}</p>
              </div>
              {kind === "grab" ? <span className="rounded-md bg-peach-500 px-2 py-1 text-[10px] font-semibold text-white">{t("task.claim")}</span> : <span className="rounded-md border border-ink px-2 py-1 text-[10px] font-semibold">{t("task.done")}</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
