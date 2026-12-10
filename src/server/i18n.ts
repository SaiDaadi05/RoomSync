import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { isLocale, LOCALE_COOKIE, matchLocale, type Locale } from "@/lib/i18n/config";
import { MESSAGES } from "@/lib/i18n/messages";
import { makeT } from "@/lib/i18n/translate";

/** The language chosen in settings, else the browser's language, else English. */
export const getLocale = cache(async (): Promise<Locale> => {
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(chosen)) return chosen;
  return matchLocale((await headers()).get("accept-language"));
});

/** Whether the person picked a language themselves (vs following the browser). */
export async function localeIsChosen() {
  return isLocale((await cookies()).get(LOCALE_COOKIE)?.value);
}

export const getT = cache(async () => {
  const locale = await getLocale();
  return makeT(locale, MESSAGES[locale]);
});
