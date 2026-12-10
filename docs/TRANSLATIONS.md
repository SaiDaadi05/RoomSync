# Translations

RoomSync ships in English, Spanish, French, Portuguese (Brazil), Simplified Chinese, Hindi, Korean and Arabic (right to left). These cover the languages most often spoken at home by students at large US campuses like Penn State, after English.

**Every non-English translation was machine-made and has not yet been checked by a native speaker.** Treat them as drafts. Before calling a language finished, ask a native-speaking student to read the app in that language and fix anything that sounds off. In-app, people can report a bad translation from Send feedback → "Translation problem"; those land in `/feedback/inbox` tagged `translation` with the language.

| Language | Code | Native-speaker check |
| --- | --- | --- |
| Spanish | es | not yet |
| French | fr | not yet |
| Portuguese (Brazil) | pt | not yet |
| Simplified Chinese | zh | not yet |
| Hindi | hi | not yet |
| Korean | ko | not yet |
| Arabic | ar | not yet |

## How it works

- Strings live in `src/lib/i18n/messages/<code>.ts`. `en.ts` is the source; other files must have every key (TypeScript checks this, and `tests/i18n.test.ts` checks the `{placeholders}` match).
- Plural forms use `_one` / `_other` keys: call `t("home.items", { count })`. Languages with more forms (Arabic) fall back to `_other`.
- Server components: `const t = await getT()` from `@/server/i18n`. Client components: `const t = useT()` from `@/components/i18n`.
- The language is the one picked in Settings → Language (saved in the `rs_lang` cookie), else the browser's `Accept-Language`, else English. The picker is also on the landing page and the sign-in pages.
- Arabic sets `dir="rtl"` on the page. Use logical Tailwind classes (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`) rather than `ml-`, `pr-`, `left-`, `text-right`, so layouts mirror correctly.
- The AI replies in the person's language (`languageLine()` in `src/server/assistant/run.ts`), and planner explanations are written in it too.

## Not translated yet

- Pages other than Home, the menus, the landing page, sign in and sign up, and the feedback page. They show English until moved to `t()`.
- Draft summaries on AI cards ("Add expense … split equally"), emails, push notifications and server error messages are still English.
- The rule-based quick-add box (used when AI is off) only understands English words like "every Tue"; its hint says so in each language.
- Money is always shown as US dollars with US formatting.
