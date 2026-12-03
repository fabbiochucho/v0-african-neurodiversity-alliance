// Quick check-in (self-test) page. English, then French and Portuguese drafts
// (machine translation, 2026-12-02, awaiting review by a native speaker).
// The questions, answer options and area names stay in English (lib/screening.ts, docs/TRANSLATIONS.md).
export const en = {
  "selftest.title": "Quick Neurodivergence Check-In",
  "selftest.intro": "A {n}-question starting point. It takes about a minute and is not a diagnosis or clinical screening tool.",
  "selftest.childPrompt": "Asking about a child aged 12 to 36 months?",
  "selftest.beforeStart": "Before you start",
  "selftest.whatItIs": "What this check-in is, and isn't",
  "selftest.notDiagnosis": "Not a diagnosis",
  "selftest.notDiagnosisText":
    "This is a brief, informal reflection tool, not a clinical or diagnostic instrument. It doesn't score risk levels or tell you whether you or someone you care for is neurodivergent. Only a qualified professional can do that.",
  "selftest.fullTitle": "Looking for the full assessment?",
  "selftest.fullText": "This {n}-question check-in is just a quick starting point. For a complete, in-depth neurodivergence assessment, visit",
  "selftest.start": "Start the check-in",
  "selftest.back": "Back",
  "selftest.progress": "Progress",
  "selftest.count": "{n} of {total}",
  "selftest.question": "Question {n}",
  "selftest.previous": "Previous",
  "selftest.percent": "{n}% Complete",
  "selftest.finish": "Finish",
  "selftest.next": "Next",
  "selftest.privacyTitle": "Privacy & cultural sensitivity",
  "selftest.privacyText":
    "Your answers stay in this browser tab and aren't saved or scored. This check-in is culturally adapted for African contexts and is meant purely as a starting point for reflection.",
  "selftest.thanks": "Thanks for taking a moment",
  "selftest.doneText":
    "This quick check-in isn't a diagnosis or a clinical screening tool, and it doesn't produce a risk score. If some of these questions felt familiar, that can simply be worth exploring further with a proper, in-depth assessment and a qualified professional.",
  "selftest.exploreFurther": "You might want to explore this further.",
  "selftest.neuRafikiText": "NeuRafiki offers a complete, in-depth neurodivergence assessment that goes far beyond this quick check-in.",
  "selftest.neuRafikiAction": "Take the full assessment on NeuRafiki",
  "selftest.supportText":
    "A good next step is connecting with a qualified professional or a local support community who can help you explore what you noticed today.",
  "selftest.supportAction": "Find Support Services",
  "selftest.retake": "Retake the check-in",
}

type Draft = Partial<Record<keyof typeof en, string>>

export const fr: Draft = {
  "selftest.title": "Bilan rapide sur la neurodivergence",
  "selftest.intro": "Un point de départ en {n} questions. Il prend environ une minute et n'est ni un diagnostic ni un outil de dépistage clinique.",
  "selftest.childPrompt": "Vos questions concernent un enfant de 12 à 36 mois ?",
  "selftest.beforeStart": "Avant de commencer",
  "selftest.whatItIs": "Ce que ce bilan est, et ce qu'il n'est pas",
  "selftest.notDiagnosis": "Pas un diagnostic",
  "selftest.notDiagnosisText":
    "C'est un outil de réflexion court et informel, pas un instrument clinique ou de diagnostic. Il n'évalue pas de niveau de risque et ne vous dit pas si vous, ou une personne dont vous vous occupez, êtes neurodivergent. Seul un professionnel qualifié peut le faire.",
  "selftest.fullTitle": "Vous cherchez l'évaluation complète ?",
  "selftest.fullText": "Ce bilan en {n} questions n'est qu'un point de départ rapide. Pour une évaluation complète et approfondie de la neurodivergence, rendez-vous sur",
  "selftest.start": "Commencer le bilan",
  "selftest.back": "Retour",
  "selftest.progress": "Progression",
  "selftest.count": "{n} sur {total}",
  "selftest.question": "Question {n}",
  "selftest.previous": "Précédent",
  "selftest.percent": "{n} % terminé",
  "selftest.finish": "Terminer",
  "selftest.next": "Suivant",
  "selftest.privacyTitle": "Confidentialité et respect des cultures",
  "selftest.privacyText":
    "Vos réponses restent dans cet onglet du navigateur ; elles ne sont ni enregistrées ni notées. Ce bilan est adapté aux contextes culturels africains et sert uniquement de point de départ pour réfléchir.",
  "selftest.thanks": "Merci d'avoir pris ce moment",
  "selftest.doneText":
    "Ce bilan rapide n'est ni un diagnostic ni un outil de dépistage clinique, et il ne produit pas de score de risque. Si certaines de ces questions vous ont semblé familières, cela peut simplement valoir la peine d'aller plus loin, avec une véritable évaluation approfondie et un professionnel qualifié.",
  "selftest.exploreFurther": "Vous voudrez peut-être aller plus loin.",
  "selftest.neuRafikiText": "NeuRafiki propose une évaluation complète et approfondie de la neurodivergence, qui va bien au-delà de ce bilan rapide.",
  "selftest.neuRafikiAction": "Faire l'évaluation complète sur NeuRafiki",
  "selftest.supportText":
    "Une bonne prochaine étape est de prendre contact avec un professionnel qualifié ou un groupe de soutien local, qui pourra vous aider à explorer ce que vous avez remarqué aujourd'hui.",
  "selftest.supportAction": "Trouver des services de soutien",
  "selftest.retake": "Refaire le bilan",
}

