# Translations

ANDA can be shown in thirteen languages: English, French, Portuguese, Swahili, Arabic, Amharic, Hausa, Yoruba, Igbo, Nigerian Pidgin, Spanish, Chinese and Russian (`SITE_LANGUAGES` in `lib/i18n/index.ts`). That covers the six UN languages. On a first visit the language is guessed from the browser language, then the country the visit comes from (`pickLanguage`). A visit from Nigeria starts in English, because a country cannot tell Hausa, Yoruba, Igbo and Pidgin apart. Visitors can change the language with the picker in the header; that choice is kept in the `anda-lang` cookie and always wins.

**Every language other than English is a machine draft.** Nobody who speaks the language has checked it yet. The drafts for Hausa, Yoruba, Igbo, Nigerian Pidgin and Amharic are the least reliable. Each page says so in a notice until the language is reviewed.

## Where the text lives

- `lib/i18n/messages/<area>.ts`: one file per page or area, with English, French and Portuguese side by side.
- `lib/i18n/en.ts`, `fr.ts`, `pt.ts`: the navigation, footer and home page, plus the list of area files.
- `lib/i18n/messages/pathways.ts`: French and Portuguese for the three pathways. The English is in `lib/pathways.ts`.
- `lib/i18n/api-text.ts`: French and Portuguese for the sentences API routes send back.
- `lib/i18n/locales/<code>.json`: one file per other language holding all of the above. Keys are the message keys, `pathways.*`, and `api.<id>` for API sentences (`textId` of the English sentence). These files are loaded only when someone uses that language, so they add nothing to other visitors' pages.
- Anything without a translation falls back to English.

Portuguese uses European spelling, as in Angola, Mozambique, Cabo Verde, Guinea-Bissau and São Tomé and Príncipe. Arabic is Modern Standard Arabic and the page reads right to left. Chinese is Simplified.

## Getting a translation reviewed

There are two sign-offs per language.

1. Sign in as an admin and open **/admin/translations**. Choose the language, then **Download the CSV for reviewers**.
2. **Safety text first.** The rows marked `safety_text` come first: the crisis message, the AI consent wording and the "AI, not a person" notice. Send these to a native speaker **and a clinician** (or a crisis-line professional) who works in that language. A wrong word here can hurt someone.
3. Send the whole CSV to a native speaker. They write any changes in the `corrected` column, leaving it empty when the draft is right. Placeholders such as `{n}` or `{name}`, links and line breaks must stay exactly as they are.
4. Apply the corrections to the files above (or give the CSV to Claude to apply).
5. When the safety rows are signed off, add the language to `SAFETY_REVIEWED_LANGUAGES` in `lib/i18n/index.ts`. Until then the crisis message is always sent in that language **with the English original underneath**, on the site and on Telegram, and the consent screen says the English wording applies.
6. When the whole language has been reviewed, add it to `REVIEWED_LANGUAGES`. That removes the "translated automatically" notice in that language.

If a language cannot be reviewed, remove it from `SITE_LANGUAGES` rather than leave a draft up for good.

## What stays in English

- **Legal pages** (privacy policy, terms, community guidelines, accessibility statement). They show a note in the visitor's language that the English version applies. A translated legal text needs a lawyer's review.
- **Screening questions**, their notes, answer options and area names, until that language's screening rows are signed off (next section). Saved answer values and area names stay in English always: scoring depends on them.
- Evidence entries on What works, the staff panel, the newsletter issues staff write, and anything saved or sent to another system.

## Screening questions

A wrongly worded question gives a wrong result, so a draft translation of a screening question is **never shown**. The drafts exist only so a translator has something to correct.

- The rows are the `screen.` keys (`lib/i18n/messages/screening.ts` and the language files). They come first in each language's CSV on `/admin/translations`, marked as safety text.
- Each language needs a translator **and** a clinician who works in that language. They check that every question asks exactly what the English asks, with the same "yes" and "no".
- When both have signed off and the corrections are in, add the language to `SCREENING_REVIEWED_LANGUAGES` in `lib/i18n/screening-text.ts`. From then on the early check, the adult check, the self-test and roster screening show that language, and read-aloud uses its voice.
- Changing the English of a question changes its key, so the old translations stop applying and the unit test fails until every language has the new row. That is on purpose: a changed question needs a new review.

## Emails

The emails the site writes itself (welcome, check-in reminder, support-team invitation, weekly digest and its confirmation, the note around an emailed report) are in `lib/i18n/messages/email.ts` and the language files, and are part of the reviewer's export like any other string.

- Emails sent when someone presses a button (invitation, report, digest confirmation) use that person's site language.
- Emails sent on a schedule use the language saved with the account or the digest subscription (`scripts/068_email_language.sql`). Until that script is applied to the database, these stay in English.
- News headlines, research titles and the text of a report are sent as they were written.
- The newsletter consent sentence on Account > Privacy is shown translated with a note that the English applies; the wording the person saw is what is stored.
- Reviewed answers, on the site and on Telegram: each is shown in the language it was written and reviewed in. The Telegram bot's own messages follow the language of the person's Telegram app.

## Known gaps

- Arabic: the page reads right to left. Spacing, alignment and arrows use start/end classes (`ms-`, `pe-`, `text-start`, `rtl:rotate-180`), so use those instead of left/right ones in new code. CI saves pictures of the signed-in pages in Arabic on every run (`e2e-screenshots` in the `e2e-signed-in-results` download) and fails if one scrolls sideways. An email address or other Latin text placed inside a translated sentence needs isolate marks (see `app/account/page.tsx`).
- The site's fonts cover Latin letters (with the marks Hausa, Yoruba and Igbo need); the body font also covers Russian. Arabic and Amharic use Noto Sans Arabic and Noto Sans Ethiopic, self-hosted and fetched only on pages that show those letters. Chinese, and Russian headings, use the fonts on the visitor's device.

## Adding a string

Add the English to the right area file, add the French and Portuguese drafts next to it, add the key to every file in `lib/i18n/locales`, and use it with `tr("key")` (client components: `const tr = useT()`; server components: `t(key, vars, await getSiteLanguage())`). The unit tests check that every language has every string and that placeholders match English.

## Adding a language

Add it to `SITE_LANGUAGES`, `DATE_LOCALES` and `LOADERS` in `lib/i18n/index.ts`, add `lib/i18n/locales/<code>.json` with every key (`englishPack()` in `lib/i18n/review.ts` lists them), and have it reviewed as above.
