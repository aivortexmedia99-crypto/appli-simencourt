export type Ligne = { id: string; jour: string; libelle: string; categorie: string; sens: 'recette' | 'depense'; montant_cents: number }

export const CATEGORIES: [string, string][] = [['buvette', 'Buvette'], ['tournoi', 'Tournoi'], ['equipement', 'Équipement'], ['arbitrage', 'Arbitrage'],
  ['licences', 'Licences'], ['deplacement', 'Déplacement'], ['subvention', 'Subvention'], ['sponsor', 'Sponsor'], ['autre', 'Autre']]
export const catLabel = (c: string) => (c === 'cotisations' ? 'Cotisations' : CATEGORIES.find((x) => x[0] === c)?.[1] ?? c)

/** Recettes, dépenses, solde et net par catégorie (cotisations encaissées comprises). */
export function totaux(lignes: Ligne[], cotisationsCents: number) {
  const cat = new Map<string, number>()
  if (cotisationsCents) cat.set('cotisations', cotisationsCents)
  let recettes = cotisationsCents, depenses = 0
  for (const l of lignes) {
    const v = l.sens === 'recette' ? l.montant_cents : -l.montant_cents
    if (v > 0) recettes += v; else depenses -= v
    cat.set(l.categorie, (cat.get(l.categorie) ?? 0) + v)
  }
  return { recettes, depenses, solde: recettes - depenses, parCategorie: [...cat].sort((a, b) => b[1] - a[1]) }
}

const euros = (c: number) => (c / 100).toFixed(2).replace('.', ',')
const cell = (s: string) => (/[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)

/** Export pour Excel / Google Sheets (format français). */
export function toCsv(lignes: Ligne[]): string {
  return ['Date;Libellé;Catégorie;Recette;Dépense', ...lignes.map((l) =>
    [l.jour.split('-').reverse().join('/'), cell(l.libelle), catLabel(l.categorie),
      l.sens === 'recette' ? euros(l.montant_cents) : '', l.sens === 'depense' ? euros(l.montant_cents) : ''].join(';'))].join('\n')
}
