// Text built in lib files: journey summaries, timeline, reports, companion suggestions. English, then French and Portuguese drafts
// (machine translation, 2026-12-02, awaiting review by a native speaker).
// The English must stay exactly as the unit tests expect it. Keys ending in .one / .many are the singular and plural of one sentence.
export const en = {
  // lib/journey.ts: how a person is doing
  "gen.headline.noPlan": "No plan yet.",
  "gen.headline.noCheckins.one": "Working on {n} goal. No check-ins logged yet.",
  "gen.headline.noCheckins.many": "Working on {n} goals. No check-ins logged yet.",
  // {drift} is empty or one of the two gen.headline.drift… endings.
  "gen.headline.average.one": "Recent check-ins average {mean}/5 across {n} goal{drift}.",
  "gen.headline.average.many": "Recent check-ins average {mean}/5 across {n} goals{drift}.",
  "gen.headline.driftBetter": ", mostly doing better",
  "gen.headline.driftAttention": ", with some goals needing attention",
  "gen.achieved": "Achieved: {goal}",
  "gen.doingWell": "Doing well: {goal}",
  "gen.reason.needsAttention": "Needs attention (recent {n}/5)",
  "gen.reason.recent": "Recent {n}/5",
  "gen.next.firstPlan": "Create a first plan",
  "gen.next.firstCheckIn": 'Log a first check-in for "{goal}"',
  "gen.next.daysSince": "It's been {n} days since the last check-in",
  "gen.next.reviewAchieved": 'Review whether "{goal}" is achieved',
  "gen.next.monthlyReport": "Generate a monthly progress report",

  // lib/journey.ts: timeline
  "gen.tl.planCreated": "Plan created: {title}",
  "gen.tl.assessmentUsed": "Assessment results used to shape the plan",
  "gen.tl.goalsImported.one": "{n} goal came from a NeuRafiki assessment.",
  "gen.tl.goalsImported.many": "{n} goals came from a NeuRafiki assessment.",
  "gen.tl.goalSet": "Goal set: {goal}",
  "gen.tl.goalAchieved": "Goal achieved: {goal}",
  "gen.tl.checkIn": 'Check-in on "{goal}": {rating}/5',
  "gen.tl.quarterlyReport": "Quarterly report generated",
  "gen.tl.monthlyReport": "Monthly report generated",
  "gen.tl.profileUpdated": "Support profile updated",
  "gen.tl.recordAdded": "Record added",
  "gen.tl.snapshotSaved": "Progress snapshot saved",

  // lib/report-builder.ts
  "gen.report.period": "{start} to {stop}",
  "gen.report.compared": "{name}: {start} compared with {stop}",
  "gen.report.noGoalsToCompare": "No goals to compare yet.",
  "gen.report.observationsBetween": "Observations in between",
  "gen.report.noneRecorded": "None recorded.",
  "gen.report.professionalBetween": "Professional input and assessments in between",
  "gen.report.summary": "Summary",
  // {headline} is one of the gen.headline sentences.
  "gen.report.summaryLine.one": "{headline} {n} check-in in this period.",
  "gen.report.summaryLine.many": "{headline} {n} check-ins in this period.",
  "gen.report.goalsAndProgress": "Goals and progress",
  "gen.report.noGoals": "No goals yet.",
  "gen.report.observations": "Observations",
  "gen.report.noneThisWeek": "None recorded this week.",
  "gen.report.voiceEmpty": "Nothing recorded in this period. Add what {name} or their family says on the profile page.",
  "gen.report.whatChanged": "What changed",
  "gen.report.notEnough": "Not enough check-ins to compare yet.",
  "gen.report.noneInPeriod": "None recorded in this period.",
  "gen.report.professional": "Professional input and assessments",
  "gen.report.noneAdded": "None added in this period.",
  "gen.report.reviewDates": "Baseline, target and review dates",
  "gen.report.review": '{goal}: started from "{baseline}", aiming for "{target}".',
  "gen.report.reviewBy": '{goal}: started from "{baseline}", aiming for "{target}", review by {date}.',
  // {status} is a progress word (journey.status.…); {numbers} is empty or one of the two averages below.
  "gen.report.goalLine": "{goal}: {status}{numbers}",
  "gen.report.average": "(30-day average {n}/5)",
  "gen.report.averageWas": "(30-day average {n}/5, was {was})",
  "gen.report.family": "Family",
  "gen.report.voiceLine": "{who}: “{words}”",
  // {word} is higher, lower or about the same (the three keys below).
  "gen.report.changeNumbers": "{goal}: 30-day average {before} then, {after} now ({word}).",
  "gen.report.higher": "higher",
  "gen.report.lower": "lower",
  "gen.report.same": "about the same",
  // {before} and {after} are progress words (journey.status.…).
  "gen.report.changeWords": "{goal}: {before} then, {after} now.",

  // lib/companion-nudges.ts
  "gen.nudge.reviewWasDue":
    'The review date for "{goal}" was due on {date}. Next step: decide together whether it\'s achieved, needs more time, or should change.',
  "gen.nudge.reviewIsOn":
    'The review date for "{goal}" is on {date}. Next step: decide together whether it\'s achieved, needs more time, or should change.',
  "gen.nudge.stalled":
    '"{goal}" seems stuck lately. Next step: try a smaller first step, change when or where you practise, or talk it through with someone who supports {name}.',
  "gen.nudge.checkInWeek": 'How has "{goal}" gone this week? A quick check-in keeps {name}\'s journey up to date.',
  "gen.nudge.checkInFirst": 'No check-ins yet for "{goal}". Log how it\'s going to start seeing progress.',
  // {area} is the goal's area as saved, e.g. "Communication".
  "gen.nudge.encouragement":
    "{area} check-ins average {n}/5 over the last 30 days, up from {then}. That's real progress for {name}.",

  // lib/screening.ts ({areas} are the screening area names, kept in English)
  "gen.screening.areas": "Areas to look into: {areas}. Consider a professional assessment.",
  "gen.screening.none": "Nothing was marked as coming up often.",
  "gen.screening.notDiagnosis":
    "This is not a diagnosis or a clinical screening tool. It has no score and doesn't say whether anyone is neurodivergent. It only notes the areas you said come up often, so you know what might be worth looking into with a qualified professional.",
}

