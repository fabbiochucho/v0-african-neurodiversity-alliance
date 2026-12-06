// Connect, welcome, import, newsletter and other small pages. English, then French and Portuguese drafts
// (machine translation, 2026-12-02, awaiting review by a native speaker).
import { describeScope } from "@/lib/federation/config"

export const en = {
  // /connect (consent screen for linking a NeuRafiki account)
  "connect.errorTitle": "Can't connect account",
  "connect.missingToken": "Missing connection token. Start the connection from NeuRafiki's account settings.",
  "connect.invalidToken": "This connection link is invalid or has expired. Please try connecting again from NeuRafiki.",
  "connect.title": "Connect your NeuRafiki account",
  "connect.question": "Connect your NeuRafiki account ({email}) to your Alliance account?",
  "connect.allows": "This will allow:",
  // The English lives in lib/federation/config.ts (also shown on Settings > Connections).
  "connect.scope.assessment_sync": describeScope("assessment_sync"),
  "connect.revoke": "You can revoke this connection at any time from Settings > Connections.",
  "connect.failed": "Failed to connect account",
  "connect.connecting": "Connecting...",
  "connect.submit": "Connect Account",

  // /welcome/from-neurafiki
  "welcome.title": "Welcome from NeuRafiki",
  "welcome.intro":
    "ANDA turns your NeuRafiki assessment into practical support: a support profile, goals and progress you can share with the people who help. Your NeuRafiki and ANDA plans stay separate.",
  "welcome.createAccount": "Create an ANDA account",
  "welcome.notEnabled": "Linking with NeuRafiki isn't switched on for this site yet. You can still create a support profile yourself.",
  "welcome.connectFirst": "To bring your assessment summary across, first connect your NeuRafiki account. You choose what's shared.",
  "welcome.connectButton": "Connect NeuRafiki",
  "welcome.summaryOnly":
    "Only a summary of your assessment results comes across (areas and levels as NeuRafiki reported them), never your individual answers. It's labelled as a NeuRafiki assessment in ANDA, not a diagnosis.",
  "welcome.where": "Where should the assessment summary go?",
  "welcome.legend": "Support profile",
  "welcome.addTo": "Add to {name}'s support profile",
  "welcome.startNew": "Start a new support profile",
  "welcome.namePlaceholder": "Name or nickname (optional)",
  "welcome.importing": "Importing...",
  "welcome.import": "Import the summary",
  "welcome.seePlans": "See ANDA plans",

  // /learners/import. The CSV column names are part of the file format and stay as they are.
  "import.title": "Bulk enrollment",
  "import.intro": "Add many learners at once from a CSV file.",
  "import.upgrade": "Enroll a whole class or caseload from one CSV file.",
  "import.failed": "Import failed",
  "import.download": "Download the CSV template",
  "import.columns": "(columns: name, age, gender, country, support_areas separated by semicolons).",
  "import.step2": "Fill it in, one learner per row, and upload it below.",
  "import.step3": "Check the report, then import the valid rows.",
  "import.remainingOne": "You can add {n} more learner on your plan (limit {limit}). Rows beyond that are reported, not added.",
  "import.remainingMany": "You can add {n} more learners on your plan (limit {limit}). Rows beyond that are reported, not added.",
  "import.fileLabel": "CSV file",
  "import.check": "Check file",
  "import.importOne": "Import {n} valid row",
  "import.importMany": "Import {n} valid rows",
  "import.importPlainOne": "Import valid row",
  "import.importPlainMany": "Import valid rows",
  // {file} is replaced on the page by the file name in bold.
  "import.summaryOne": "{file}: {valid} valid row, {errors} with problems.",
  "import.summaryMany": "{file}: {valid} valid rows, {errors} with problems.",
  "import.addedOne": "{n} learner added.",
  "import.addedMany": "{n} learners added.",
  "import.row": "Row",
  "import.problem": "Problem",

  // /people/new
  "people.new.title": "Create a support profile",
  "people.new.intro":
    "Describe the person you support in your own words. You don't need an assessment to start, and you can add an existing diagnosis or plan afterwards.",
  "people.new.assessmentNote": "First, who is the assessment about? After you save, you'll add the assessment you already have.",

  // /newsletter (after an unsubscribe link)
  "newsletter.doneTitle": "You're unsubscribed",
  "newsletter.failTitle": "That link didn't work",
  "newsletter.doneText":
    "You won't get the ANDA newsletter any more. This doesn't change your account or any other emails you've chosen.",
  "newsletter.failText":
    "The unsubscribe link may be incomplete. Use the link in your latest newsletter, or turn the newsletter off on your account's Privacy page.",
  "newsletter.settings": "Your email settings",

  // /ask/mine
  "askmine.title": "Your questions",
  "askmine.intro":
    "Questions you sent to an ANDA expert, and their replies. Replies are general guidance, not a diagnosis or treatment plan.",
  "askmine.askAnother": "Ask another question",
  "askmine.empty": "You haven't sent any questions yet.",
  "askmine.status.open": "Waiting for an expert",
  "askmine.status.answered": "Answered",
  "askmine.status.closed": "Closed",
  "askmine.sent": "Sent {date}",
  "askmine.expertReply": "Expert reply:",
  // Celebration days (components/season.tsx). {day} and {country} are names and stay in English.
  "season.newYear": "Happy New Year. Welcome to {year}.",
  "season.newYearEve": "Happy New Year's Eve. Thank you for everything you did in {year}.",
  "season.christmas": "Merry Christmas. Wishing you and your family a joyful day.",
  "season.christmasComing": "Christmas is coming: {n} days to go.",
  "season.christmasTomorrow": "Christmas is coming: it is tomorrow.",
  "season.holidays": "Season's greetings. Enjoy the holidays.",
  "season.easter": "Happy Easter. Wishing you and your family a joyful day.",
  "season.easterMonday": "Happy Easter Monday. Enjoy the holiday.",

  "season.eid": "Eid Mubarak. Wishing you and your family a blessed day.",
  "season.national": "Happy {day}. Celebrating with everyone in {country}.",
  "season.hide": "Hide this greeting",
}

