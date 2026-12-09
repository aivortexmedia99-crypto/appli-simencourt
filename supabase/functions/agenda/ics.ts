// Fabrique un calendrier iCal (RFC 5545) à partir des événements de l'équipe.
export type IcsEvent = {
  id: string; kind: 'match' | 'entrainement'; opponent: string | null; is_home: boolean | null; competition: string | null
  starts_at: string; ends_at: string | null; meet_at: string | null; location: string | null
}

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, (c) => '\\' + c)
const heure = (iso: string) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))

/** Coupe les lignes à 75 octets (suite précédée d'une espace), sans casser un caractère. */
function fold(line: string): string {
  const enc = new TextEncoder()
  const out: string[] = []
  let cur = ''
  for (const ch of line) {
    const limit = out.length === 0 ? 75 : 74
    if (enc.encode(cur + ch).length > limit) { out.push(cur); cur = ch } else cur += ch
  }
  out.push(cur)
  return out.map((l, i) => (i === 0 ? l : ' ' + l)).join('\r\n')
}

export function buildIcs(events: IcsEvent[], appUrl: string, now: Date): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Simencourt Feminin FC//Agenda//FR', 'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH', 'X-WR-CALNAME:Simencourt Féminin FC', 'X-WR-TIMEZONE:Europe/Paris', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H']
  for (const e of events) {
    const debut = new Date(e.starts_at)
    const fin = e.ends_at ? new Date(e.ends_at) : new Date(debut.getTime() + (e.kind === 'match' ? 120 : 90) * 60000)
    const titre = e.kind === 'match'
      ? `⚽ ${e.opponent ?? 'Match'} (${e.is_home ? 'domicile' : 'extérieur'})`
      : '🏃 Entraînement'
    const desc = [e.meet_at ? `Rendez-vous ${heure(e.meet_at)}` : null, e.competition ? e.competition[0].toUpperCase() + e.competition.slice(1) : null]
      .filter(Boolean).join(' · ')
    lines.push('BEGIN:VEVENT', `UID:${e.id}@simencourt`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(debut)}`, `DTEND:${stamp(fin)}`,
      `SUMMARY:${esc(titre)}`)
    if (e.location) lines.push(`LOCATION:${esc(e.location)}`)
    if (desc) lines.push(`DESCRIPTION:${esc(desc)}`)
    lines.push(`URL:${appUrl}/evenement/${e.id}`, 'END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}
