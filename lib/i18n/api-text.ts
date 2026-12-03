// Error and status sentences that API routes send back, in French and Portuguese
// (the other languages keep theirs in lib/i18n/locales/<code>.json under "api.<textId>").
// Keyed by the exact English sentence, so a route keeps its English wording as the argument:
//   { error: await te("Please sign in again.") }
// A sentence with no entry is sent in English. Codes the browser compares against
// ("consent_required", code: "upgrade_required") never go through here.

import { CRISIS_RESPONSE } from "@/lib/companion"
import { extraText, SAFETY_REVIEWED_LANGUAGES, textId } from "@/lib/i18n"

type Vars = Record<string, string | number>

const SAVE = "Something didn't save. Your information is still here. Try again."

export const API_TEXT: Record<"fr" | "pt", Record<string, string>> = {
  fr: {
    // Telegram bot messages (lib/telegram.ts and the webhook route).
    "That link has expired or was already used. On ANDA, open Your account and choose \"Link Telegram\" again.":
      "Ce lien a expiré ou a déjà été utilisé. Sur ANDA, ouvrez Votre compte et choisissez à nouveau \"Lier Telegram\".",
    "Linked to your ANDA account. Expert replies will come here too.":
      "Lié à votre compte ANDA. Les réponses des experts arriveront aussi ici.",
    "ANDA (African Neurodiversity Alliance) on Telegram.\n\nType a question, for example: How can we make bedtime calmer?\nYou'll get answers ANDA wrote from WHO guidance and research and checked against their sources. If none covers it, you can send it to ANDA.\n\n/mine your questions for an expert\n/stop unlink this chat from your ANDA account\n\nGeneral guidance, not a diagnosis. Please don't send names or health records.":
      "ANDA (African Neurodiversity Alliance) sur Telegram.\n\nÉcrivez une question, par exemple : Comment rendre le coucher plus calme ?\nVous recevrez des réponses rédigées par ANDA à partir des recommandations de l'OMS et de la recherche, et vérifiées par rapport à leurs sources. Si aucune ne convient, vous pouvez envoyer votre question à ANDA.\n\n/mine vos questions pour un expert\n/stop délier cette conversation de votre compte ANDA\n\nConseils généraux, pas un diagnostic. Merci de ne pas envoyer de noms ni de dossiers médicaux.",
    "This chat isn't linked to an ANDA account.":
      "Cette conversation n'est pas liée à un compte ANDA.",
    "Unlinked. ANDA won't send anything more to this chat. You can still type questions to search the reviewed answers.":
      "Conversation déliée. ANDA n'enverra plus rien dans cette conversation. Vous pouvez toujours écrire des questions pour chercher dans les réponses vérifiées.",
    "To send a question to an ANDA expert, first link this chat: sign in at ANDA, open Your account, choose \"Link Telegram\" and follow the link.":
      "Pour envoyer une question à un expert ANDA, liez d'abord cette conversation : connectez-vous sur ANDA, ouvrez Votre compte, choisissez \"Lier Telegram\" et suivez le lien.",
    "In the last 90 days: {open} waiting for an expert, {answered} answered. Read all replies on ANDA under Ask a question → Your questions.":
      "Au cours des 90 derniers jours : {open} en attente d'un expert, {answered} avec réponse. Lisez toutes les réponses sur ANDA, dans Poser une question → Vos questions.",
    "Not what you needed?":
      "Ce n'est pas ce qu'il vous fallait ?",
    "No reviewed answer covers this yet.":
      "Aucune réponse vérifiée ne couvre encore ce sujet.",
    "Thank you.":
      "Merci.",
    "Type your question first, then press the button.":
      "Écrivez d'abord votre question, puis appuyez sur le bouton.",
    "Sent. An ANDA expert will reply here, usually within a few working days.":
      "Envoyé. Un expert ANDA vous répondra ici, généralement en quelques jours ouvrés.",
    "This helped":
      "Cela m'a aidé",
    "It didn't help":
      "Cela ne m'a pas aidé",
    "Send to an ANDA expert":
      "Envoyer à un expert ANDA",
    // Safety text: machine draft, to be checked by a native speaker and a clinician.
    [CRISIS_RESPONSE]: "Il semble que quelqu'un soit peut-être en danger ou traverse quelque chose de très difficile. Je suis une IA et je ne peux pas aider en toute sécurité dans cette situation, mais des personnes le peuvent :\n\n- Si quelqu'un est en danger immédiat, appelez votre numéro d'urgence local ou rendez-vous immédiatement à l'hôpital le plus proche.\n- Trouvez une ligne d'écoute gratuite et confidentielle pour votre pays sur https://findahelpline.com.\n- Parlez à une personne de confiance près de vous et dites-lui ce qui se passe.\n- L'annuaire « Trouver de l'aide » d'ANDA (/directory) répertorie des organisations locales qui peuvent peut-être vous aider.\n\nVous n'avez pas à affronter cela seul(e).",
    "I can't help with that one. If this is about someone's safety, please contact local emergency services or find a crisis line at https://findahelpline.com.":
      "Je ne peux pas vous aider sur ce point. S'il s'agit de la sécurité de quelqu'un, contactez les services d'urgence locaux ou trouvez une ligne d'écoute sur https://findahelpline.com.",
    // Same wording as state.saveFailed / error.title + error.body.
    [SAVE]: "Une information n'a pas été enregistrée. Vos données sont toujours là. Réessayez.",
    "That didn't save. Try again.": "L'enregistrement n'a pas abouti. Réessayez.",
    "Please sign in again.": "Veuillez vous reconnecter.",
    "Not found": "Introuvable",
    Forbidden: "Accès non autorisé",
    "Learner not found": "Apprenant introuvable",
    "Report not found": "Rapport introuvable",
    "Invite not found": "Invitation introuvable",
    "No IEPs found": "Aucun plan trouvé",
    "No IEPs found for this learner": "Aucun plan trouvé pour cet apprenant",
    "Missing required fields": "Des champs obligatoires sont manquants",
    "Invalid request": "Demande non valide",
    "Invalid input": "Saisie non valide",
    "Invalid status": "Statut non valide",
    "Invalid feedback": "Avis non valide",
    "Invalid conversation": "Conversation non valide",
    "Invalid subscription tier": "Formule non valide",
    "Unknown kind": "Type inconnu",
    "Unknown mode": "Mode inconnu",
    "Unknown record": "Type de document inconnu",
    "Unknown screening kind": "Type de dépistage inconnu",
    "Choose on or off.": "Choisissez activé ou désactivé.",
    "Choose a role.": "Choisissez un rôle.",
    "Choose a language.": "Choisissez une langue.",
    "Choose an education context.": "Choisissez un contexte éducatif.",
    "Choose a section and write something.": "Choisissez une section et écrivez quelque chose.",
    "Write the goal.": "Écrivez l'objectif.",
    "Write something.": "Écrivez quelque chose.",
    "Answer every question.": "Répondez à toutes les questions.",
    "Add their name or a nickname.": "Ajoutez son nom ou un surnom.",
    "Fill in at least one section (each up to 2000 characters).": "Remplissez au moins une section (2000 caractères maximum chacune).",
    "Enter a valid email address.": "Saisissez une adresse e-mail valide.",
    "Enter a valid email and role.": "Saisissez une adresse e-mail et un rôle valides.",
    "You can't invite yourself.": "Vous ne pouvez pas vous inviter vous-même.",
    "That person is already invited.": "Cette personne est déjà invitée.",
    "You don't have permission to invite people to this team.": "Vous n'avez pas l'autorisation d'inviter des personnes dans cette équipe.",
    "Only the learner's owner can change permissions.": "Seule la personne responsable de l'apprenant peut modifier les autorisations.",
    "You need manage-plan rights to draft this plan.": "Il vous faut le droit de gérer le plan pour le rédiger.",
    "The learner's owner needs to start the plan first.": "La personne responsable de l'apprenant doit d'abord commencer le plan.",
    "No template goals match the support areas on file. Add goals yourself in Review.":
      "Aucun objectif modèle ne correspond aux domaines de soutien enregistrés. Ajoutez vous-même des objectifs dans Révision.",
    "No check-ins in the last 30 days to snapshot yet.": "Aucun bilan sur les 30 derniers jours à résumer pour l'instant.",
    "The email you typed doesn't match your account.": "L'adresse e-mail saisie ne correspond pas à votre compte.",
    "Account deletion isn't available right now. Nothing was deleted.": "La suppression du compte n'est pas disponible pour le moment. Rien n'a été supprimé.",
    "Something went wrong while deleting. Some data may already be removed; please try again or contact us.":
      "Un problème est survenu pendant la suppression. Certaines données ont peut-être déjà été supprimées ; réessayez ou contactez-nous.",
    "Logo must be a PNG, JPEG or WebP image.": "Le logo doit être une image PNG, JPEG ou WebP.",
    "Logo must be 512 KB or smaller.": "Le logo doit faire 512 Ko au maximum.",
    "Files must be PDF, PNG or JPEG.": "Les fichiers doivent être au format PDF, PNG ou JPEG.",
    "Files must be 10 MB or smaller.": "Les fichiers doivent faire 10 Mo au maximum.",
    "Upload a CSV file under 1 MB.": "Envoyez un fichier CSV de moins de 1 Mo.",
    "A valid donation amount is required": "Indiquez un montant de don valide",
    "Failed to send email": "L'e-mail n'a pas pu être envoyé",
    "Email isn't set up yet. Please try again later.": "L'envoi d'e-mails n'est pas encore configuré. Réessayez plus tard.",
    "Couldn't subscribe right now. Please try again.": "L'inscription n'a pas abouti pour le moment. Réessayez.",
    "Couldn't send the confirmation email. Please try again.": "L'e-mail de confirmation n'a pas pu être envoyé. Réessayez.",
    "Check your inbox to confirm your subscription.": "Consultez votre boîte de réception pour confirmer votre inscription.",
    "AI chat isn't configured yet.": "Le chat IA n'est pas encore configuré.",
    "AI chat is unavailable right now.": "Le chat IA est indisponible pour le moment.",
    "AI chat is busy or has reached today's limit. Please try again later.": "Le chat IA est très sollicité ou a atteint la limite du jour. Réessayez plus tard.",
    "You've reached today's AI chat limit. It resets over the next 24 hours.": "Vous avez atteint la limite du chat IA pour aujourd'hui. Elle se réinitialise au cours des prochaines 24 heures.",
    "Please wait a minute before sending another message.": "Veuillez patienter une minute avant d'envoyer un autre message.",
    "AI drafting isn't switched on.": "La rédaction par IA n'est pas activée.",
    "AI couldn't draft this plan. Use templates instead.": "L'IA n'a pas pu rédiger ce plan. Utilisez plutôt les modèles.",
    "AI drafting is unavailable right now. Use templates instead.": "La rédaction par IA est indisponible pour le moment. Utilisez plutôt les modèles.",
    "AI drafting returned nothing usable. Use templates instead.": "La rédaction par IA n'a rien donné d'utilisable. Utilisez plutôt les modèles.",
    "AI chat is part of the Pro plan.": "Le chat IA fait partie de la formule Pro.",
    "AI-drafted plans are part of the Pro plan.": "Les plans rédigés par IA font partie de la formule Pro.",
    "Custom branding is part of the Pro plan.": "La personnalisation de l'image de marque fait partie de la formule Pro.",
    "Support teams are part of the Pro plan.": "Les équipes de soutien font partie de la formule Pro.",
    "Emailing reports is part of the Pro plan.": "L'envoi de rapports par e-mail fait partie de la formule Pro.",
    "Progress reports are part of a paid plan.": "Les rapports de progrès font partie des formules payantes.",
    "In-depth assessment results are part of the Premium plan.": "Les résultats d'évaluation approfondis font partie de la formule Premium.",
    "Bulk enrollment is part of the Institutional plan.": "L'inscription groupée fait partie de la formule Institutionnelle.",
    "Exporting your support teams is part of the Institutional plan.": "L'export de vos équipes de soutien fait partie de la formule Institutionnelle.",
    "Spreadsheet exports are part of the Pro plan. You can download everything as one JSON file on any plan.":
      "Les exports pour tableur font partie de la formule Pro. Vous pouvez tout télécharger en un seul fichier JSON avec n'importe quelle formule.",
    "Your plan allows 1 learner profile. Upgrade to add more.": "Votre formule permet 1 profil d'apprenant. Passez à une formule supérieure pour en ajouter.",
    "Your plan allows {n} learner profiles. Upgrade to add more.": "Votre formule permet {n} profils d'apprenant. Passez à une formule supérieure pour en ajouter.",
    "Your plan includes 1 learner profile.": "Votre formule comprend 1 profil d'apprenant.",
    "Your plan includes {n} learner profiles.": "Votre formule comprend {n} profils d'apprenant.",
    // Sentences that come from lib/ (features, branding, team-permissions, learner-records, expert-queue).
    "This feature is switched off at the moment. Please try again later.": "Cette fonctionnalité est désactivée pour le moment. Réessayez plus tard.",
    "Pick a colour in #RRGGBB format.": "Choisissez une couleur au format #RRGGBB.",
    "Choose at least one permission.": "Choisissez au moins une autorisation.",
    "Unknown permission.": "Autorisation inconnue.",
    "For learners under 18, only their parent or guardian can grant approve, manage plan, invite or export.":
      "Pour les apprenants de moins de 18 ans, seul leur parent ou tuteur peut accorder les droits d'approuver, de gérer le plan, d'inviter ou d'exporter.",
    "Choose the type of assessment.": "Choisissez le type d'évaluation.",
    "Add a short summary.": "Ajoutez un court résumé.",
    "Choose who said it.": "Choisissez qui l'a dit.",
    "Write what they said.": "Écrivez ce qui a été dit.",
    "Questions are unavailable right now.": "Les questions sont indisponibles pour le moment.",
  },
  pt: {
    // Telegram bot messages (lib/telegram.ts and the webhook route).
    "That link has expired or was already used. On ANDA, open Your account and choose \"Link Telegram\" again.":
      "Esse link expirou ou já foi utilizado. Na ANDA, abra A sua conta e escolha novamente \"Ligar o Telegram\".",
    "Linked to your ANDA account. Expert replies will come here too.":
      "Ligado à sua conta ANDA. As respostas dos especialistas também chegarão aqui.",
    "ANDA (African Neurodiversity Alliance) on Telegram.\n\nType a question, for example: How can we make bedtime calmer?\nYou'll get answers ANDA wrote from WHO guidance and research and checked against their sources. If none covers it, you can send it to ANDA.\n\n/mine your questions for an expert\n/stop unlink this chat from your ANDA account\n\nGeneral guidance, not a diagnosis. Please don't send names or health records.":
      "ANDA (African Neurodiversity Alliance) no Telegram.\n\nEscreva uma pergunta, por exemplo: Como podemos tornar a hora de deitar mais calma?\nReceberá respostas que a ANDA escreveu com base nas orientações da OMS e na investigação e que foram verificadas com as respetivas fontes. Se nenhuma responder à sua pergunta, pode enviá-la à ANDA.\n\n/mine as suas perguntas para um especialista\n/stop desligar esta conversa da sua conta ANDA\n\nOrientação geral, não é um diagnóstico. Por favor, não envie nomes nem registos de saúde.",
    "This chat isn't linked to an ANDA account.":
      "Esta conversa não está ligada a uma conta ANDA.",
    "Unlinked. ANDA won't send anything more to this chat. You can still type questions to search the reviewed answers.":
      "Desligado. A ANDA não enviará mais nada para esta conversa. Pode continuar a escrever perguntas para pesquisar as respostas revistas.",
    "To send a question to an ANDA expert, first link this chat: sign in at ANDA, open Your account, choose \"Link Telegram\" and follow the link.":
      "Para enviar uma pergunta a um especialista da ANDA, ligue primeiro esta conversa: inicie sessão na ANDA, abra A sua conta, escolha \"Ligar o Telegram\" e siga o link.",
    "In the last 90 days: {open} waiting for an expert, {answered} answered. Read all replies on ANDA under Ask a question → Your questions.":
      "Nos últimos 90 dias: {open} à espera de um especialista, {answered} respondidas. Leia todas as respostas na ANDA em Fazer uma pergunta → As suas perguntas.",
    "Not what you needed?":
      "Não era o que precisava?",
    "No reviewed answer covers this yet.":
      "Ainda não há uma resposta revista sobre isto.",
    "Thank you.":
      "Obrigado.",
    "Type your question first, then press the button.":
      "Escreva primeiro a sua pergunta e depois carregue no botão.",
    "Sent. An ANDA expert will reply here, usually within a few working days.":
      "Enviado. Um especialista da ANDA responderá aqui, normalmente dentro de alguns dias úteis.",
    "This helped":
      "Ajudou",
    "It didn't help":
      "Não ajudou",
    "Send to an ANDA expert":
      "Enviar a um especialista da ANDA",
    // Safety text: machine draft, to be checked by a native speaker and a clinician.
    [CRISIS_RESPONSE]: "Parece que alguém pode estar em perigo ou a passar por algo muito difícil. Sou uma IA e não consigo ajudar com segurança nesta situação, mas há pessoas que podem:\n\n- Se alguém estiver em perigo imediato, contacte o número de emergência local ou dirija-se já ao hospital mais próximo.\n- Encontre uma linha de apoio gratuita e confidencial para o seu país em https://findahelpline.com.\n- Fale com alguém de confiança perto de si e conte-lhe o que se está a passar.\n- O diretório «Encontrar apoio» da ANDA (/directory) lista organizações locais que talvez possam ajudar.\n\nNão tem de lidar com isto sozinho(a).",
    "I can't help with that one. If this is about someone's safety, please contact local emergency services or find a crisis line at https://findahelpline.com.":
      "Não posso ajudar com isso. Se estiver em causa a segurança de alguém, contacte os serviços de emergência locais ou encontre uma linha de apoio em https://findahelpline.com.",
    [SAVE]: "Algo não foi guardado. As suas informações continuam aqui. Tente novamente.",
    "That didn't save. Try again.": "Não foi possível guardar. Tente novamente.",
    "Please sign in again.": "Inicie sessão novamente.",
    "Not found": "Não encontrado",
    Forbidden: "Acesso não autorizado",
    "Learner not found": "Aluno não encontrado",
    "Report not found": "Relatório não encontrado",
    "Invite not found": "Convite não encontrado",
    "No IEPs found": "Nenhum plano encontrado",
    "No IEPs found for this learner": "Nenhum plano encontrado para este aluno",
    "Missing required fields": "Faltam campos obrigatórios",
    "Invalid request": "Pedido inválido",
    "Invalid input": "Dados inválidos",
    "Invalid status": "Estado inválido",
    "Invalid feedback": "Avaliação inválida",
    "Invalid conversation": "Conversa inválida",
    "Invalid subscription tier": "Plano inválido",
    "Unknown kind": "Tipo desconhecido",
    "Unknown mode": "Modo desconhecido",
    "Unknown record": "Tipo de registo desconhecido",
    "Unknown screening kind": "Tipo de rastreio desconhecido",
    "Choose on or off.": "Escolha ativado ou desativado.",
    "Choose a role.": "Escolha uma função.",
    "Choose a language.": "Escolha um idioma.",
    "Choose an education context.": "Escolha um contexto educativo.",
    "Choose a section and write something.": "Escolha uma secção e escreva algo.",
    "Write the goal.": "Escreva o objetivo.",
    "Write something.": "Escreva algo.",
    "Answer every question.": "Responda a todas as perguntas.",
    "Add their name or a nickname.": "Adicione o nome ou uma alcunha.",
    "Fill in at least one section (each up to 2000 characters).": "Preencha pelo menos uma secção (até 2000 caracteres cada).",
    "Enter a valid email address.": "Introduza um endereço de e-mail válido.",
    "Enter a valid email and role.": "Introduza um e-mail e uma função válidos.",
    "You can't invite yourself.": "Não pode convidar-se a si próprio.",
    "That person is already invited.": "Essa pessoa já foi convidada.",
    "You don't have permission to invite people to this team.": "Não tem permissão para convidar pessoas para esta equipa.",
    "Only the learner's owner can change permissions.": "Só a pessoa responsável pelo aluno pode alterar as permissões.",
    "You need manage-plan rights to draft this plan.": "Precisa da permissão de gerir o plano para o redigir.",
    "The learner's owner needs to start the plan first.": "A pessoa responsável pelo aluno tem de iniciar o plano primeiro.",
    "No template goals match the support areas on file. Add goals yourself in Review.":
      "Nenhum objetivo modelo corresponde às áreas de apoio registadas. Adicione os objetivos em Revisão.",
    "No check-ins in the last 30 days to snapshot yet.": "Ainda não há check-ins nos últimos 30 dias para resumir.",
    "The email you typed doesn't match your account.": "O e-mail que escreveu não corresponde à sua conta.",
    "Account deletion isn't available right now. Nothing was deleted.": "A eliminação da conta não está disponível de momento. Nada foi eliminado.",
    "Something went wrong while deleting. Some data may already be removed; please try again or contact us.":
      "Ocorreu um problema durante a eliminação. Alguns dados podem já ter sido removidos; tente novamente ou contacte-nos.",
    "Logo must be a PNG, JPEG or WebP image.": "O logótipo tem de ser uma imagem PNG, JPEG ou WebP.",
    "Logo must be 512 KB or smaller.": "O logótipo tem de ter 512 KB ou menos.",
    "Files must be PDF, PNG or JPEG.": "Os ficheiros têm de ser PDF, PNG ou JPEG.",
    "Files must be 10 MB or smaller.": "Os ficheiros têm de ter 10 MB ou menos.",
    "Upload a CSV file under 1 MB.": "Envie um ficheiro CSV com menos de 1 MB.",
    "A valid donation amount is required": "Indique um valor de donativo válido",
    "Failed to send email": "Não foi possível enviar o e-mail",
    "Email isn't set up yet. Please try again later.": "O envio de e-mails ainda não está configurado. Tente novamente mais tarde.",
    "Couldn't subscribe right now. Please try again.": "Não foi possível concluir a inscrição de momento. Tente novamente.",
    "Couldn't send the confirmation email. Please try again.": "Não foi possível enviar o e-mail de confirmação. Tente novamente.",
    "Check your inbox to confirm your subscription.": "Verifique a sua caixa de entrada para confirmar a inscrição.",
    "AI chat isn't configured yet.": "O chat de IA ainda não está configurado.",
    "AI chat is unavailable right now.": "O chat de IA está indisponível de momento.",
    "AI chat is busy or has reached today's limit. Please try again later.": "O chat de IA está muito ocupado ou atingiu o limite de hoje. Tente novamente mais tarde.",
    "You've reached today's AI chat limit. It resets over the next 24 hours.": "Atingiu o limite de hoje do chat de IA. É reposto ao longo das próximas 24 horas.",
    "Please wait a minute before sending another message.": "Aguarde um minuto antes de enviar outra mensagem.",
    "AI drafting isn't switched on.": "A redação por IA não está ativada.",
    "AI couldn't draft this plan. Use templates instead.": "A IA não conseguiu redigir este plano. Use os modelos.",
    "AI drafting is unavailable right now. Use templates instead.": "A redação por IA está indisponível de momento. Use os modelos.",
    "AI drafting returned nothing usable. Use templates instead.": "A redação por IA não devolveu nada utilizável. Use os modelos.",
    "AI chat is part of the Pro plan.": "O chat de IA faz parte do plano Pro.",
    "AI-drafted plans are part of the Pro plan.": "Os planos redigidos por IA fazem parte do plano Pro.",
    "Custom branding is part of the Pro plan.": "A personalização da marca faz parte do plano Pro.",
    "Support teams are part of the Pro plan.": "As equipas de apoio fazem parte do plano Pro.",
    "Emailing reports is part of the Pro plan.": "O envio de relatórios por e-mail faz parte do plano Pro.",
    "Progress reports are part of a paid plan.": "Os relatórios de progresso fazem parte dos planos pagos.",
    "In-depth assessment results are part of the Premium plan.": "Os resultados de avaliação aprofundados fazem parte do plano Premium.",
    "Bulk enrollment is part of the Institutional plan.": "A inscrição em lote faz parte do plano Institucional.",
    "Exporting your support teams is part of the Institutional plan.": "A exportação das suas equipas de apoio faz parte do plano Institucional.",
    "Spreadsheet exports are part of the Pro plan. You can download everything as one JSON file on any plan.":
      "As exportações para folha de cálculo fazem parte do plano Pro. Pode descarregar tudo num único ficheiro JSON em qualquer plano.",
    "Your plan allows 1 learner profile. Upgrade to add more.": "O seu plano permite 1 perfil de aluno. Mude para um plano superior para adicionar mais.",
    "Your plan allows {n} learner profiles. Upgrade to add more.": "O seu plano permite {n} perfis de aluno. Mude para um plano superior para adicionar mais.",
    "Your plan includes 1 learner profile.": "O seu plano inclui 1 perfil de aluno.",
    "Your plan includes {n} learner profiles.": "O seu plano inclui {n} perfis de aluno.",
    "This feature is switched off at the moment. Please try again later.": "Esta funcionalidade está desativada de momento. Tente novamente mais tarde.",
    "Pick a colour in #RRGGBB format.": "Escolha uma cor no formato #RRGGBB.",
    "Choose at least one permission.": "Escolha pelo menos uma permissão.",
    "Unknown permission.": "Permissão desconhecida.",
    "For learners under 18, only their parent or guardian can grant approve, manage plan, invite or export.":
      "Para alunos com menos de 18 anos, só o pai, a mãe ou o encarregado de educação pode conceder as permissões de aprovar, gerir o plano, convidar ou exportar.",
    "Choose the type of assessment.": "Escolha o tipo de avaliação.",
    "Add a short summary.": "Adicione um breve resumo.",
    "Choose who said it.": "Escolha quem o disse.",
    "Write what they said.": "Escreva o que foi dito.",
    "Questions are unavailable right now.": "As perguntas estão indisponíveis de momento.",
  },
}

