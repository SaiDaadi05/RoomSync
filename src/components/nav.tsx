"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/i18n";
import type { MessageKey } from "@/lib/i18n/messages/en";

const ITEMS: { href: string; label: MessageKey; icon: string }[] = [
  { href: "/home", label: "nav.home", icon: "M3 11 12 4l9 7v8a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/tasks", label: "nav.chores", icon: "M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" },
  { href: "/planner", label: "nav.planner", icon: "M4 6h16v14H4zM4 10h16M9 3v4M15 3v4" },
  { href: "/shopping", label: "nav.shopping", icon: "M5 7h14l-1.5 9h-11zM9 7V5a3 3 0 0 1 6 0v2M9 20h.01M15 20h.01" },
  { href: "/expenses", label: "nav.money", icon: "M12 3v18M17 7.5C17 5.6 14.8 5 12 5s-5 .9-5 3 2.2 2.7 5 3.5 5 1.4 5 3.5-2.2 3-5 3-5-.6-5-2.5" },
];

const ADD_ITEMS: { href: string; emoji: string; tone: string; label: MessageKey; hint: MessageKey }[] = [
  { href: "/tasks/new", emoji: "🧽", tone: "bg-emerald-100", label: "add.chore", hint: "add.choreHint" },
  { href: "/shopping#item-name", emoji: "🛒", tone: "bg-amber-100", label: "add.item", hint: "add.itemHint" },
  { href: "/expenses/new", emoji: "💸", tone: "bg-sky-100", label: "add.cost", hint: "add.costHint" },
];

function Icon({ d, className = "h-6 w-6" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

function NavLink({ it, active }: { it: (typeof ITEMS)[number]; active: boolean }) {
  const t = useT();
  return (
    <Link href={it.href} aria-current={active ? "page" : undefined}
      className={`flex w-full flex-col items-center gap-0.5 py-2 text-[11px] ${active ? "font-semibold text-peach-500" : "font-medium text-slate-600"}`}>
      <span className="flex h-7 w-12 items-center justify-center">
        <Icon d={it.icon} />
      </span>
      {t(it.label)}
    </Link>
  );
}

/** The one obvious "add" button: chores, shopping items and expenses all start here. */
function AddMenu({ placement }: { placement: "bottom" | "top" }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      {placement === "bottom" ? (
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" aria-label={t("add.title")}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-peach-400 text-white transition active:scale-95">
          <Icon d="M12 5v14M5 12h14" className={`h-7 w-7 transition-transform ${open ? "rotate-45" : ""}`} />
        </button>
      ) : (
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="btn-peach min-h-10 rounded-full px-4">
          <Icon d="M12 5v14M5 12h14" className="h-5 w-5" /> {t("add.button")}
        </button>
      )}
      {open && (
        <div role="menu" className={`absolute z-30 w-64 rounded-2xl border border-slate-300 bg-white p-2 shadow-[0_6px_20px_rgba(0,0,0,0.12)] ${placement === "bottom" ? "bottom-full left-1/2 mb-4 -translate-x-1/2" : "end-0 top-full mt-2"}`}>
          <p className="px-3 pb-1 pt-2 text-sm font-semibold">{t("add.title")}</p>
          {ADD_ITEMS.map((a) => (
            <Link key={a.href} href={a.href} role="menuitem" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-100">
              <span className={`flex h-10 w-10 items-center justify-center rounded-full text-xl ${a.tone}`} aria-hidden>{a.emoji}</span>
              <span>
                <span className="block text-sm font-semibold text-ink">{t(a.label)}</span>
                <span className="block text-xs text-muted">{t(a.hint)}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function BottomNav() {
  const t = useT();
  const path = usePathname();
  const isActive = (href: string) => path.startsWith(href);
  return (
    <nav aria-label={t("nav.main")} className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-[1fr_1fr_auto_1fr_1fr] items-end px-1">
        {ITEMS.slice(0, 2).map((it) => <li key={it.href}><NavLink it={it} active={isActive(it.href)} /></li>)}
        <li className="flex justify-center self-center px-2"><AddMenu placement="bottom" /></li>
        {/* Planner lives in the header on mobile to keep the bar uncluttered; see TopNav. */}
        {ITEMS.slice(3).map((it) => <li key={it.href}><NavLink it={it} active={isActive(it.href)} /></li>)}
      </ul>
    </nav>
  );
}

export function PlannerShortcut() {
  const path = usePathname();
  const t = useT();
  const active = path.startsWith("/planner");
  return (
    <Link href="/planner" aria-label={t("nav.planner")} aria-current={active ? "page" : undefined}
      className={`rounded-full p-2 md:hidden ${active ? "text-peach-400" : "text-ink hover:bg-slate-100"}`}>
      <Icon d={ITEMS[2]!.icon} />
    </Link>
  );
}

export function TopNav() {
  const t = useT();
  const path = usePathname();
  return (
    <nav aria-label={t("nav.main")} className="hidden items-center gap-2 md:flex">
      <ul className="flex gap-1">
        {ITEMS.map((it) => {
          const active = path.startsWith(it.href);
          return (
            <li key={it.href}>
              <Link href={it.href} aria-current={active ? "page" : undefined}
                className={`rounded-full px-3.5 py-2 text-sm ${active ? "bg-slate-100 font-semibold text-ink" : "font-medium text-slate-600 hover:bg-slate-100 hover:text-ink"}`}>
                {t(it.label)}
              </Link>
            </li>
          );
        })}
      </ul>
      <AddMenu placement="top" />
    </nav>
  );
}
