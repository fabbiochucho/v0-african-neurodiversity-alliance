// Small strings shared across pages. French and Portuguese are drafts
// (machine translation, 2026-10-21, awaiting review).
export const en = {
  "common.allPathways": "All pathways",
  "common.step": "Step {n}",
  "common.legalEnglishApplies":
    "This page is only available in English. The English version is the one that applies.",
  "map.label": "Map of Africa. Countries with listings can be selected.",
  "map.none": "{name}: no listings yet",
  "map.count": "{name}: {count}",
  "common.goDashboard": "Go to your dashboard",
  "common.home": "Home",
  "notFound.title": "We couldn't find that page.",
  "notFound.description": "It may have moved, or you may not have access to it. Nothing has been lost.",
  "notFound.lookingFor": "Looking for support near you?",
  "error.title": "Something didn't save.",
  "error.body": "Your information is still here. Try again.",
  "error.retry": "Try again",
  "theme.label": "Colour theme",
  "theme.light": "Light",
  "theme.dark": "Dark",
  "theme.system": "System",
  "partners.heading": "Supported by",
}

type Draft = Partial<Record<keyof typeof en, string>>

export const fr: Draft = {
  "common.allPathways": "Tous les parcours",
  "common.step": "Étape {n}",
  "common.legalEnglishApplies":
    "Cette page n'existe qu'en anglais. C'est la version anglaise qui s'applique.",
  "map.label": "Carte de l'Afrique. Les pays avec des fiches peuvent être sélectionnés.",
  "map.none": "{name} : aucune fiche pour l'instant",
  "map.count": "{name} : {count}",
  "common.goDashboard": "Aller à votre tableau de bord",
  "common.home": "Accueil",
  "notFound.title": "Nous n'avons pas trouvé cette page.",
  "notFound.description": "Elle a peut-être été déplacée, ou vous n'y avez peut-être pas accès. Rien n'a été perdu.",
  "notFound.lookingFor": "Vous cherchez de l'aide près de chez vous ?",
  "error.title": "Une information n'a pas été enregistrée.",
  "error.body": "Vos données sont toujours là. Réessayez.",
  "error.retry": "Réessayer",
  "theme.label": "Thème de couleurs",
  "theme.light": "Clair",
  "theme.dark": "Sombre",
  "theme.system": "Système",
  "partners.heading": "Avec le soutien de",
}

export const pt: Draft = {
  "common.allPathways": "Todos os percursos",
  "common.step": "Passo {n}",
  "common.legalEnglishApplies": "Esta página só está disponível em inglês. A versão em inglês é a que se aplica.",
  "map.label": "Mapa de África. Os países com registos podem ser selecionados.",
  "map.none": "{name}: ainda sem registos",
  "map.count": "{name}: {count}",
  "common.goDashboard": "Ir para o seu painel",
  "common.home": "Início",
  "notFound.title": "Não encontrámos essa página.",
  "notFound.description": "Pode ter sido movida, ou pode não ter acesso a ela. Nada se perdeu.",
  "notFound.lookingFor": "Procura apoio perto de si?",
  "error.title": "Algo não foi guardado.",
  "error.body": "As suas informações continuam aqui. Tente novamente.",
  "error.retry": "Tentar novamente",
  "theme.label": "Tema de cores",
  "theme.light": "Claro",
  "theme.dark": "Escuro",
  "theme.system": "Sistema",
  "partners.heading": "Com o apoio de",
}
