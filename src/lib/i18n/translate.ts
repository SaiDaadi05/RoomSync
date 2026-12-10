import { en, type MessageKey, type Messages } from "./messages/en";
import type { Locale } from "./config";

export type Vars = Record<string, string | number>;
export type T = (key: MessageKey, vars?: Vars) => string;

/**
 * Look up a string. With a numeric `count`, tries `key_one` / `key_other` (and the other
 * CLDR plural forms) first, so "1 chore" and "3 chores" can differ per language.
 * `{name}` placeholders are filled from `vars`.
 */
export function makeT(locale: Locale, messages: Partial<Messages>): T {
  const rules = new Intl.PluralRules(locale);
  const dict = messages as Record<string, string | undefined>;
  const base = en as Record<string, string | undefined>;
  const get = (k: string) => dict[k] ?? base[k];
  return (key, vars) => {
    let s: string | undefined;
    if (vars && typeof vars.count === "number") {
      s = get(`${key}_${rules.select(vars.count)}`) ?? get(`${key}_other`);
    }
    s ??= get(key) ?? key;
    if (!vars) return s;
    return s.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m));
  };
}
