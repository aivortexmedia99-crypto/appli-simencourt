import type { Event } from '../calendar/api'
import { eventTitle } from '../calendar/format'
import { formatKickoff, formatTime } from '../../lib/dates'

export type Status = 'en_attente' | 'presente' | 'absente' | 'incertaine'
export const STATUS_LABELS: Record<Exclude<Status, 'en_attente'>, string> = {
  presente: 'Présente', absente: 'Absente', incertaine: 'Incertaine',
}

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`

export function countLabel(c: Record<Status, number>): string {
  return [plural(c.presente, 'présente'), plural(c.absente, 'absente'), plural(c.incertaine, 'incertaine'), `${c.en_attente} sans réponse`].join(' · ')
}

export function countStatuses(list: { status: Status }[]): Record<Status, number> {
  const c: Record<Status, number> = { en_attente: 0, presente: 0, absente: 0, incertaine: 0 }
  for (const x of list) c[x.status]++
  return c
}

/** Message pour le groupe WhatsApp (aucun lien personnel : c'est un message partagé). */
export function buildWhatsappConvocation(e: Event, baseUrl: string): string {
  const lines = [
    `⚽ Convocation : ${eventTitle(e)}`,
    `📅 ${formatKickoff(e.starts_at)}${e.meet_at ? ` (RDV ${formatTime(e.meet_at)})` : ''}`,
    e.location ? `📍 ${e.location}` : null,
    `Réponds dans l'appli 👉 ${baseUrl}/evenement/${e.id}`,
  ]
  return lines.filter(Boolean).join('\n')
}
