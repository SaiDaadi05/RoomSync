"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LOCALES } from "@/lib/i18n/config";
import { setLocaleAction } from "@/app/actions/locale";
import { useLocale, useT } from "@/components/i18n";

/** Language menu. "Automatic" follows the browser's language. */
export function LanguagePicker({ chosen, compact = false }: { chosen: boolean; compact?: boolean }) {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const [pending, start] = useTransition();
  const change = (v: string) => start(async () => { await setLocaleAction(v); router.refresh(); });
  return (
    <label className={compact ? "inline-flex items-center gap-2 text-xs text-muted" : "block"}>
      <span className={compact ? "sr-only" : "label"}>{t("lang.label")}</span>
      <select value={chosen ? locale : "auto"} disabled={pending} onChange={(e) => change(e.target.value)}
        className={compact ? "rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-ink" : "input"}>
        <option value="auto">{t("lang.auto")}</option>
        {LOCALES.map((l) => <option key={l.code} value={l.code} lang={l.code}>{l.name}</option>)}
      </select>
    </label>
  );
}
