# Notes for translation reviewers

Every language other than English is a machine draft (December 2026). These are the word choices the drafts made and the places the translator was least sure. Give this page to the reviewer with the CSV from `/admin/translations` (see `docs/TRANSLATIONS.md`).

## Check in every language

- **Crisis message** (`api.60bb72bc`), the companion's refusal (`api.f1a78e71`) and `check.adult.crisis`. All steps are there in the same order. A clinician should check the strength and tone, and the words used for "crisis line" and "emergency number".
- **AI consent wording** (`companion.consent.*`) and the **"AI, not a person" notice** (`companion.disclaimer`). Translated closely; needs a legal and clinical read.
- **"Not a diagnosis"** lines. The word chosen for "diagnosis" is listed below for each language.
- **Payment wording** (`billing.*`, `dash.paused`). Plans never renew automatically. The drafts say "pays again" instead of "renews", and several avoid the usual word for "subscription". Check that nothing reads as an automatic charge.
- **Rating and status labels** (`journey.status.*`, `journey.rating.*`): emerging, developing, consistent, stable. Short labels, loosely translated everywhere.
- **Sentences built from pieces** around a link or a highlighted word: `footer.familyStart/Middle`, `research.heroBefore/Highlight/After`, `adv.heroA/B/C`, `comm.heroA/B`, `learn.heroTitle1/2`, `check.adult.exploreBefore/Strong/After`, `check.early.cdcBefore/cdcLink`, `comm.reply.signIn/toReply`, `ask.signIn/signInRest`, `apps.title`, `works.footer*`. Read them on the page, not in the spreadsheet.
- **Accommodations and modifications** (`planflow.section.*`): special-education terms that differ by country.
- **"Check-in"** has no single word in most languages, so one English word has two or three translations.

## Word choices and weak spots by language

| Language | Neurodiversity / neurodivergent | Autism, ADHD, dyslexia | Diagnosis | Support plan / paid plan | Caregiver | AI companion |
| --- | --- | --- | --- | --- | --- | --- |
| Swahili | utofauti wa neva (coined, English in brackets) | usonji (autism); ADHD; dyslexia | utambuzi wa kitaalamu (diagnosis) | mpango wa msaada / kifurushi | mlezi | msaidizi wa AI |
| Arabic | التنوع العصبي / ذوو التنوع العصبي | التوحد; اضطراب فرط الحركة وتشتت الانتباه; عسر القراءة | تشخيص | خطة الدعم / باقة | مقدّم الرعاية | المرافق بالذكاء الاصطناعي |
| Amharic | ኒውሮዳይቨርሲቲ / ኒውሮዳይቨርጀንት | ኦቲዝም; ADHD; ዲስሌክሲያ | ዲያግኖሲስ | የድጋፍ ዕቅድ | ተንከባካቢ | የAI አጋዥ |
| Hausa | kept in English | autism; ADHD; dyslexia (kept) | ganewar asali (diagnosis) | tsarin tallafi | mai kula | abokin taimako na AI |
| Yoruba | kept in English | autism; ADHD; dyslexia (kept) | diagnosis (kept) | Ètò Àtìlẹ́yìn | olùtọ́jú | olùrànlọ́wọ́ AI |
| Igbo | kept in English | autism; ADHD; dyslexia (kept) | nchọpụta dọkịta (diagnosis), coined | atụmatụ nkwado / atụmatụ ịkwụ ụgwọ | onye na-elekọta | onye inyeaka AI |
| Nigerian Pidgin | kept in English | kept in English | diagnosis | support plan | caregiver | AI companion |
| Spanish | neurodiversidad / persona neurodivergente | autismo; TDAH; dislexia | diagnóstico | plan de apoyo | persona cuidadora | acompañante de IA |
| Chinese | 神经多样性 / 神经多样性人士 | 孤独症; ADHD; 读写障碍 | 诊断 | 支持计划 / 方案 | 照护者 | AI 助手 |
| Russian | нейроразнообразие / нейроотличные люди | аутизм; СДВГ; дислексия | диагноз | план поддержки / тарифный план | ухаживающий взрослый | ИИ-помощник |

**Swahili.** "Utofauti wa neva" is not an established term. Check: executive function (`utendaji wa kiutekelezaji`), tics, intellectual disability (`ulemavu wa akili`), cerebral palsy, psychiatrist, occupational therapy, snapshot (`picha ya hali`), and "observation" (`uchunguzi wa mtu`), which is close to the word for screening (`uchunguzi wa awali`).

