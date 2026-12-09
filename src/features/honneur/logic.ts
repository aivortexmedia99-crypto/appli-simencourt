import type { PlayerStats } from '../match/logic'

export type LigneStats = PlayerStats & { id: string; nom: string; mvp: number; presence: number | null }
export type Badge = { id: string; emoji: string; label: string; desc: string }

/** Les 3 meilleures sur un critère (sans les zéros), ex aequo par ordre alphabétique. */
export function podium(rows: LigneStats[], cle: 'buts' | 'passes' | 'mvp' | 'minutes'): { id: string; nom: string; valeur: number }[] {
  return rows.filter((r) => r[cle] > 0)
    .sort((a, b) => b[cle] - a[cle] || a.nom.localeCompare(b.nom))
    .slice(0, 3).map((r) => ({ id: r.id, nom: r.nom, valeur: r[cle] }))
}

const REGLES: (Badge & { ok: (r: LigneStats) => boolean })[] = [
  { id: 'debut', emoji: '👟', label: 'Débuts', desc: 'Premier match joué', ok: (r) => r.matchs >= 1 },
  { id: 'premier_but', emoji: '⚽', label: 'Premier but', desc: 'A marqué en match', ok: (r) => r.buts >= 1 },
  { id: 'buteuse', emoji: '🔥', label: 'Buteuse', desc: '5 buts ou plus', ok: (r) => r.buts >= 5 },
  { id: 'legende', emoji: '👑', label: 'Légende', desc: '10 buts ou plus', ok: (r) => r.buts >= 10 },
  { id: 'passeuse', emoji: '🎯', label: 'Passeuse', desc: 'Une passe décisive', ok: (r) => r.passes >= 1 },
  { id: 'dix_matchs', emoji: '🏃', label: '10 matchs', desc: '10 matchs joués', ok: (r) => r.matchs >= 10 },
  { id: 'minutes', emoji: '⏱️', label: '500 minutes', desc: '500 minutes sur le terrain', ok: (r) => r.minutes >= 500 },
  { id: 'mvp', emoji: '🏅', label: 'Joueuse du match', desc: 'Élue au moins une fois', ok: (r) => r.mvp >= 1 },
  { id: 'assidue', emoji: '💯', label: 'Assidue', desc: 'Présente à 90 % des convocations', ok: (r) => (r.presence ?? 0) >= 90 },
]

export function badgesFor(r: LigneStats): Badge[] {
  return REGLES.filter((b) => b.ok(r)).map(({ ok: _ok, ...b }) => b)
}

/** Anniversaires d'aujourd'hui et des 7 prochains jours (heure de Paris), du plus proche au plus lointain. */
export function anniversairesProches<T extends { jour: number; mois: number }>(list: T[], now: Date): (T & { dans: number })[] {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  const today = Date.UTC(+p.slice(0, 4), +p.slice(5, 7) - 1, +p.slice(8, 10))
  const y = +p.slice(0, 4)
  return list.map((a) => {
    let t = Date.UTC(y, a.mois - 1, a.jour)
    if (t < today) t = Date.UTC(y + 1, a.mois - 1, a.jour)
    return { ...a, dans: Math.round((t - today) / 86400000) }
  }).filter((a) => a.dans <= 7).sort((a, b) => a.dans - b.dans)
}
