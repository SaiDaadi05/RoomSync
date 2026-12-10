import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui";

/** Plain reading layout for the public policy pages. */
export function PublicPage({ kicker, title, updated, children }: { kicker: string; title: string; updated: string; children: ReactNode }) {
  return (
    <main>
      <header className="mx-auto flex max-w-3xl items-center gap-2.5 px-5 py-4">
        <Link href="/" className="flex items-center gap-2.5" aria-label="RoomSync home">
          <Logo className="h-8 w-8" />
          <span className="text-lg font-bold text-peach-400">RoomSync</span>
        </Link>
        <Link href="/home" className="ml-auto rounded-full px-4 py-2 text-sm font-semibold hover:bg-slate-100">Open the app</Link>
      </header>
      <article className="mx-auto max-w-3xl px-5 pb-20 pt-8">
        <p className="text-sm font-semibold text-muted">{kicker}</p>
        <h1 className="mt-2 text-4xl font-bold leading-tight tracking-tight md:text-5xl">{title}</h1>
        <p className="mt-3 text-sm text-muted">Last updated {updated}</p>
        <div className="mt-8 space-y-10 text-[16px] leading-relaxed text-slate-800">{children}</div>
        <nav className="mt-14 flex gap-5 border-t border-slate-300 pt-5 text-sm">
          <Link href="/ai" className="underline underline-offset-2">AI limitations and ethics</Link>
          <Link href="/privacy" className="underline underline-offset-2">Privacy policy</Link>
          <Link href="/how-it-works" className="underline underline-offset-2">How it works</Link>
        </nav>
      </article>
    </main>
  );
}

export function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-slate-300 pt-5">
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

export function Bullets({ items }: { items: ReactNode[] }) {
  return <ul className="list-disc space-y-1.5 pl-5">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
}