/** The sentence in `lang`, or the English when there is no entry. `{name}` placeholders are filled from `vars`. */
export function apiText(english: string, lang: string, vars?: Vars): string {
  const text = (lang === "fr" || lang === "pt" ? API_TEXT[lang][english] : extraText(lang, `api.${textId(english)}`)) ?? english
  return vars ? text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : text
}

/**
 * The crisis message in a language. Until a clinician and a native speaker have
 * signed that language off, the English original follows the translation, so a
 * mistranslated step can never be the only thing a person in danger sees.
 */
export function crisisText(lang: string): string {
  const text = apiText(CRISIS_RESPONSE, lang)
  return text === CRISIS_RESPONSE || (SAFETY_REVIEWED_LANGUAGES as string[]).includes(lang) ? text : `${text}\n\n— English —\n${CRISIS_RESPONSE}`
}

/** The crisis message for a route handler, in the visitor's site language. */
export async function crisisReply(): Promise<string> {
  const { getSiteLanguage } = await import("@/lib/i18n/server")
  return crisisText(await getSiteLanguage())
}

/** For route handlers: the sentence in the visitor's site language. */
export async function te(english: string, vars?: Vars): Promise<string> {
  // Imported here so apiText and the dictionary stay usable outside a request (tests, scripts).
  const { getSiteLanguage } = await import("@/lib/i18n/server")
  return apiText(english, await getSiteLanguage(), vars)
}
