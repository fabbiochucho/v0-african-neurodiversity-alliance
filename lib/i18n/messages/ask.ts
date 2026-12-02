// Ask pages. English, then French and Portuguese drafts
// (machine translation, 2026-12-02, awaiting review by a native speaker).
// ask.context.*, ask.review.* and ask.diagnosisNote repeat the English in lib/reviewed-answers.ts
// (CONTEXT_HEADING, REVIEW_LABEL, DIAGNOSIS_NOTE): change both together.
export const en = {
  "ask.metaTitle": "Ask a question | ANDA",
  "ask.metaDescription": "Answers written and checked by people at ANDA, and an expert for anything they don't cover.",
  "ask.title": "Ask a question",
  "ask.intro":
    "Answers here are written from WHO guidance and published research, and a second person at ANDA checks each one against its sources before it is published. Each answer says whether a clinician has reviewed it yet. If none covers your question, you can send it to ANDA. This is general guidance, not a diagnosis or treatment plan.",
  "ask.yourQuestion": "Your question",
  "ask.placeholder": "e.g. How can we make bedtime calmer?",
  "ask.search": "Search answers",
  "ask.privacy": "Please don't include names or health records.",
  "ask.countryLabel": "Local information for",
  "ask.noCountry": "No country (Africa-wide only)",
  "ask.answersHeading": "Reviewed answers",
  "ask.noAnswer": "No reviewed answer covers this yet",
  "ask.inPlace": "In {place}",
  "ask.context.myth": "What people often hear",
  "ask.context.local": "Where you live",
  "ask.sources": "Sources:",
  "ask.review.evidence":
    "Written from WHO guidance and published research, and checked by ANDA. Not yet reviewed by a clinician.",
  "ask.review.clinical": "Written from WHO guidance and published research, and reviewed by a clinician.",
  "ask.servicesIn": "Verified services in {place}",
  "ask.diagnosisNote":
    "This is general information, not a diagnosis. Only a qualified professional (a doctor, paediatrician, child psychologist, psychiatrist or developmental specialist) can assess and diagnose. If you're worried, ask a health worker or clinic for a referral, or find a service in ANDA's Find Support directory.",
  "ask.openDirectory": "Open Find Support",
  "ask.notWhatYouNeeded": "Not what you needed?",
  "ask.askExpert": "Ask an ANDA expert",
  "ask.signIn": "Sign in",
  "ask.signInRest": "to send this question to an ANDA expert. Their reply comes to your account.",
  "ask.mine": "Your questions and answers",
  "ask.wentWrong": "Something went wrong",
  "ask.sentBefore":
    "Sent. An ANDA expert will reply, usually within a few working days. We'll email you when they do, and you can read it under",
  "ask.sentLink": "your questions",
  "ask.expertLabel": "Question for an expert",
  "ask.expertHint":
    "Add any detail that helps (an age range, the setting), but no names or health records. ANDA keeps your question so an expert can answer it.",
  "ask.send": "Send to an expert",
  "ask.thanks": "Thank you.",
  "ask.helped": "Did this help?",
  "ask.yes": "Yes",
  "ask.no": "No",
}

type Draft = Partial<Record<keyof typeof en, string>>

export const fr: Draft = {
  "ask.metaTitle": "Poser une question | ANDA",
  "ask.metaDescription":
    "Des réponses rédigées et vérifiées par des personnes d'ANDA, et un expert pour tout ce qu'elles ne couvrent pas.",
  "ask.title": "Poser une question",
  "ask.intro":
    "Les réponses présentées ici sont rédigées à partir des recommandations de l'OMS et de travaux de recherche publiés, et une deuxième personne d'ANDA vérifie chacune d'elles par rapport à ses sources avant sa publication. Chaque réponse indique si un clinicien l'a déjà relue. Si aucune ne couvre votre question, vous pouvez l'envoyer à ANDA. Il s'agit de conseils généraux, pas d'un diagnostic ni d'un plan de traitement.",
  "ask.yourQuestion": "Votre question",
  "ask.placeholder": "p. ex. Comment rendre le coucher plus calme ?",
  "ask.search": "Chercher des réponses",
  "ask.privacy": "Merci de ne pas indiquer de noms ni de dossiers médicaux.",
  "ask.countryLabel": "Informations locales pour",
  "ask.noCountry": "Aucun pays (informations pour toute l'Afrique uniquement)",
  "ask.answersHeading": "Réponses vérifiées",
  "ask.noAnswer": "Aucune réponse vérifiée ne couvre encore cette question",
  "ask.inPlace": "Pays : {place}",
  "ask.context.myth": "Ce que l'on entend souvent",
  "ask.context.local": "Là où vous vivez",
  "ask.sources": "Sources :",
  "ask.review.evidence":
    "Rédigée à partir des recommandations de l'OMS et de travaux de recherche publiés, et vérifiée par ANDA. Pas encore relue par un clinicien.",
  "ask.review.clinical":
    "Rédigée à partir des recommandations de l'OMS et de travaux de recherche publiés, et relue par un clinicien.",
  "ask.servicesIn": "Services vérifiés : {place}",
  "ask.diagnosisNote":
    "Ce sont des informations générales, pas un diagnostic. Seul un professionnel qualifié (médecin, pédiatre, psychologue pour enfants, psychiatre ou spécialiste du développement) peut évaluer et poser un diagnostic. Si vous êtes inquiet, demandez à un agent de santé ou à un centre de santé de vous orienter, ou cherchez un service dans l'annuaire « Trouver de l'aide » d'ANDA.",
  "ask.openDirectory": "Ouvrir « Trouver de l'aide »",
  "ask.notWhatYouNeeded": "Ce n'est pas ce qu'il vous fallait ?",
  "ask.askExpert": "Demander à un expert ANDA",
  "ask.signIn": "Connectez-vous",
  "ask.signInRest": "pour envoyer cette question à un expert ANDA. Sa réponse arrivera dans votre compte.",
  "ask.mine": "Vos questions et réponses",
  "ask.wentWrong": "Une erreur s'est produite",
  "ask.sentBefore":
    "Envoyée. Un expert ANDA vous répondra, en général sous quelques jours ouvrables. Nous vous enverrons un e-mail à ce moment-là, et vous pourrez lire sa réponse dans",
  "ask.sentLink": "vos questions",
  "ask.expertLabel": "Question pour un expert",
  "ask.expertHint":
    "Ajoutez tout détail utile (une tranche d'âge, le contexte), mais pas de noms ni de dossiers médicaux. ANDA conserve votre question pour qu'un expert puisse y répondre.",
  "ask.send": "Envoyer à un expert",
  "ask.thanks": "Merci.",
  "ask.helped": "Cela vous a-t-il aidé ?",
  "ask.yes": "Oui",
  "ask.no": "Non",
}