type Draft = Partial<Record<keyof typeof en, string>>

export const fr: Draft = {
  "connect.errorTitle": "Impossible de connecter le compte",
  "connect.missingToken": "Jeton de connexion manquant. Lancez la connexion depuis les paramètres de votre compte NeuRafiki.",
  "connect.invalidToken": "Ce lien de connexion n'est pas valide ou a expiré. Veuillez relancer la connexion depuis NeuRafiki.",
  "connect.title": "Connecter votre compte NeuRafiki",
  "connect.question": "Connecter votre compte NeuRafiki ({email}) à votre compte Alliance ?",
  "connect.allows": "Cela permettra de :",
  "connect.scope.assessment_sync": "Importer les résultats de vos évaluations NeuRafiki terminées dans votre profil PEI Alliance",
  "connect.revoke": "Vous pouvez révoquer cette connexion à tout moment dans Paramètres > Connexions.",
  "connect.failed": "La connexion du compte a échoué",
  "connect.connecting": "Connexion...",
  "connect.submit": "Connecter le compte",

  "welcome.title": "Bienvenue depuis NeuRafiki",
  "welcome.intro":
    "ANDA transforme votre évaluation NeuRafiki en soutien concret : un profil de soutien, des objectifs et des progrès que vous pouvez partager avec les personnes qui vous aident. Vos formules NeuRafiki et ANDA restent séparées.",
  "welcome.createAccount": "Créer un compte ANDA",
  "welcome.notEnabled":
    "La liaison avec NeuRafiki n'est pas encore activée sur ce site. Vous pouvez tout de même créer vous-même un profil de soutien.",
  "welcome.connectFirst":
    "Pour transférer le résumé de votre évaluation, connectez d'abord votre compte NeuRafiki. C'est vous qui choisissez ce qui est partagé.",
  "welcome.connectButton": "Connecter NeuRafiki",
  "welcome.summaryOnly":
    "Seul un résumé des résultats de votre évaluation est transféré (les domaines et les niveaux tels que NeuRafiki les a indiqués), jamais vos réponses individuelles. Dans ANDA, il est présenté comme une évaluation NeuRafiki, et non comme un diagnostic.",
  "welcome.where": "Où le résumé de l'évaluation doit-il aller ?",
  "welcome.legend": "Profil de soutien",
  "welcome.addTo": "Ajouter au profil de soutien de {name}",
  "welcome.startNew": "Créer un nouveau profil de soutien",
  "welcome.namePlaceholder": "Nom ou surnom (facultatif)",
  "welcome.importing": "Importation...",
  "welcome.import": "Importer le résumé",
  "welcome.seePlans": "Voir les formules ANDA",

  "import.title": "Inscription groupée",
  "import.intro": "Ajoutez de nombreux apprenants en une fois à partir d'un fichier CSV.",
  "import.upgrade": "Inscrivez toute une classe ou tous les apprenants que vous suivez à partir d'un seul fichier CSV.",
  "import.failed": "L'importation a échoué",
  "import.download": "Téléchargez le modèle CSV",
  "import.columns": "(colonnes : name, age, gender, country, support_areas séparés par des points-virgules).",
  "import.step2": "Remplissez-le, un apprenant par ligne, puis envoyez-le ci-dessous.",
  "import.step3": "Vérifiez le rapport, puis importez les lignes valides.",
  "import.remainingOne":
    "Vous pouvez encore ajouter {n} apprenant avec votre formule (limite : {limit}). Les lignes au-delà sont signalées, mais pas ajoutées.",
  "import.remainingMany":
    "Vous pouvez encore ajouter {n} apprenants avec votre formule (limite : {limit}). Les lignes au-delà sont signalées, mais pas ajoutées.",
  "import.fileLabel": "Fichier CSV",
  "import.check": "Vérifier le fichier",
  "import.importOne": "Importer {n} ligne valide",
  "import.importMany": "Importer {n} lignes valides",
  "import.importPlainOne": "Importer la ligne valide",
  "import.importPlainMany": "Importer les lignes valides",
  "import.summaryOne": "{file} : {valid} ligne valide, {errors} avec des problèmes.",
  "import.summaryMany": "{file} : {valid} lignes valides, {errors} avec des problèmes.",
  "import.addedOne": "{n} apprenant ajouté.",
  "import.addedMany": "{n} apprenants ajoutés.",
  "import.row": "Ligne",
  "import.problem": "Problème",

  "people.new.title": "Créer un profil de soutien",
  "people.new.intro":
    "Décrivez la personne que vous accompagnez avec vos propres mots. Vous n'avez pas besoin d'une évaluation pour commencer, et vous pourrez ajouter ensuite un diagnostic ou un plan existant.",
  "people.new.assessmentNote":
    "D'abord, qui l'évaluation concerne-t-elle ? Après l'enregistrement, vous ajouterez l'évaluation que vous avez déjà.",

  "newsletter.doneTitle": "Vous êtes désabonné",
  "newsletter.failTitle": "Ce lien n'a pas fonctionné",
  "newsletter.doneText":
    "Vous ne recevrez plus la lettre d'information d'ANDA. Cela ne change rien à votre compte ni aux autres e-mails que vous avez choisis.",
  "newsletter.failText":
    "Le lien de désabonnement est peut-être incomplet. Utilisez le lien de votre dernière lettre d'information, ou désactivez la lettre d'information sur la page Confidentialité de votre compte.",
  "newsletter.settings": "Vos paramètres d'e-mail",

  "askmine.title": "Vos questions",
  "askmine.intro":
    "Les questions que vous avez envoyées à un expert ANDA, et ses réponses. Les réponses sont des conseils généraux, pas un diagnostic ni un plan de traitement.",
  "askmine.askAnother": "Poser une autre question",
  "askmine.empty": "Vous n'avez encore envoyé aucune question.",
  "askmine.status.open": "En attente d'un expert",
  "askmine.status.answered": "Répondue",
  "askmine.status.closed": "Fermée",
  "askmine.sent": "Envoyée le {date}",
  "askmine.expertReply": "Réponse de l'expert :",
  // Celebration days
  "season.newYear": "Bonne année. Bienvenue en {year}.",
  "season.newYearEve": "Bon réveillon. Merci pour tout ce que vous avez fait en {year}.",
  "season.christmas": "Joyeux Noël. Nous vous souhaitons, à vous et à votre famille, une belle journée.",
  "season.christmasComing": "Noël approche : plus que {n} jours.",
  "season.christmasTomorrow": "Noël approche : c'est demain.",
  "season.holidays": "Joyeuses fêtes. Profitez bien de ces jours de fête.",
  "season.easter": "Joyeuses Pâques. Nous vous souhaitons, à vous et à votre famille, une belle journée.",
  "season.easterMonday": "Bon lundi de Pâques. Profitez bien de ce jour férié.",

  "season.eid": "Aïd Moubarak. Nous vous souhaitons, à vous et à votre famille, une journée bénie.",
  "season.national": "{day} ({country}) : bonne fête à toutes et à tous.",
  "season.hide": "Masquer ce message",
}

