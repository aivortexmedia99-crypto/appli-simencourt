export type TypeDefi = 'buts' | 'victoires' | 'clean_sheets' | 'manuel'
export type Defi = { id: string; titre: string; type: TypeDefi; objectif: number; valeur: number }
export const TYPES: [TypeDefi, string][] = [['buts', 'Buts marqués'], ['victoires', 'Victoires'], ['clean_sheets', 'Matchs sans encaisser'], ['manuel', 'Compté à la main']]

/** Avancement d'un défi d'après les scores des matchs terminés de la saison. */
export function progression(d: Pick<Defi, 'type' | 'objectif' | 'valeur'>, scores: { nous: number; eux: number }[]) {
  const valeur = d.type === 'buts' ? scores.reduce((n, s) => n + s.nous, 0)
    : d.type === 'victoires' ? scores.filter((s) => s.nous > s.eux).length
    : d.type === 'clean_sheets' ? scores.filter((s) => s.eux === 0).length : d.valeur
  return { valeur, pct: Math.min(100, Math.round((100 * valeur) / d.objectif)) }
}
