export type Article = { id: string; nom: string; prix_cents: number }
export type Commande = { id: string; article_id: string; member_id: string; taille: string; quantite: number; flocage: string | null }
export const TAILLES = ['4 ans', '6 ans', '8 ans', '10 ans', '12 ans', '14 ans', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL']

/** Quantités par article et par taille (ordre des tailles), et montant total. */
export function recap(articles: Article[], cmds: Commande[]) {
  const lignes: { article: string; taille: string; quantite: number }[] = []
  for (const a of articles) {
    for (const t of TAILLES) {
      const q = cmds.filter((c) => c.article_id === a.id && c.taille === t).reduce((n, c) => n + c.quantite, 0)
      if (q) lignes.push({ article: a.nom, taille: t, quantite: q })
    }
  }
  const prix = new Map(articles.map((a) => [a.id, a.prix_cents]))
  return { lignes, totalCents: cmds.reduce((n, c) => n + (prix.get(c.article_id) ?? 0) * c.quantite, 0) }
}

/** Tableau à envoyer au fournisseur (séparateur ;, lisible par Excel). */
export function toCsvCommandes(articles: Article[], cmds: Commande[], noms: Map<string, string>): string {
  const art = new Map(articles.map((a) => [a.id, a]))
  const rows = cmds.map((c) => {
    const a = art.get(c.article_id)!
    return [noms.get(c.member_id) ?? '?', a.nom, c.taille, String(c.quantite), c.flocage ?? '', ((a.prix_cents * c.quantite) / 100).toFixed(2).replace('.', ',')]
  }).sort((x, y) => x[0].localeCompare(y[0], 'fr') || x[1].localeCompare(y[1], 'fr'))
  return [['Joueuse', 'Article', 'Taille', 'Quantité', 'Flocage', 'Prix'], ...rows].map((r) => r.map((v) => v.replace(/;/g, ',')).join(';')).join('\n')
}
