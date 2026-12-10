"use server";

import { cookies } from "next/headers";
import { isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";

/** Save the language choice in a cookie (works before sign-in too). "auto" follows the browser again. */
export async function setLocaleAction(choice: string) {
  const jar = await cookies();
  if (choice === "auto") jar.delete(LOCALE_COOKIE);
  else if (isLocale(choice)) jar.set(LOCALE_COOKIE, choice, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
}
