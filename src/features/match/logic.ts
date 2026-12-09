// Logique pure de la feuille de match : score, chrono, statistiques.

export type Side = 'nous' | 'adverse'
export type ActionKind = 'but' | 'jaune' | 'rouge' | 'changement'
export type Action = {
  id: string
  event_id: string
  side: Side
  kind: ActionKind
  minute: number
  member_id: string | null        // buteuse, joueuse avertie, ou joueuse qui entre
  assist_member_id: string | null // passeuse décisive
  member_out_id: string | null    // joueuse qui sort (changement)
  opp_number: number | null
  opp_name: string | null
  created_at: string
}
export type SheetStatus = 'avant' | 'premiere' | 'mi_temps' | 'seconde' | 'termine'
export type Sheet = {
  event_id: string
  status: SheetStatus
  period_started_at: string | null
  duree: number            // durée totale du match en minutes
  comp_match_id: string | null
}
export type Lineup = { event_id: string; member_id: string; titulaire: boolean }
export type PlayerStats = { matchs: number; minutes: number; buts: number; passes: number; jaunes: number; rouges: number }

export function score(actions: Action[]): { nous: number; adverse: number } {
  const s = { nous: 0, adverse: 0 }
  for (const a of actions) if (a.kind === 'but') s[a.side]++
  return s
}

/** Minute affichée par le chrono (1 dès le coup d'envoi, 46 au début de la 2e mi-temps pour 90 min). */
export function currentMinute(sheet: Sheet, now: Date): number {
  const half = sheet.duree / 2
  switch (sheet.status) {
    case 'avant': return 0
    case 'mi_temps': return half
    case 'termine': return sheet.duree
    default: {
      const start = sheet.period_started_at ? new Date(sheet.period_started_at).getTime() : now.getTime()
      const elapsed = Math.max(0, Math.floor((now.getTime() - start) / 60000)) + 1
      return (sheet.status === 'seconde' ? half : 0) + elapsed
    }
  }
}

const empty = (): PlayerStats => ({ matchs: 0, minutes: 0, buts: 0, passes: 0, jaunes: 0, rouges: 0 })

/**
 * Statistiques par joueuse sur les matchs terminés.
 * Minutes : titulaire depuis 0, remplaçante depuis son entrée ; jusqu'à sa sortie (changement ou rouge) ou la fin.
 * Une joueuse sortie à la minute m a joué m-1 minutes ; entrée à la minute m, elle joue duree-m+1.
 */
export function computeStats(sheets: Sheet[], lineup: Lineup[], actions: Action[]): Map<string, PlayerStats> {
  const stats = new Map<string, PlayerStats>()
  const get = (id: string) => { if (!stats.has(id)) stats.set(id, empty()); return stats.get(id)! }
  for (const l of lineup) get(l.member_id)

  for (const sheet of sheets.filter((s) => s.status === 'termine')) {
    const acts = actions.filter((a) => a.event_id === sheet.event_id && a.side === 'nous')
    const entry = new Map<string, number>()
    const exit = new Map<string, number>()
    for (const l of lineup.filter((l) => l.event_id === sheet.event_id)) if (l.titulaire) entry.set(l.member_id, 0)
    for (const a of [...acts].sort((x, y) => x.minute - y.minute)) {
      if (a.kind === 'changement') {
        if (a.member_id && !entry.has(a.member_id)) entry.set(a.member_id, a.minute - 1)
        if (a.member_out_id && !exit.has(a.member_out_id)) exit.set(a.member_out_id, a.minute - 1)
      }
      if (a.kind === 'rouge' && a.member_id && !exit.has(a.member_id)) exit.set(a.member_id, a.minute - 1)
      if (a.kind === 'but' && a.member_id) get(a.member_id).buts++
      if (a.kind === 'but' && a.assist_member_id) get(a.assist_member_id).passes++
      if (a.kind === 'jaune' && a.member_id) get(a.member_id).jaunes++
      if (a.kind === 'rouge' && a.member_id) get(a.member_id).rouges++
    }
    for (const [id, from] of entry) {
      const s = get(id)
      s.matchs++
      s.minutes += Math.max(0, (exit.get(id) ?? sheet.duree) - from)
    }
  }
  return stats
}
