import { describe, expect, it } from "vitest";
import { LOCALES, matchLocale } from "@/lib/i18n/config";
import { makeT } from "@/lib/i18n/translate";
import { MESSAGES } from "@/lib/i18n/messages";
import { en } from "@/lib/i18n/messages/en";
import { formatDue } from "@/lib/time";

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("i18n", () => {
  it("follows the browser language, by quality, and falls back to English", () => {
    expect(matchLocale("pt-BR,pt;q=0.9,en;q=0.8")).toBe("pt");
    expect(matchLocale("zh-CN,zh;q=0.9")).toBe("zh");
    expect(matchLocale("de-DE,de;q=0.9,fr;q=0.5,en;q=0.4")).toBe("fr");
    expect(matchLocale("en;q=0.2,ko;q=0.9")).toBe("ko");
    expect(matchLocale("de-DE")).toBe("en");
    expect(matchLocale(null)).toBe("en");
    expect(matchLocale("")).toBe("en");
  });

  it("every language has every string, with the same placeholders as English", () => {
    for (const { code } of LOCALES) {
      const dict = MESSAGES[code] as Record<string, string>;
      for (const [key, source] of Object.entries(en)) {
        expect(dict[key], `${code} ${key}`).toBeTruthy();
        // A singular form may spell out "one" instead of showing {count}.
        const want = placeholders(source).filter((p) => !(key.endsWith("_one") && p === "count"));
        const got = placeholders(dict[key]!).filter((p) => !(key.endsWith("_one") && p === "count"));
        expect(got, `${code} ${key}`).toEqual(want);
      }
    }
  });

  it("picks plural forms and fills placeholders", () => {
    const t = makeT("en", en);
    expect(t("home.items", { count: 1 })).toBe("1 item");
    expect(t("home.items", { count: 4 })).toBe("4 items");
    expect(t("home.youOwe", { name: "Sam" })).toBe("You owe Sam");
    const ar = makeT("ar", MESSAGES.ar);
    // Arabic has more plural forms than we translate; they fall back to the general one.
    expect(ar("home.items", { count: 3 })).toContain("3");
  });

  it("falls back to English for a missing string", () => {
    const t = makeT("es", {});
    expect(t("nav.home")).toBe("Home");
  });

  it("formats due dates in the chosen language", () => {
    const tz = "America/New_York";
    const es = { t: makeT("es", MESSAGES.es), locale: "es" };
    expect(formatDue(new Date(), tz, es)).toMatch(/^Hoy /);
    expect(formatDue(new Date(), tz)).toMatch(/^Today /);
  });
});