**Arabic.** Commands and pronouns default to masculine singular. Count strings use one plural form, which is wrong for 2 and for 11 and above. `{plan}` inside a sentence could not be given the right gender or article, so those sentences use a colon. Check: tics (اللزمات or العرّات), dyspraxia, clinician (طبيب سريري is narrower than the English). The page reads right to left; the layout has not been checked in that direction.

**Amharic.** "Who have autism" (ያለባቸው) may read as a deficit. "Sensory" (የስሜት ሕዋሳት) is long and can be confused with emotions. "Surname" became father's or family name, because Ethiopian names have no surname. Amharic puts the verb last, so sentences built from pieces read awkwardly. Check: intellectual disability, executive function, impulsivity, low mood and anxiety, snapshot.

**Hausa.** Uses polite plural "ku" throughout to avoid gendered "ka/ki". The word for psychiatry (`likitancin lafiyar ƙwaƙwalwa`) is the most likely to carry stigma. "Natural therapies" may read as traditional medicine. Job titles for two named people on About were given a gender by guess. Check: intellectual disability, impulsivity, low mood, crisis line, emergency services, AI model, consent.

**Yoruba.** Tone marks are machine-level and will have errors. Many technical words are kept in English. Check: general disability (`àkàndá ẹ̀dá`), intellectual disability, the word for "draft" (`àkọ́kọ́kọ`), display settings labels, crisis line (`ìlà ìrànlọ́wọ́ pàjáwìrì`), harming yourself.

**Igbo.** Tone marks are used sparingly. The words for diagnosis, accessibility (`ohere ojiji`) and legal guardian are coined. Support plan and paid plan share the word `atụmatụ`. Clinician titles are left in English. Check: sensory, executive function, intellectual disability, impulsivity, advocacy (`ịkwado ikike`, narrower than the English).

**Nigerian Pidgin.** Light BBC Pidgin spelling. About 60 short sentences and many labels are the same as English on purpose. Check: family words on the early check (Mama, Papa), "e/im" for the child, "inclusive" (`wey dey carry everybody along`), and the tone of the crisis message.

**Spanish.** "Suscripción" is still used as the billing page title and could read as recurring. Screening is `detección` in some places and `revisión` in others. Donor tier names were made gender-neutral. "Alliance account" is `cuenta de la Alliance`.

**Chinese.** Autism is 孤独症 throughout. "Check-in" is 打卡, which is casual. The bracketed medical name for Tourette's contains a word some find stigmatising. First name and last name keep the Western field order.

**Russian.** Names cannot be declined, so sentences with a name use a colon. Count strings use the form «Слово: {n}». Therapist is `терапевт`, which can read as a family doctor. Tier names Premium, Pro and Institutional stay in Latin letters. Some forms show both genders in brackets.

French and Portuguese were drafted earlier and have no notes like these; review them the same way.

## Emails and Telegram notices added later (all languages)

The "an expert answered your question" email, the "set a new password" email, the Telegram reply notices and the bot's command menu (`email.answered.*`, `email.reset.*`, `tg.*`).

- "Someone at ANDA" is "a staff member" in Russian, Chinese and Arabic, slightly more specific than the English.
- "Signed out on all your devices" is paraphrased as "removed from the account" in Swahili, Hausa, Yoruba, Igbo and Amharic.
- French "déconnecté(e)" uses a bracketed gender form. Portuguese "Desligar esta conversa" could read as "turn off".
- Igbo's word for diagnosis ("nchọpụta dọkịta") contains "doctor"; it is the site's existing term, not a name for the expert.
- Arabic: check which way the "→" points in Telegram.
- Hausa, Yoruba and Igbo words for "chat", "link" and "website" are guesses.

## Added when the pull requests were combined (3 December 2026)

Drafted by one machine pass, with no second check, in Spanish, Chinese, Russian, Arabic, Swahili, Amharic, Hausa, Yoruba, Igbo and Pidgin:

- `comm.crisisNotice`: the notice shown before a community post that sounds like someone is in danger. It is safety text and is in each language's safety CSV. Its emergency sentence is copied from that language's crisis message.
- `state.tryAgain`, `nav.check`, `donate.yourName`, `donate.yourEmail`, `donate.detailsHint`.
- `export.introMore` and `export.table.plan_items`, `.community_posts`, `.community_replies` (also French and Portuguese).
- `companion.consent.recipient.cloudflare` now names Google's Gemma instead of Meta's Llama in every language; only the two names were swapped.

## Celebration-day greetings (6 December 2026)

Eleven short strings, keys starting `season.`, shown at the top of the page on New Year, Christmas, Easter and a country's own days. All twelve languages are a single machine pass. `{day}` and `{country}` are names (for example "Independence Day", "Nigeria") and stay in English; the sentence around them was written so it does not need a preposition before the country.
