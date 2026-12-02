// Early check and adult check landing pages. English, then French and Portuguese drafts
// (machine translation, 2026-12-02, awaiting review by a native speaker).
// The questions, answer options, area names and result text stay in English
// (lib/early-check.ts, lib/adult-check.ts, docs/TRANSLATIONS.md), so quoted answers stay in English here too.
export const en = {
  // Shared by both checks
  "check.useEarly": "Use the early development check",
  "check.useAdult": "Use the adult self-check",
  "check.adultPrompt": "Wondering about yourself as an adult?",
  "check.start": "Start",
  "check.back": "Back",
  "check.readAloud": "Read aloud",
  "check.startAgain": "Start again",
  "check.answersStay": "Your answers stay on this phone or computer. ANDA doesn't see or keep them.",

  // Early development check
  "check.early.title": "Early development check",
  "check.early.intro":
    "For a child aged 12 to 36 months. About 15 to 19 short questions on how your child plays, communicates and responds, then clear next steps. It takes about 5 minutes.",
  "check.early.notTest": "This is not a test and not a diagnosis. Only a trained professional can assess a child.",
  "check.early.usualAnswer": "Answer for what your child usually does. \"Not sure\" is fine.",
  "check.early.ageQuestion": "How old is the child?",
  "check.early.chooseAge": "Choose an age",
  "check.early.correctedAge": "If your child was born more than 3 weeks early, ask a health worker whether to use their corrected age.",
  "check.early.whoQuestion": "Who is answering? (optional)",
  "check.early.preferNot": "Prefer not to say",
  "check.early.who.mother": "Mother",
  "check.early.who.father": "Father",
  "check.early.who.grandparent": "Grandparent",
  "check.early.who.relative": "Another relative",
  "check.early.who.nanny": "Nanny or carer",
  "check.early.who.teacher": "Teacher or childminder",
  "check.early.who.other": "Other",
  "check.early.about":
    "Written by ANDA for families in Africa and the global south. It looks at the same early signs as recognised screening tools, in our own words, but it has not yet been tested in a research study. If you are worried about a child of any age, see a health worker.",
  "check.early.months": "{n} months",
  "check.early.monthsOneYear": "{n} months (1 year)",
  "check.early.monthsYears": "{n} months ({years} years)",
  "check.early.count": "Question {n} of {total}",
  "check.early.nextSteps": "Your next steps",
  "check.early.hearingStrong": "Ask for a hearing check.",
  "check.early.hearingText": "Hearing problems can look like not responding or late talking, and they can be treated.",
  "check.early.walkingStrong": "Walking:",
  "check.early.walkingText": "most children walk on their own by 18 months. Ask a health worker to check your child's movement and strength.",
  "check.early.takeTitle": "What to take to the appointment",
  "check.early.childAge": "Child's age: {age}",
  "check.early.answeredBy": "Answered by: {who}",
  "check.early.concernAreas": "Areas you answered with a concern:",
  "check.early.sometimesAreas": "Areas answered \"sometimes\":",
  "check.early.unsureAreas": "Not sure about:",
  "check.early.unsureAdvice": "Ask someone who spends more time with your child, or watch for it over the next week.",
  "check.early.videos": "Bring short phone videos of anything you are unsure about. They help a professional a lot.",
  "check.early.whereTitle": "Where to go",
  "check.early.whereStart": "Start with a health worker, clinic or paediatrician and ask for a developmental assessment.",
  "check.early.listsServices": "lists verified services by country.",
  "check.early.howAssess": "How to get an assessment",
  "check.early.and": "and",
  "check.early.earlySigns": "early signs of autism",
  "check.early.fromAnswers": ", from ANDA's reviewed answers.",
  "check.early.cdcBefore": "For milestones in every area at each age, see the US CDC's free",
  "check.early.cdcLink": "Learn the Signs. Act Early. checklists",
  "check.early.disclaimer":
    "This check is general information, not a diagnosis. It hasn't yet been tested in a research study, so a reassuring result never outweighs your own worry: if you are concerned, see a professional.",

  // Adult self-check
  "check.adult.title": "Could I be neurodivergent?",
  "check.adult.intro":
    "A self-check for adults who were never assessed. Many people only start wondering in their 30s or 40s, often when a child or relative is diagnosed. {n} short statements about attention, social life, senses, reading, numbers and movement. It takes about 7 minutes.",
  "check.adult.notDiagnosis": "This is not a diagnosis. Only a trained professional can assess you.",
  "check.adult.usualAnswer":
    "Answer for how things have usually been for you over the years, compared with people around you in your own community, not on a good or bad day.",
  "check.adult.childPrompt": "Asking about a young child?",
  "check.adult.about":
    "Written by ANDA in our own words, for adults in Africa and the global south. It covers the areas adult assessments look at, but has not yet been tested in a research study.",
  "check.adult.count": "{n} of {total}",
  "check.adult.childhood": "about your childhood",
  "check.adult.resultTitle": "What your answers suggest",
  "check.adult.crisis":
    "If you have thoughts of harming yourself, please contact someone now: a trusted person, your local emergency number, or a free crisis line for your country at",
  "check.adult.exploreBefore": "These areas are",
  "check.adult.exploreStrong": "worth exploring with a professional",
  "check.adult.exploreAfter":
    "That is not a diagnosis: many things can explain the same experiences, and it is common for more than one area to show up together.",
  "check.adult.answeredOften": "You answered \"often\" or \"very often\" to {present} of {asked}.",
  "check.adult.noneTitle": "No area stood out strongly",
  "check.adult.noneText":
    "Your answers don't point strongly to any one area. Self-checks miss things, though: if you have long wondered about yourself, your own sense of it matters, and you can still ask for an assessment.",
  "check.adult.assessTitle": "If you want an assessment",
  "check.adult.referral":
    "Ask a doctor for a referral to a psychiatrist or clinical psychologist who assesses adults (for reading or numbers, an educational psychologist).",
  "check.adult.bring":
    "Bring examples from your childhood and your life now, school reports if you have them, and if possible someone who knew you as a child, such as a parent, older sibling or aunt.",
  "check.adult.choice":
    "A diagnosis can help you understand yourself, get adjustments at work or in study, and find others like you. Whether to seek one is your choice.",
  "check.adult.listsAnd": "lists verified services by country, and",
  "check.adult.answerLink": "ANDA's answer on adult diagnosis",
  "check.adult.explainsMore": "explains more.",
  "check.adult.longerBefore": "For a longer, more detailed self-assessment, try",
  "check.adult.neuRafikiLink": "NeuRafiki's adult assessment",
  "check.adult.disclaimer": "General information, not a diagnosis. This check hasn't yet been tested in a research study.",
}