export const pt: Draft = {
  "ask.metaTitle": "Fazer uma pergunta | ANDA",
  "ask.metaDescription":
    "Respostas escritas e verificadas por pessoas da ANDA, e um especialista para tudo o que elas não abrangem.",
  "ask.title": "Fazer uma pergunta",
  "ask.intro":
    "As respostas aqui apresentadas são escritas com base nas orientações da OMS e em investigação publicada, e uma segunda pessoa da ANDA verifica cada uma delas face às suas fontes antes de ser publicada. Cada resposta indica se já foi revista por um clínico. Se nenhuma abranger a sua pergunta, pode enviá-la à ANDA. Trata-se de orientação geral, não de um diagnóstico nem de um plano de tratamento.",
  "ask.yourQuestion": "A sua pergunta",
  "ask.placeholder": "p. ex. Como podemos tornar a hora de deitar mais calma?",
  "ask.search": "Procurar respostas",
  "ask.privacy": "Por favor, não inclua nomes nem registos de saúde.",
  "ask.countryLabel": "Informação local para",
  "ask.noCountry": "Nenhum país (apenas informação para toda a África)",
  "ask.answersHeading": "Respostas verificadas",
  "ask.noAnswer": "Ainda nenhuma resposta verificada abrange esta pergunta",
  "ask.inPlace": "País: {place}",
  "ask.context.myth": "O que se ouve muitas vezes",
  "ask.context.local": "Onde vive",
  "ask.sources": "Fontes:",
  "ask.review.evidence":
    "Escrita com base nas orientações da OMS e em investigação publicada, e verificada pela ANDA. Ainda não revista por um clínico.",
  "ask.review.clinical": "Escrita com base nas orientações da OMS e em investigação publicada, e revista por um clínico.",
  "ask.servicesIn": "Serviços verificados: {place}",
  "ask.diagnosisNote":
    "Esta é informação geral, não um diagnóstico. Só um profissional qualificado (médico, pediatra, psicólogo infantil, psiquiatra ou especialista em desenvolvimento) pode avaliar e diagnosticar. Se estiver preocupado, peça um encaminhamento a um profissional de saúde ou a uma clínica, ou procure um serviço no diretório «Encontrar apoio» da ANDA.",
  "ask.openDirectory": "Abrir «Encontrar apoio»",
  "ask.notWhatYouNeeded": "Não era o que precisava?",
  "ask.askExpert": "Perguntar a um especialista da ANDA",
  "ask.signIn": "Inicie sessão",
  "ask.signInRest": "para enviar esta pergunta a um especialista da ANDA. A resposta chega à sua conta.",
  "ask.mine": "As suas perguntas e respostas",
  "ask.wentWrong": "Algo correu mal",
  "ask.sentBefore":
    "Enviada. Um especialista da ANDA irá responder, normalmente dentro de alguns dias úteis. Enviaremos um e-mail quando isso acontecer, e poderá ler a resposta em",
  "ask.sentLink": "as suas perguntas",
  "ask.expertLabel": "Pergunta para um especialista",
  "ask.expertHint":
    "Acrescente qualquer pormenor que ajude (uma faixa etária, o contexto), mas sem nomes nem registos de saúde. A ANDA guarda a sua pergunta para que um especialista possa responder.",
  "ask.send": "Enviar a um especialista",
  "ask.thanks": "Obrigado.",
  "ask.helped": "Isto ajudou?",
  "ask.yes": "Sim",
  "ask.no": "Não",
}
