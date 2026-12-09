const TZ = 'Europe/Paris'

const dayFmt = new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short' })
const timeFmt = new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' })

/** "dim. 29 mars · 11:00" en heure de Paris. */
export function formatKickoff(iso: string): string {
  const d = new Date(iso)
  return `${dayFmt.format(d)} · ${formatTime(iso)}`
}

/** "11:00" en heure de Paris. */
export function formatTime(iso: string): string {
  return timeFmt.format(new Date(iso))
}

/** Décalage de Paris (en minutes) à un instant donné. */
function parisOffsetMinutes(at: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(at)
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value)
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'))
  return Math.round((asUtc - at.getTime()) / 60000)
}

/** Date + heure saisies à Paris ("2026-03-29", "11:00") → ISO UTC. */
export function toUtcIso(localDate: string, localTime: string): string {
  const [y, m, d] = localDate.split('-').map(Number)
  const [hh, mm] = localTime.split(':').map(Number)
  const naive = Date.UTC(y, m - 1, d, hh, mm)
  // Deux passes : le décalage dépend de l'instant réel, qui dépend du décalage.
  let ts = naive - parisOffsetMinutes(new Date(naive)) * 60000
  ts = naive - parisOffsetMinutes(new Date(ts)) * 60000
  return new Date(ts).toISOString()
}

/** ISO UTC → { date: "2026-03-29", time: "11:00" } en heure de Paris (pour remplir un formulaire). */
export function toParisParts(iso: string): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(new Date(iso))
  const g = (t: string) => parts.find((p) => p.type === t)!.value
  return { date: `${g('year')}-${g('month')}-${g('day')}`, time: `${g('hour')}:${g('minute')}` }
}