type Draft = Partial<Record<keyof typeof en, string>>

export const fr: Draft = {
  "gen.headline.noPlan": "Pas encore de plan.",
  "gen.headline.noCheckins.one": "{n} objectif en cours. Aucun point de suivi enregistré pour l'instant.",
  "gen.headline.noCheckins.many": "{n} objectifs en cours. Aucun point de suivi enregistré pour l'instant.",
  "gen.headline.average.one": "Les points de suivi récents sont en moyenne à {mean}/5 sur {n} objectif{drift}.",
  "gen.headline.average.many": "Les points de suivi récents sont en moyenne à {mean}/5 sur {n} objectifs{drift}.",
  "gen.headline.driftBetter": ", la plupart en progrès",
  "gen.headline.driftAttention": ", certains objectifs demandant de l'attention",
  "gen.achieved": "Atteint : {goal}",
  "gen.doingWell": "En bonne voie : {goal}",
  "gen.reason.needsAttention": "Demande de l'attention (récemment {n}/5)",
  "gen.reason.recent": "Récemment {n}/5",
  "gen.next.firstPlan": "Créer un premier plan",
  "gen.next.firstCheckIn": "Enregistrer un premier point de suivi pour « {goal} »",
  "gen.next.daysSince": "Le dernier point de suivi date d'il y a {n} jours",
  "gen.next.reviewAchieved": "Vérifier si « {goal} » est atteint",
  "gen.next.monthlyReport": "Générer un rapport mensuel de progression",

  "gen.tl.planCreated": "Plan créé : {title}",
  "gen.tl.assessmentUsed": "Résultats d'évaluation utilisés pour construire le plan",
  "gen.tl.goalsImported.one": "{n} objectif provient d'une évaluation NeuRafiki.",
  "gen.tl.goalsImported.many": "{n} objectifs proviennent d'une évaluation NeuRafiki.",
  "gen.tl.goalSet": "Objectif fixé : {goal}",
  "gen.tl.goalAchieved": "Objectif atteint : {goal}",
  "gen.tl.checkIn": "Point de suivi sur « {goal} » : {rating}/5",
  "gen.tl.quarterlyReport": "Rapport trimestriel généré",
  "gen.tl.monthlyReport": "Rapport mensuel généré",
  "gen.tl.profileUpdated": "Profil de soutien mis à jour",
  "gen.tl.recordAdded": "Élément ajouté",
  "gen.tl.snapshotSaved": "Instantané de progression enregistré",

  "gen.report.period": "Du {start} au {stop}",
  "gen.report.compared": "{name} : le {start} comparé au {stop}",
  "gen.report.noGoalsToCompare": "Pas encore d'objectifs à comparer.",
  "gen.report.observationsBetween": "Observations entre les deux dates",
  "gen.report.noneRecorded": "Rien d'enregistré.",
  "gen.report.professionalBetween": "Avis professionnels et évaluations entre les deux dates",
  "gen.report.summary": "Résumé",
  "gen.report.summaryLine.one": "{headline} {n} point de suivi sur cette période.",
  "gen.report.summaryLine.many": "{headline} {n} points de suivi sur cette période.",
  "gen.report.goalsAndProgress": "Objectifs et progression",
  "gen.report.noGoals": "Pas encore d'objectifs.",
  "gen.report.observations": "Observations",
  "gen.report.noneThisWeek": "Rien d'enregistré cette semaine.",
  "gen.report.voiceEmpty": "Rien d'enregistré sur cette période. Ajoutez ce que dit {name} ou sa famille sur la page du profil.",
  "gen.report.whatChanged": "Ce qui a changé",
  "gen.report.notEnough": "Pas encore assez de points de suivi pour comparer.",
  "gen.report.noneInPeriod": "Rien d'enregistré sur cette période.",
  "gen.report.professional": "Avis professionnels et évaluations",
  "gen.report.noneAdded": "Rien d'ajouté sur cette période.",
  "gen.report.reviewDates": "Point de départ, objectif visé et dates de révision",
  "gen.report.review": "{goal} : point de départ « {baseline} », objectif visé « {target} ».",
  "gen.report.reviewBy": "{goal} : point de départ « {baseline} », objectif visé « {target} », à revoir avant le {date}.",
  "gen.report.goalLine": "{goal} : {status}{numbers}",
  "gen.report.average": "(moyenne sur 30 jours {n}/5)",
  "gen.report.averageWas": "(moyenne sur 30 jours {n}/5, auparavant {was})",
  "gen.report.family": "Famille",
  "gen.report.voiceLine": "{who} : « {words} »",
  "gen.report.changeNumbers": "{goal} : moyenne sur 30 jours {before} avant, {after} maintenant ({word}).",
  "gen.report.higher": "plus haute",
  "gen.report.lower": "plus basse",
  "gen.report.same": "à peu près pareille",
  "gen.report.changeWords": "{goal} : {before} avant, {after} maintenant.",

  "gen.nudge.reviewWasDue":
    "La date de révision de « {goal} » était le {date}. Prochaine étape : décidez ensemble si l'objectif est atteint, s'il faut plus de temps ou s'il doit changer.",
  "gen.nudge.reviewIsOn":
    "La date de révision de « {goal} » est le {date}. Prochaine étape : décidez ensemble si l'objectif est atteint, s'il faut plus de temps ou s'il doit changer.",
  "gen.nudge.stalled":
    "« {goal} » semble bloqué ces derniers temps. Prochaine étape : essayez une première étape plus petite, changez le moment ou le lieu de la pratique, ou parlez-en avec une personne qui accompagne {name}.",
  "gen.nudge.checkInWeek": "Comment s'est passé « {goal} » cette semaine ? Un point de suivi rapide garde le parcours de {name} à jour.",
  "gen.nudge.checkInFirst": "Pas encore de point de suivi pour « {goal} ». Notez comment cela se passe pour commencer à voir les progrès.",
  "gen.nudge.encouragement":
    "{area} : les points de suivi sont en moyenne à {n}/5 sur les 30 derniers jours, contre {then} auparavant. C'est un vrai progrès pour {name}.",

  "gen.screening.areas": "Domaines à explorer : {areas}. Envisagez une évaluation professionnelle.",
  "gen.screening.none": "Rien n'a été indiqué comme fréquent.",
  "gen.screening.notDiagnosis":
    "Ceci n'est ni un diagnostic ni un outil de dépistage clinique. Il n'y a pas de score et cela ne dit pas si une personne est neurodivergente. Cela relève seulement les domaines que vous avez indiqués comme fréquents, pour que vous sachiez ce qu'il peut être utile d'explorer avec un professionnel qualifié.",
}