type Draft = Partial<Record<keyof typeof en, string>>

export const fr: Draft = {
  "check.useEarly": "Utilisez le bilan de développement précoce",
  "check.useAdult": "Utilisez l'auto-évaluation pour adultes",
  "check.adultPrompt": "Vous vous interrogez sur vous-même, à l'âge adulte ?",
  "check.start": "Commencer",
  "check.back": "Retour",
  "check.readAloud": "Lire à voix haute",
  "check.startAgain": "Recommencer",
  "check.answersStay": "Vos réponses restent sur ce téléphone ou cet ordinateur. ANDA ne les voit pas et ne les conserve pas.",

  "check.early.title": "Bilan de développement précoce",
  "check.early.intro":
    "Pour un enfant de 12 à 36 mois. Environ 15 à 19 questions courtes sur la façon dont votre enfant joue, communique et réagit, puis des prochaines étapes claires. Cela prend environ 5 minutes.",
  "check.early.notTest": "Ce n'est ni un test ni un diagnostic. Seul un professionnel formé peut évaluer un enfant.",
  "check.early.usualAnswer": "Répondez selon ce que votre enfant fait d'habitude. Vous pouvez répondre « Not sure » (pas sûr).",
  "check.early.ageQuestion": "Quel âge a l'enfant ?",
  "check.early.chooseAge": "Choisissez un âge",
  "check.early.correctedAge":
    "Si votre enfant est né plus de 3 semaines avant terme, demandez à un agent de santé s'il faut utiliser son âge corrigé.",
  "check.early.whoQuestion": "Qui répond ? (facultatif)",
  "check.early.preferNot": "Je préfère ne pas le dire",
  "check.early.who.mother": "Mère",
  "check.early.who.father": "Père",
  "check.early.who.grandparent": "Grand-parent",
  "check.early.who.relative": "Un autre membre de la famille",
  "check.early.who.nanny": "Nounou ou personne qui s'occupe de l'enfant",
  "check.early.who.teacher": "Enseignant ou assistante maternelle",
  "check.early.who.other": "Autre",
  "check.early.about":
    "Rédigé par ANDA pour les familles d'Afrique et des pays du Sud. Il porte sur les mêmes signes précoces que les outils de dépistage reconnus, avec nos propres mots, mais il n'a pas encore été testé dans une étude scientifique. Si vous êtes inquiet pour un enfant, quel que soit son âge, consultez un agent de santé.",
  "check.early.months": "{n} mois",
  "check.early.monthsOneYear": "{n} mois (1 an)",
  "check.early.monthsYears": "{n} mois ({years} ans)",
  "check.early.count": "Question {n} sur {total}",
  "check.early.nextSteps": "Vos prochaines étapes",
  "check.early.hearingStrong": "Demandez un contrôle de l'audition.",
  "check.early.hearingText":
    "Des problèmes d'audition peuvent ressembler à une absence de réaction ou à un retard de parole, et ils peuvent être traités.",
  "check.early.walkingStrong": "Marche :",
  "check.early.walkingText":
    "la plupart des enfants marchent seuls à 18 mois. Demandez à un agent de santé de vérifier les mouvements et la force de votre enfant.",
  "check.early.takeTitle": "Ce qu'il faut apporter au rendez-vous",
  "check.early.childAge": "Âge de l'enfant : {age}",
  "check.early.answeredBy": "Réponses données par : {who}",
  "check.early.concernAreas": "Domaines où votre réponse indique une inquiétude :",
  "check.early.sometimesAreas": "Domaines où vous avez répondu « sometimes » (parfois) :",
  "check.early.unsureAreas": "Pas sûr pour :",
  "check.early.unsureAdvice":
    "Demandez à quelqu'un qui passe plus de temps avec votre enfant, ou observez-le au cours de la semaine qui vient.",
  "check.early.videos":
    "Apportez de courtes vidéos, filmées avec un téléphone, de tout ce dont vous n'êtes pas sûr. Elles aident beaucoup un professionnel.",
  "check.early.whereTitle": "Où aller",
  "check.early.whereStart":
    "Commencez par un agent de santé, un centre de santé ou un pédiatre, et demandez une évaluation du développement.",
  "check.early.listsServices": "répertorie des services vérifiés, par pays.",
  "check.early.howAssess": "Comment obtenir une évaluation",
  "check.early.and": "et",
  "check.early.earlySigns": "les premiers signes de l'autisme",
  "check.early.fromAnswers": ", dans les réponses vérifiées d'ANDA.",
  "check.early.cdcBefore": "Pour les étapes du développement dans chaque domaine, à chaque âge, consultez les",
  "check.early.cdcLink": "listes gratuites « Learn the Signs. Act Early. » du CDC américain",
  "check.early.disclaimer":
    "Ce bilan est une information générale, pas un diagnostic. Il n'a pas encore été testé dans une étude scientifique : un résultat rassurant ne l'emporte donc jamais sur votre propre inquiétude. Si vous êtes inquiet, consultez un professionnel.",

  "check.adult.title": "Est-ce que je pourrais être neurodivergent ?",
  "check.adult.intro":
    "Une auto-évaluation pour les adultes qui n'ont jamais été évalués. Beaucoup de personnes ne commencent à se poser la question que vers 30 ou 40 ans, souvent quand un enfant ou un proche reçoit un diagnostic. {n} courtes affirmations sur l'attention, la vie sociale, les sens, la lecture, les nombres et le mouvement. Cela prend environ 7 minutes.",
  "check.adult.notDiagnosis": "Ce n'est pas un diagnostic. Seul un professionnel formé peut vous évaluer.",
  "check.adult.usualAnswer":
    "Répondez selon ce qui a été habituel pour vous au fil des années, par rapport aux personnes qui vous entourent dans votre propre communauté, et non selon un bon ou un mauvais jour.",
  "check.adult.childPrompt": "Vos questions concernent un jeune enfant ?",
  "check.adult.about":
    "Rédigé par ANDA avec nos propres mots, pour les adultes d'Afrique et des pays du Sud. Il couvre les domaines examinés lors des évaluations d'adultes, mais n'a pas encore été testé dans une étude scientifique.",
  "check.adult.count": "{n} sur {total}",
  "check.adult.childhood": "à propos de votre enfance",
  "check.adult.resultTitle": "Ce que vos réponses suggèrent",
  "check.adult.crisis":
    "Si vous avez des pensées de vous faire du mal, contactez quelqu'un maintenant : une personne de confiance, le numéro d'urgence de votre région, ou une ligne d'écoute gratuite pour votre pays sur",
  "check.adult.exploreBefore": "Ces domaines",
  "check.adult.exploreStrong": "méritent d'être explorés avec un professionnel",
  "check.adult.exploreAfter":
    "Ce n'est pas un diagnostic : beaucoup de choses peuvent expliquer les mêmes expériences, et il est fréquent que plusieurs domaines ressortent ensemble.",
  "check.adult.answeredOften": "Vous avez répondu « often » (souvent) ou « very often » (très souvent) à {present} sur {asked}.",
  "check.adult.noneTitle": "Aucun domaine ne ressort nettement",
  "check.adult.noneText":
    "Vos réponses n'indiquent nettement aucun domaine en particulier. Mais les auto-évaluations laissent passer des choses : si vous vous interrogez sur vous-même depuis longtemps, votre propre ressenti compte, et vous pouvez tout de même demander une évaluation.",
  "check.adult.assessTitle": "Si vous souhaitez une évaluation",
  "check.adult.referral":
    "Demandez à un médecin de vous orienter vers un psychiatre ou un psychologue clinicien qui évalue les adultes (pour la lecture ou les nombres, un psychologue de l'éducation).",
  "check.adult.bring":
    "Apportez des exemples de votre enfance et de votre vie actuelle, vos bulletins scolaires si vous les avez et, si possible, venez avec quelqu'un qui vous a connu enfant : un parent, un frère ou une sœur plus âgé, ou une tante.",
  "check.adult.choice":
    "Un diagnostic peut vous aider à vous comprendre, à obtenir des aménagements au travail ou dans vos études, et à rencontrer d'autres personnes comme vous. C'est à vous de choisir d'en demander un ou non.",
  "check.adult.listsAnd": "répertorie des services vérifiés, par pays, et",
  "check.adult.answerLink": "la réponse d'ANDA sur le diagnostic à l'âge adulte",
  "check.adult.explainsMore": "en dit plus.",
  "check.adult.longerBefore": "Pour une auto-évaluation plus longue et plus détaillée, essayez",
  "check.adult.neuRafikiLink": "l'évaluation pour adultes de NeuRafiki",
  "check.adult.disclaimer": "Information générale, pas un diagnostic. Ce bilan n'a pas encore été testé dans une étude scientifique.",
}

