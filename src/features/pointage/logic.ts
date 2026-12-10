export type Presence = { event_id: string; member_id: string; present: boolean }
export type Assiduite = { id: string; nom: string; presences: number; seances: number; taux: number }

/** Taux de présence réelle aux entraînements pointés, par joueuse. */
export function assiduite(p: Presence[], entrainements: Set<string>, noms: Map<string, string>): Assiduite[] {
  const pointes = new Set(p.filter((x) => entrainements.has(x.event_id)).map((x) => x.event_id))
  const seances = pointes.size
  return [...noms].map(([id, nom]) => {
    const presences = p.filter((x) => x.member_id === id && x.present && pointes.has(x.event_id)).length
    return { id, nom, presences, seances, taux: seances ? Math.round((100 * presences) / seances) : 0 }
  }).sort((a, b) => b.taux - a.taux || a.nom.localeCompare(b.nom, 'fr'))
}
