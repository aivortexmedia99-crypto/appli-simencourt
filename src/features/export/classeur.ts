import type { LigneStats } from '../honneur/logic'
import type { Assiduite } from '../pointage/logic'
import type { Ligne as LigneCotis } from '../cotisations/api'
import type { Ligne as LigneFinance } from '../tresorerie/logic'
import { catLabel } from '../tresorerie/logic'

type Cell = { value: string | number | null; fontWeight?: 'bold' }
export type Feuille = { sheet: string; data: Cell[][]; columns?: { width: number }[] }

const tete = (cols: string[]): Cell[] => cols.map((value) => ({ value, fontWeight: 'bold' }))
const ligne = (vals: (string | number | null)[]): Cell[] => vals.map((value) => ({ value }))
const eur = (c: number) => Math.round(c) / 100
const jma = (d: string) => d.slice(0, 10).split('-').reverse().join('/')

/** Toutes les données de la saison, prêtes à écrire dans un fichier Excel (une feuille par sujet). */
export function classeurSaison(d: {
  joueuses: LigneStats[]; assiduite: Assiduite[]
  matchs: { date: string | null; domicile: string; exterieur: string; score: string }[]
  cotisations: LigneCotis[]; finances: LigneFinance[] | null
}): Feuille[] {
  const f: Feuille[] = [
    { sheet: 'Joueuses', columns: [{ width: 24 }, ...Array(8).fill({ width: 12 })], data: [
      tete(['Joueuse', 'Matchs', 'Minutes', 'Buts', 'Passes', 'Jaunes', 'Rouges', 'Joueuse du match', 'Présence aux convocations (%)']),
      ...d.joueuses.map((j) => ligne([j.nom, j.matchs, j.minutes, j.buts, j.passes, j.jaunes, j.rouges, j.mvp, j.presence])),
    ] },
    { sheet: 'Assiduité', columns: [{ width: 24 }, { width: 14 }, { width: 14 }, { width: 12 }], data: [
      tete(['Joueuse', 'Présences', 'Entraînements pointés', 'Taux (%)']),
      ...d.assiduite.map((a) => ligne([a.nom, a.presences, a.seances, a.taux])),
    ] },
    { sheet: 'Matchs', columns: [{ width: 12 }, { width: 26 }, { width: 26 }, { width: 10 }], data: [
      tete(['Date', 'Domicile', 'Extérieur', 'Score']),
      ...d.matchs.map((m) => ligne([m.date ? jma(m.date) : 'À fixer', m.domicile, m.exterieur, m.score])),
    ] },
    { sheet: 'Cotisations', columns: [{ width: 24 }, { width: 14 }, { width: 14 }], data: [
      tete(['Membre', 'Payé (€)', 'Reste (€)']),
      ...d.cotisations.map((c) => ligne([c.display_name, eur(c.paye_cents), eur(c.reste_cents)])),
    ] },
  ]
  if (d.finances) f.push({ sheet: 'Trésorerie', columns: [{ width: 12 }, { width: 30 }, { width: 16 }, { width: 12 }, { width: 12 }], data: [
    tete(['Date', 'Libellé', 'Catégorie', 'Recette (€)', 'Dépense (€)']),
    ...d.finances.map((x) => ligne([jma(x.jour), x.libelle, catLabel(x.categorie), x.sens === 'recette' ? eur(x.montant_cents) : null, x.sens === 'depense' ? eur(x.montant_cents) : null])),
  ] })
  return f
}