export const pt: Draft = {
  "check.useEarly": "Use a verificação do desenvolvimento precoce",
  "check.useAdult": "Use a autoavaliação para adultos",
  "check.adultPrompt": "Tem dúvidas sobre si, já em adulto?",
  "check.start": "Começar",
  "check.back": "Voltar",
  "check.readAloud": "Ler em voz alta",
  "check.startAgain": "Recomeçar",
  "check.answersStay": "As suas respostas ficam neste telemóvel ou computador. A ANDA não as vê nem as guarda.",

  "check.early.title": "Verificação do desenvolvimento precoce",
  "check.early.intro":
    "Para uma criança dos 12 aos 36 meses. Cerca de 15 a 19 perguntas curtas sobre a forma como a criança brinca, comunica e reage, seguidas de próximos passos claros. Demora cerca de 5 minutos.",
  "check.early.notTest": "Isto não é um teste nem um diagnóstico. Só um profissional com formação pode avaliar uma criança.",
  "check.early.usualAnswer": "Responda de acordo com o que a criança costuma fazer. Pode responder «Not sure» (não tenho a certeza).",
  "check.early.ageQuestion": "Que idade tem a criança?",
  "check.early.chooseAge": "Escolha uma idade",
  "check.early.correctedAge":
    "Se a criança nasceu mais de 3 semanas antes do tempo, pergunte a um profissional de saúde se deve usar a idade corrigida.",
  "check.early.whoQuestion": "Quem está a responder? (opcional)",
  "check.early.preferNot": "Prefiro não dizer",
  "check.early.who.mother": "Mãe",
  "check.early.who.father": "Pai",
  "check.early.who.grandparent": "Avó ou avô",
  "check.early.who.relative": "Outro familiar",
  "check.early.who.nanny": "Ama ou cuidador",
  "check.early.who.teacher": "Professor ou educador",
  "check.early.who.other": "Outro",
  "check.early.about":
    "Escrito pela ANDA para famílias em África e no Sul global. Analisa os mesmos sinais precoces que as ferramentas de rastreio reconhecidas, pelas nossas próprias palavras, mas ainda não foi testado num estudo científico. Se está preocupado com uma criança de qualquer idade, consulte um profissional de saúde.",
  "check.early.months": "{n} meses",
  "check.early.monthsOneYear": "{n} meses (1 ano)",
  "check.early.monthsYears": "{n} meses ({years} anos)",
  "check.early.count": "Pergunta {n} de {total}",
  "check.early.nextSteps": "Os seus próximos passos",
  "check.early.hearingStrong": "Peça um exame à audição.",
  "check.early.hearingText":
    "Os problemas de audição podem parecer falta de resposta ou atraso na fala, e podem ser tratados.",
  "check.early.walkingStrong": "Andar:",
  "check.early.walkingText":
    "a maioria das crianças anda sozinha aos 18 meses. Peça a um profissional de saúde que verifique os movimentos e a força da criança.",
  "check.early.takeTitle": "O que levar à consulta",
  "check.early.childAge": "Idade da criança: {age}",
  "check.early.answeredBy": "Respondido por: {who}",
  "check.early.concernAreas": "Áreas em que a sua resposta indica uma preocupação:",
  "check.early.sometimesAreas": "Áreas em que respondeu «sometimes» (às vezes):",
  "check.early.unsureAreas": "Sem certeza sobre:",
  "check.early.unsureAdvice": "Pergunte a alguém que passe mais tempo com a criança, ou observe durante a próxima semana.",
  "check.early.videos":
    "Leve vídeos curtos, feitos com o telemóvel, de tudo aquilo de que não tem a certeza. Ajudam muito um profissional.",
  "check.early.whereTitle": "Onde ir",
  "check.early.whereStart":
    "Comece por um profissional de saúde, um centro de saúde ou um pediatra e peça uma avaliação do desenvolvimento.",
  "check.early.listsServices": "lista serviços verificados, por país.",
  "check.early.howAssess": "Como conseguir uma avaliação",
  "check.early.and": "e",
  "check.early.earlySigns": "os primeiros sinais de autismo",
  "check.early.fromAnswers": ", nas respostas revistas da ANDA.",
  "check.early.cdcBefore": "Para os marcos do desenvolvimento em cada área e em cada idade, consulte as",
  "check.early.cdcLink": "listas gratuitas «Learn the Signs. Act Early.» do CDC dos EUA",
  "check.early.disclaimer":
    "Esta verificação é informação geral, não um diagnóstico. Ainda não foi testada num estudo científico, por isso um resultado tranquilizador nunca pesa mais do que a sua própria preocupação: se está preocupado, consulte um profissional.",

  "check.adult.title": "Será que sou neurodivergente?",
  "check.adult.intro":
    "Uma autoavaliação para adultos que nunca foram avaliados. Muitas pessoas só começam a questionar-se por volta dos 30 ou 40 anos, muitas vezes quando um filho ou um familiar recebe um diagnóstico. {n} afirmações curtas sobre atenção, vida social, sentidos, leitura, números e movimento. Demora cerca de 7 minutos.",
  "check.adult.notDiagnosis": "Isto não é um diagnóstico. Só um profissional com formação o pode avaliar.",
  "check.adult.usualAnswer":
    "Responda de acordo com o que tem sido habitual para si ao longo dos anos, em comparação com as pessoas à sua volta na sua própria comunidade, e não num dia bom ou mau.",
  "check.adult.childPrompt": "As suas dúvidas são sobre uma criança pequena?",
  "check.adult.about":
    "Escrito pela ANDA pelas nossas próprias palavras, para adultos em África e no Sul global. Abrange as áreas analisadas nas avaliações de adultos, mas ainda não foi testado num estudo científico.",
  "check.adult.count": "{n} de {total}",
  "check.adult.childhood": "sobre a sua infância",
  "check.adult.resultTitle": "O que as suas respostas sugerem",
  "check.adult.crisis":
    "Se tem pensamentos de se magoar, contacte alguém agora: uma pessoa de confiança, o número de emergência local ou uma linha de crise gratuita para o seu país em",
  "check.adult.exploreBefore": "Estas áreas",
  "check.adult.exploreStrong": "merecem ser exploradas com um profissional",
  "check.adult.exploreAfter":
    "Isto não é um diagnóstico: muitas coisas podem explicar as mesmas experiências, e é comum que mais do que uma área apareça ao mesmo tempo.",
  "check.adult.answeredOften": "Respondeu «often» (muitas vezes) ou «very often» (muitíssimas vezes) a {present} de {asked}.",
  "check.adult.noneTitle": "Nenhuma área se destacou claramente",
  "check.adult.noneText":
    "As suas respostas não apontam claramente para nenhuma área em particular. Mas as autoavaliações deixam escapar coisas: se há muito tempo tem dúvidas sobre si, a sua própria perceção conta, e pode pedir uma avaliação na mesma.",
  "check.adult.assessTitle": "Se quiser uma avaliação",
  "check.adult.referral":
    "Peça a um médico que o encaminhe para um psiquiatra ou psicólogo clínico que avalie adultos (para a leitura ou os números, um psicólogo educacional).",
  "check.adult.bring":
    "Leve exemplos da sua infância e da sua vida atual, os registos escolares, se os tiver, e, se possível, alguém que o tenha conhecido em criança, como o pai ou a mãe, um irmão mais velho ou uma tia.",
  "check.adult.choice":
    "Um diagnóstico pode ajudá-lo a compreender-se, a obter adaptações no trabalho ou nos estudos e a encontrar outras pessoas como si. Procurar ou não um diagnóstico é uma escolha sua.",
  "check.adult.listsAnd": "lista serviços verificados, por país, e",
  "check.adult.answerLink": "a resposta da ANDA sobre o diagnóstico em adultos",
  "check.adult.explainsMore": "explica mais.",
  "check.adult.longerBefore": "Para uma autoavaliação mais longa e mais detalhada, experimente",
  "check.adult.neuRafikiLink": "a avaliação para adultos do NeuRafiki",
  "check.adult.disclaimer": "Informação geral, não um diagnóstico. Esta verificação ainda não foi testada num estudo científico.",
}
