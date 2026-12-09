/** Dates (AAAA-MM-JJ) des jours de semaine choisis (0 = dimanche … 6 = samedi) entre deux dates incluses, 120 au plus. */
export function datesSerie(du: string, au: string, jours: number[]): string[] {
  const out: string[] = []
  const fin = Date.UTC(+au.slice(0, 4), +au.slice(5, 7) - 1, +au.slice(8, 10))
  for (let t = Date.UTC(+du.slice(0, 4), +du.slice(5, 7) - 1, +du.slice(8, 10)); t <= fin && out.length < 120; t += 86400000) {
    const d = new Date(t)
    if (jours.includes(d.getUTCDay())) out.push(d.toISOString().slice(0, 10))
  }
  return out
}
