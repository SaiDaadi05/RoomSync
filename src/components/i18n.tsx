"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/messages/en";
import { makeT, type T } from "@/lib/i18n/translate";

const Ctx = createContext<{ locale: Locale; t: T } | null>(null);

/** Gives client components the current language. Only that language's strings are sent to the browser. */
export function I18nProvider({ locale, messages, children }: { locale: Locale; messages: Partial<Messages>; children: ReactNode }) {
  const value = useMemo(() => ({ locale, t: makeT(locale, messages) }), [locale, messages]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

const fallback = { locale: "en" as Locale, t: makeT("en", {}) };
export const useT = () => (useContext(Ctx) ?? fallback).t;
export const useLocale = () => (useContext(Ctx) ?? fallback).locale;
