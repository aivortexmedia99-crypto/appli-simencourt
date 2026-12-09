import type { Match } from './api'

export type Issue = 'V' | 'N' | 'D'

/** Les 5 derniers résultats joués de notre équipe, du plus ancien au plus récent. */
export function formeRecente(matches: Match[], us: string): Issue[] {
  return matches
    .filter((m) => (m.home === us || m.away === us) && (m.forfait || (m.home_score !== null && m.away_score !== null)))
    .sort((a, b) => (a.starts_at ?? '').localeCompare(b.starts_at ?? ''))
    .map((m): Issue => {
      const home = m.home === us
      if (m.forfait) return (m.forfait === 'home') === home ? 'D' : 'V'
      const [nous, eux] = home ? [m.home_score!, m.away_score!] : [m.away_score!, m.home_score!]
      return nous > eux ? 'V' : nous < eux ? 'D' : 'N'
    })
    .slice(-5)
}
