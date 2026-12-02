# Notes for reviewers of the screening questions and the safety text

Send this with a language's CSV (see `docs/TRANSLATIONS.md`). Everything here was written by a machine. The screening drafts (keys starting `screen.`) are not shown to anyone until a translator and a clinician sign them off. A second machine pass checked the safety text and its findings are below; that is a filter, not a review.

The key at the start of each line is the row in the CSV.

## What to check in every language

- Each question must ask exactly what the English asks, with the same "yes" and "no", the same ages ("16 months") and the same conditions ("from across the room", "without you pointing", "not only to ask for it").
- Plain words a parent with basic schooling understands. No diagnosis named that the English does not name.
- Words with no settled everyday equivalent, where the draft is a guess in most languages:
  - "pretend play" (`screen.bedb75c1`, `screen.c94fc4ff`, `screen.4987d3dd`)
  - "social cues" and "small talk" (`screen.57ff14a1`, `screen.e6245acf`, `screen.8d67d051`)
  - "peers" (`screen.e6245acf`, `screen.686405a5`, `screen.b3c7a1a6`): people the same age, not colleagues
  - "overwhelming" and "textures" (`screen.9799351d`, `screen.74c2b95a`, `screen.04de6f80`): several drafts say "unbearable", which is stronger
  - "upset" for a child (`screen.33356f6e`, `screen.7df141dc`): crying, angry or distressed? A clinician should pick the strength
  - "clumsy" (`screen.c70db9b2`), "blunt" and "distant" (`screen.379bf99f`), "on edge" (`screen.73e6b0cb`), "fidget" (`screen.dd67f81a`)
  - the tic item (`screen.aa9ca705`): sniffing, throat-clearing, shrugging; and that "more than a year" applies to the movements and sounds
  - "Sensory processing" (`screen.3ac36ff9`) and the other area names
- Answer labels: "Not sure" (`screen.5f7df75b`), "Never" (`screen.b2ff2b29`), "Rarely" (`screen.a5027d4e`), "Often" (`screen.26d37097`), "Very often" (`screen.a5356a75`). They must be short, clearly different from each other, and "Never" must differ from "No".
- Gender. Where the language forces a choice the drafts use the masculine or a neutral paraphrase. Decide one convention per language.

## Screening drafts, by language

**French.** Gender is handled inconsistently ("Pas sûr", "impoli(e)", "maladroit ou maladroite"); pick one style. "regarder les aînés en face" (`screen.3ed41db6`) may be better as "dans les yeux". "vous gigotez" (`screen.dd67f81a`) is informal. "activités physiques" (`screen.087bd198`) is broader than physical skills.

**Portuguese.** European/African usage, not Brazilian. "Comunicação social" means the media, so the area name is "Comunicação nas relações sociais" (`screen.cc15dcf6`): please decide. "brincam consigo" for tease (`screen.d32b97c5`) is mild. "Frequentemente / Muito frequentemente" could be "Muitas vezes".

**Spanish.** Peninsular wording ("montar en bicicleta", "conducir", "le toma el pelo"). "juego de fingir" may be better as "juego simbólico". "saludar con la mano" (`screen.c5f35c4d`) loses waving goodbye. "brusca" for blunt is closer to abrupt.

**Chinese.** "spelling" has no direct equivalent (`screen.07bf1e42`: 把字词写对). "letters" is 字母 (`screen.4cb4b614`). 发育情况 (`screen.91939541`) leans towards physical development. 非常经常 is slightly unnatural. Observer items use 这个人.

**Russian.** A child is "он" with masculine verbs (grammatical default). "кастрюля" is a European saucepan (`screen.c5f35c4d`, `screen.bedb75c1`). "ощущения от материалов" for textures. Separately, the site calls a check-in "отметка", which also means a school mark; the AI consent rows now say "записей о прогрессе" and a reviewer should choose one word for the whole site.

**Arabic.** The reader is addressed in the masculine throughout, as on the rest of the site; decide whether that is acceptable. "أخرق في حركتك" (clumsy) may sound harsh. "لعب التظاهر" may be better as "اللعب التخيلي". "المواعظ" was chosen to cover church and mosque. "أبناء أعمامه وأخواله" leaves out aunts' children.