export const pt: Draft = {
  "selftest.title": "Verificação rápida sobre neurodivergência",
  "selftest.intro": "Um ponto de partida com {n} perguntas. Demora cerca de um minuto e não é um diagnóstico nem uma ferramenta de rastreio clínico.",
  "selftest.childPrompt": "As suas dúvidas são sobre uma criança dos 12 aos 36 meses?",
  "selftest.beforeStart": "Antes de começar",
  "selftest.whatItIs": "O que esta verificação é, e o que não é",
  "selftest.notDiagnosis": "Não é um diagnóstico",
  "selftest.notDiagnosisText":
    "Esta é uma ferramenta de reflexão breve e informal, não um instrumento clínico ou de diagnóstico. Não atribui níveis de risco nem lhe diz se é neurodivergente, ou se alguém de quem cuida o é. Só um profissional qualificado pode fazer isso.",
  "selftest.fullTitle": "Procura a avaliação completa?",
  "selftest.fullText": "Esta verificação com {n} perguntas é apenas um ponto de partida rápido. Para uma avaliação completa e aprofundada da neurodivergência, visite",
  "selftest.start": "Começar a verificação",
  "selftest.back": "Voltar",
  "selftest.progress": "Progresso",
  "selftest.count": "{n} de {total}",
  "selftest.question": "Pergunta {n}",
  "selftest.previous": "Anterior",
  "selftest.percent": "{n}% concluído",
  "selftest.finish": "Terminar",
  "selftest.next": "Seguinte",
  "selftest.privacyTitle": "Privacidade e sensibilidade cultural",
  "selftest.privacyText":
    "As suas respostas ficam neste separador do navegador e não são guardadas nem pontuadas. Esta verificação está adaptada culturalmente aos contextos africanos e serve apenas como ponto de partida para refletir.",
  "selftest.thanks": "Obrigado por ter dedicado este momento",
  "selftest.doneText":
    "Esta verificação rápida não é um diagnóstico nem uma ferramenta de rastreio clínico, e não produz uma pontuação de risco. Se algumas destas perguntas lhe pareceram familiares, pode simplesmente valer a pena explorar mais, com uma avaliação adequada e aprofundada e um profissional qualificado.",
  "selftest.exploreFurther": "Talvez queira explorar isto melhor.",
  "selftest.neuRafikiText": "O NeuRafiki oferece uma avaliação completa e aprofundada da neurodivergência, que vai muito além desta verificação rápida.",
  "selftest.neuRafikiAction": "Fazer a avaliação completa no NeuRafiki",
  "selftest.supportText":
    "Um bom passo seguinte é contactar um profissional qualificado ou uma comunidade de apoio local que o possa ajudar a explorar o que notou hoje.",
  "selftest.supportAction": "Encontrar serviços de apoio",
  "selftest.retake": "Repetir a verificação",
}