export const pt: Draft = {
  "connect.errorTitle": "Não é possível ligar a conta",
  "connect.missingToken": "Falta o código de ligação. Inicie a ligação a partir das definições da sua conta NeuRafiki.",
  "connect.invalidToken": "Esta ligação é inválida ou expirou. Tente ligar novamente a partir do NeuRafiki.",
  "connect.title": "Ligar a sua conta NeuRafiki",
  "connect.question": "Ligar a sua conta NeuRafiki ({email}) à sua conta Alliance?",
  "connect.allows": "Isto vai permitir:",
  "connect.scope.assessment_sync": "Importar os resultados das suas avaliações NeuRafiki concluídas para o seu perfil PEI na Alliance",
  "connect.revoke": "Pode revogar esta ligação em qualquer altura em Definições > Ligações.",
  "connect.failed": "Não foi possível ligar a conta",
  "connect.connecting": "A ligar...",
  "connect.submit": "Ligar a conta",

  "welcome.title": "Bem-vindo, vindo do NeuRafiki",
  "welcome.intro":
    "A ANDA transforma a sua avaliação NeuRafiki em apoio prático: um perfil de apoio, objetivos e progressos que pode partilhar com as pessoas que ajudam. Os seus planos NeuRafiki e ANDA continuam separados.",
  "welcome.createAccount": "Criar uma conta ANDA",
  "welcome.notEnabled":
    "A ligação ao NeuRafiki ainda não está ativada neste site. Pode, mesmo assim, criar um perfil de apoio por si.",
  "welcome.connectFirst":
    "Para trazer o resumo da sua avaliação, ligue primeiro a sua conta NeuRafiki. É você quem escolhe o que é partilhado.",
  "welcome.connectButton": "Ligar o NeuRafiki",
  "welcome.summaryOnly":
    "Só é transferido um resumo dos resultados da sua avaliação (áreas e níveis tal como o NeuRafiki os indicou), nunca as suas respostas individuais. Na ANDA, aparece identificado como uma avaliação NeuRafiki, não como um diagnóstico.",
  "welcome.where": "Para onde deve ir o resumo da avaliação?",
  "welcome.legend": "Perfil de apoio",
  "welcome.addTo": "Adicionar ao perfil de apoio de {name}",
  "welcome.startNew": "Criar um novo perfil de apoio",
  "welcome.namePlaceholder": "Nome ou alcunha (opcional)",
  "welcome.importing": "A importar...",
  "welcome.import": "Importar o resumo",
  "welcome.seePlans": "Ver os planos da ANDA",

  "import.title": "Inscrição em grupo",
  "import.intro": "Adicione muitos alunos de uma só vez a partir de um ficheiro CSV.",
  "import.upgrade": "Inscreva uma turma inteira ou todos os alunos que acompanha a partir de um único ficheiro CSV.",
  "import.failed": "A importação falhou",
  "import.download": "Descarregue o modelo CSV",
  "import.columns": "(colunas: name, age, gender, country, support_areas separadas por ponto e vírgula).",
  "import.step2": "Preencha-o, um aluno por linha, e carregue-o abaixo.",
  "import.step3": "Verifique o relatório e depois importe as linhas válidas.",
  "import.remainingOne":
    "Pode adicionar mais {n} aluno no seu plano (limite: {limit}). As linhas para além disso são indicadas no relatório, mas não são adicionadas.",
  "import.remainingMany":
    "Pode adicionar mais {n} alunos no seu plano (limite: {limit}). As linhas para além disso são indicadas no relatório, mas não são adicionadas.",
  "import.fileLabel": "Ficheiro CSV",
  "import.check": "Verificar o ficheiro",
  "import.importOne": "Importar {n} linha válida",
  "import.importMany": "Importar {n} linhas válidas",
  "import.importPlainOne": "Importar a linha válida",
  "import.importPlainMany": "Importar as linhas válidas",
  "import.summaryOne": "{file}: {valid} linha válida, {errors} com problemas.",
  "import.summaryMany": "{file}: {valid} linhas válidas, {errors} com problemas.",
  "import.addedOne": "{n} aluno adicionado.",
  "import.addedMany": "{n} alunos adicionados.",
  "import.row": "Linha",
  "import.problem": "Problema",

  "people.new.title": "Criar um perfil de apoio",
  "people.new.intro":
    "Descreva a pessoa que apoia pelas suas próprias palavras. Não precisa de uma avaliação para começar, e pode acrescentar depois um diagnóstico ou um plano que já exista.",
  "people.new.assessmentNote": "Primeiro, sobre quem é a avaliação? Depois de guardar, vai adicionar a avaliação que já tem.",

  "newsletter.doneTitle": "A sua subscrição foi cancelada",
  "newsletter.failTitle": "Essa ligação não funcionou",
  "newsletter.doneText":
    "Vai deixar de receber a newsletter da ANDA. Isto não altera a sua conta nem os outros e-mails que escolheu.",
  "newsletter.failText":
    "A ligação para cancelar a subscrição pode estar incompleta. Use a ligação da sua newsletter mais recente, ou desative a newsletter na página Privacidade da sua conta.",
  "newsletter.settings": "As suas definições de e-mail",

  "askmine.title": "As suas perguntas",
  "askmine.intro":
    "As perguntas que enviou a um especialista da ANDA, e as respostas. As respostas são orientações gerais, não um diagnóstico nem um plano de tratamento.",
  "askmine.askAnother": "Fazer outra pergunta",
  "askmine.empty": "Ainda não enviou nenhuma pergunta.",
  "askmine.status.open": "À espera de um especialista",
  "askmine.status.answered": "Respondida",
  "askmine.status.closed": "Fechada",
  "askmine.sent": "Enviada em {date}",
  "askmine.expertReply": "Resposta do especialista:",
  // Celebration days
  "season.newYear": "Feliz Ano Novo. Boas-vindas a {year}.",
  "season.newYearEve": "Feliz véspera de Ano Novo. Obrigado por tudo o que fez em {year}.",
  "season.christmas": "Feliz Natal. Desejamos-lhe a si e à sua família um dia cheio de alegria.",
  "season.christmasComing": "O Natal está a chegar: faltam {n} dias.",
  "season.christmasTomorrow": "O Natal está a chegar: é amanhã.",
  "season.holidays": "Boas Festas. Aproveite os feriados.",
  "season.easter": "Feliz Páscoa. Desejamos-lhe a si e à sua família um dia cheio de alegria.",
  "season.easterMonday": "Feliz segunda-feira de Páscoa. Aproveite o feriado.",

  "season.eid": "Eid Mubarak. Desejamos-lhe a si e à sua família um dia abençoado.",
  "season.national": "{day} ({country}): boa festa a todas e a todos.",
  "season.hide": "Ocultar esta mensagem",
}
