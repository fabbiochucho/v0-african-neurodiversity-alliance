// Blog pages. English, then French and Portuguese drafts
// (machine translation, 2026-12-02, awaiting review by a native speaker).
export const en = {
  "blog.metaTitle": "Blog, news and training | ANDA",
  "blog.metaDescription": "Articles, news, training and announcements from the African Neurodiversity Alliance.",
  "blog.title": "Blog, news and training",
  "blog.intro": "From the ANDA team.",
  "blog.filter": "Filter posts",
  "blog.all": "All",
  "blog.kind.blog": "Blog",
  "blog.kind.news": "News",
  "blog.kind.training": "Training",
  "blog.kind.announcement": "Announcement",
  "blog.empty": "Nothing here yet.",
  "blog.readMore": "Read more on the original site",
  "blog.notFound": "Not found | ANDA",
}

type Draft = Partial<Record<keyof typeof en, string>>

export const fr: Draft = {
  "blog.metaTitle": "Blog, actualités et formation | ANDA",
  "blog.metaDescription": "Articles, actualités, formations et annonces de l'Alliance africaine pour la neurodiversité.",
  "blog.title": "Blog, actualités et formation",
  "blog.intro": "Par l'équipe d'ANDA.",
  "blog.filter": "Filtrer les publications",
  "blog.all": "Tout",
  "blog.kind.blog": "Blog",
  "blog.kind.news": "Actualités",
  "blog.kind.training": "Formation",
  "blog.kind.announcement": "Annonce",
  "blog.empty": "Rien ici pour l'instant.",
  "blog.readMore": "Lire la suite sur le site d'origine",
  "blog.notFound": "Page introuvable | ANDA",
}

export const pt: Draft = {
  "blog.metaTitle": "Blogue, notícias e formação | ANDA",
  "blog.metaDescription": "Artigos, notícias, formações e anúncios da Aliança Africana para a Neurodiversidade.",
  "blog.title": "Blogue, notícias e formação",
  "blog.intro": "Da equipa da ANDA.",
  "blog.filter": "Filtrar publicações",
  "blog.all": "Tudo",
  "blog.kind.blog": "Blogue",
  "blog.kind.news": "Notícias",
  "blog.kind.training": "Formação",
  "blog.kind.announcement": "Anúncio",
  "blog.empty": "Ainda não há nada aqui.",
  "blog.readMore": "Ler mais no site original",
  "blog.notFound": "Página não encontrada | ANDA",
}
