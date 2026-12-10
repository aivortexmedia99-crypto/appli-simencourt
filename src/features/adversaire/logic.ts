import type { Match } from '../classement/api'

const norme = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim()
export const cleAdversaire = norme
export function memeEquipe(a: string, b: string): boolean { return norme(a) === norme(b) }

export type Confrontation = { date: string | null; domicile: boolean; nous: number; eux: number }
/** Matchs joués (du plus récent) et à venir contre un adversaire, avec le bilan V/N/D. */
export function confrontations(matches: Match[], us: string, adversaire: string) {
  const contre = matches.filter((m) => (m.home === us && memeEquipe(m.away, adversaire)) || (m.away === us && memeEquipe(m.home, adversaire)))
  const joues: Confrontation[] = contre.filter((m) => m.home_score != null && m.away_score != null)
    .map((m) => ({ date: m.starts_at, domicile: m.home === us, nous: (m.home === us ? m.home_score : m.away_score)!, eux: (m.home === us ? m.away_score : m.home_score)! }))
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
  return {
    joues,
    aVenir: contre.filter((m) => m.home_score == null),
    bilan: { v: joues.filter((x) => x.nous > x.eux).length, n: joues.filter((x) => x.nous === x.eux).length, d: joues.filter((x) => x.nous < x.eux).length },
  }
}