export const pt: Draft = {
  "gen.headline.noPlan": "Ainda sem plano.",
  "gen.headline.noCheckins.one": "{n} objetivo em curso. Ainda sem registos.",
  "gen.headline.noCheckins.many": "{n} objetivos em curso. Ainda sem registos.",
  "gen.headline.average.one": "Os registos recentes têm uma média de {mean}/5 em {n} objetivo{drift}.",
  "gen.headline.average.many": "Os registos recentes têm uma média de {mean}/5 em {n} objetivos{drift}.",
  "gen.headline.driftBetter": ", a maioria a melhorar",
  "gen.headline.driftAttention": ", com alguns objetivos a precisar de atenção",
  "gen.achieved": "Alcançado: {goal}",
  "gen.doingWell": "A correr bem: {goal}",
  "gen.reason.needsAttention": "Precisa de atenção (recente: {n}/5)",
  "gen.reason.recent": "Recente: {n}/5",
  "gen.next.firstPlan": "Criar um primeiro plano",
  "gen.next.firstCheckIn": "Fazer um primeiro registo para «{goal}»",
  "gen.next.daysSince": "Passaram {n} dias desde o último registo",
  "gen.next.reviewAchieved": "Ver se «{goal}» já foi alcançado",
  "gen.next.monthlyReport": "Gerar um relatório mensal de progresso",

  "gen.tl.planCreated": "Plano criado: {title}",
  "gen.tl.assessmentUsed": "Resultados de avaliação usados para definir o plano",
  "gen.tl.goalsImported.one": "{n} objetivo veio de uma avaliação NeuRafiki.",
  "gen.tl.goalsImported.many": "{n} objetivos vieram de uma avaliação NeuRafiki.",
  "gen.tl.goalSet": "Objetivo definido: {goal}",
  "gen.tl.goalAchieved": "Objetivo alcançado: {goal}",
  "gen.tl.checkIn": "Registo sobre «{goal}»: {rating}/5",
  "gen.tl.quarterlyReport": "Relatório trimestral gerado",
  "gen.tl.monthlyReport": "Relatório mensal gerado",
  "gen.tl.profileUpdated": "Perfil de apoio atualizado",
  "gen.tl.recordAdded": "Elemento adicionado",
  "gen.tl.snapshotSaved": "Instantâneo de progresso guardado",

  "gen.report.period": "De {start} a {stop}",
  "gen.report.compared": "{name}: {start} em comparação com {stop}",
  "gen.report.noGoalsToCompare": "Ainda não há objetivos para comparar.",
  "gen.report.observationsBetween": "Observações entre as duas datas",
  "gen.report.noneRecorded": "Nada registado.",
  "gen.report.professionalBetween": "Contributos profissionais e avaliações entre as duas datas",
  "gen.report.summary": "Resumo",
  "gen.report.summaryLine.one": "{headline} {n} registo neste período.",
  "gen.report.summaryLine.many": "{headline} {n} registos neste período.",
  "gen.report.goalsAndProgress": "Objetivos e progresso",
  "gen.report.noGoals": "Ainda sem objetivos.",
  "gen.report.observations": "Observações",
  "gen.report.noneThisWeek": "Nada registado esta semana.",
  "gen.report.voiceEmpty": "Nada registado neste período. Adicione o que {name} ou a sua família diz na página do perfil.",
  "gen.report.whatChanged": "O que mudou",
  "gen.report.notEnough": "Ainda não há registos suficientes para comparar.",
  "gen.report.noneInPeriod": "Nada registado neste período.",
  "gen.report.professional": "Contributos profissionais e avaliações",
  "gen.report.noneAdded": "Nada adicionado neste período.",
  "gen.report.reviewDates": "Ponto de partida, meta e datas de revisão",
  "gen.report.review": "{goal}: ponto de partida «{baseline}», meta «{target}».",
  "gen.report.reviewBy": "{goal}: ponto de partida «{baseline}», meta «{target}», rever até {date}.",
  "gen.report.goalLine": "{goal}: {status}{numbers}",
  "gen.report.average": "(média de 30 dias {n}/5)",
  "gen.report.averageWas": "(média de 30 dias {n}/5, antes {was})",
  "gen.report.family": "Família",
  "gen.report.voiceLine": "{who}: «{words}»",
  "gen.report.changeNumbers": "{goal}: média de 30 dias {before} antes, {after} agora ({word}).",
  "gen.report.higher": "mais alta",
  "gen.report.lower": "mais baixa",
  "gen.report.same": "mais ou menos igual",
  "gen.report.changeWords": "{goal}: {before} antes, {after} agora.",

  "gen.nudge.reviewWasDue":
    "A data de revisão de «{goal}» era a {date}. Próximo passo: decidam em conjunto se foi alcançado, se precisa de mais tempo ou se deve mudar.",
  "gen.nudge.reviewIsOn":
    "A data de revisão de «{goal}» é a {date}. Próximo passo: decidam em conjunto se foi alcançado, se precisa de mais tempo ou se deve mudar.",
  "gen.nudge.stalled":
    "«{goal}» parece parado ultimamente. Próximo passo: experimente um primeiro passo mais pequeno, mude a hora ou o local da prática, ou converse com alguém que apoia {name}.",
  "gen.nudge.checkInWeek": "Como correu «{goal}» esta semana? Um registo rápido mantém o percurso de {name} atualizado.",
  "gen.nudge.checkInFirst": "Ainda sem registos para «{goal}». Registe como está a correr para começar a ver o progresso.",
  "gen.nudge.encouragement":
    "{area}: os registos têm uma média de {n}/5 nos últimos 30 dias, acima de {then}. É um progresso real para {name}.",

  "gen.screening.areas": "Áreas a explorar: {areas}. Considere uma avaliação profissional.",
  "gen.screening.none": "Nada foi assinalado como frequente.",
  "gen.screening.notDiagnosis":
    "Isto não é um diagnóstico nem um instrumento de rastreio clínico. Não tem pontuação e não diz se alguém é neurodivergente. Apenas regista as áreas que indicou como frequentes, para saber o que pode valer a pena explorar com um profissional qualificado.",
}