**Swahili.** Bird and aeroplane are both "ndege" (`screen.9cce641a`: "ndege anayeruka" and "eropleni"). "Hisi za mwili" drops "processing". "mzembe" for careless can read as lazy (`screen.534ae855`). "kuvuta pua" for sniffing.

**Amharic.** Masculine by default for the child; observer items use the polite third person, and in `screen.59a32e50` only the verb ending separates it from the "you" version. "ባለጌ" (rude) may be too strong (`screen.379bf99f`). "No" is "አይ"; "አይደለም" may be preferred. "ብሌንደር" is a loan. Check spelling consistency (ሥጋት, ማኅበራዊ, ድምፅ).

**Hausa.** "wasan kwaikwayo" usually means drama or theatre, used here for pretend play. "'ya'yan dangi" for cousins. "Never" is "Ba a taɓa ba", "Rarely" is "Da wuya": both need a speaker's ear. "nesa ba kusa ba" is used for "much more than" throughout. Masculine by default for the child.

**Yoruba.** Tone marks and under-dots were written from memory and need a full pass, loan words especially (jẹnẹrétọ̀, bilẹ́ńdà, lọ́fíńdà, bọ́tìnnì). "eré àfarawé" (pretend play) is literally imitation play and may blur with copying. Hearing avoids "ìgbọ́ràn" because it also means obedience. "Never" is "Kò ṣẹlẹ̀ rí".

**Igbo.** Dotted vowels and tone marks need checking. "igbu oge" for delay can read as wasting time (`screen.f17ac8c4`). "Not sure" is "Amaghị m" (I don't know), as on the site. "mgbakọ na mwepụ" for maths is literally addition and subtraction. "Never" is "Ọ dịghị mgbe".

**Nigerian Pidgin.** "Never / Often / Very often" are left as English; "Rarely" is "E no common". "dey vex or cry well well" adds crying to "very upset" (`screen.7df141dc`). "plenty ginger" for enthusiasm is slang. Area names are loose.

## Safety text: what the second machine pass found

Applied (must-fix and should-fix; please confirm each):

- Russian `companion.disclaimer`: "терапевт" means a general practitioner; now "психотерапевт".
- Russian `companion.consent.sent.2`, `companion.consent.notSharedList`: "отметок" read as school grades.
- Chinese `companion.consent.recipient.anthropic`: said the company provides services for the model, not the model.
- Amharic `api.60bb72bc`, `api.f1a78e71` (crisis message): "ያግኙ" read as "find" the emergency number; now "call".
- Hausa `companion.consent.on`, `.off`: "tana kunne / tana kashe" could read as "ear" and "is killing".
- Yoruba `companion.disclaimer`: "ìlera ọkàn" can mean heart health; "diagnosis" was left in English. `companion.consent.sent.3`: lost "only when you ask". `api.60bb72bc`, `api.f1a78e71`: "nearest hospital now" was blurred; "emergency services" read as "emergency jobs".
- Igbo `companion.consent.notSharedList`: "Okike" means creation, not gender; "Obodo" read as town. `api.60bb72bc`, `api.f1a78e71`: "ahịrị enyemaka" is a literal "line".

Not changed, for a person to decide:

- The AI's name is an agent noun in Hausa ("Abokin Taimako", contains "friend"), Igbo ("Onye Inyeaka", "person who helps"), Yoruba and Swahili. The notice still says it is not a person.
- Amharic: "ዲያግኖሲስ" is transliterated English; the standard clinical word is not known to us. "መጋፈጥ የለብዎትም" may read "need not" or "should not" face this alone.
- Igbo: whether the crisis message's last line reads "you don't have to" rather than "you will not".
- French and Chinese `api.60bb72bc`: add "you" ("can help you") where the English is neutral, because the person at risk may be someone else.
- Arabic: "خطر مباشر" and "خط أزمات" are understandable but may not be the most natural words.
- Yoruba and Igbo words for "helpline" are our own descriptions.

One point about the English itself: the AI consent text says we send "the first word of the name you entered, never their surname". Where names are written surname first, the first word is the surname.
