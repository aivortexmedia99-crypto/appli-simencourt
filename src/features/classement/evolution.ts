import type { Ligne, Match } from './api'

type Pts = Map<string, { pts: number; diff: number }>

function appliquer(acc: Pts, m: Match) {
  if (m.home_score === null || m.away_score === null) return
  const add = (t: string, gf: number, ga: number, ff: boolean) => {
    const x = acc.get(t) ?? { pts: 0, diff: 0 }
    x.pts += gf > ga ? 3 : gf === ga ? 1 : ff ? -1 : 0
    x.diff += gf - ga
    acc.set(t, x)
  }
  add(m.home, m.home_score, m.away_score, m.forfait === 'home')
  add(m.away, m.away_score, m.home_score, m.forfait === 'away')
}

/**
 * Rang et points de notre équipe après chaque journée jouée.
 * Les écarts entre résultats et classement officiel (pénalités, points retirés) sont appliqués dès le départ,
 * pour que la dernière valeur corresponde au classement affiché.
 */
export function evolutionRang(matches: Match[], classement: Ligne[]): { date: string; rang: number; pts: number }[] {
  const us = classement.find((l) => l.is_us)
  const joues = matches.filter((m) => m.home_score !== null && m.starts_at).sort((a, b) => a.starts_at!.localeCompare(b.starts_at!))
  if (!us || joues.length === 0) return []
  const total: Pts = new Map()
  joues.forEach((m) => appliquer(total, m))
  const equipes = classement.filter((l) => !l.forfait_general)
  const offset = new Map(equipes.map((l) => [l.name, l.pts - (total.get(l.name)?.pts ?? 0)]))
  const dates = [...new Set(joues.map((m) => m.starts_at!.slice(0, 10)))]
  const acc: Pts = new Map()
  let i = 0
  return dates.map((d) => {
    while (i < joues.length && joues[i].starts_at!.slice(0, 10) <= d) appliquer(acc, joues[i++])
    const score = (n: string) => ({ pts: (offset.get(n) ?? 0) + (acc.get(n)?.pts ?? 0), diff: acc.get(n)?.diff ?? 0 })
    const nous = score(us.name)
    const devant = equipes.filter((l) => {
      if (l.name === us.name) return false
      const s = score(l.name)
      return s.pts > nous.pts || (s.pts === nous.pts && s.diff > nous.diff)
    }).length
    return { date: d, rang: devant + 1, pts: nous.pts }
  })
}

/** Bilan de nos matchs joués : victoires, nuls, défaites, buts pour et contre. */
export function bilanResultats(matches: Match[], us: string) {
  const b = { joues: 0, v: 0, n: 0, d: 0, bp: 0, bc: 0 }
  for (const m of matches) {
    if (m.home_score === null || m.away_score === null || (m.home !== us && m.away !== us)) continue
    const [p, c] = m.home === us ? [m.home_score, m.away_score] : [m.away_score, m.home_score]
    b.joues++; b.bp += p; b.bc += c
    if (p > c) b.v++; else if (p === c) b.n++; else b.d++
  }
  return b
}
