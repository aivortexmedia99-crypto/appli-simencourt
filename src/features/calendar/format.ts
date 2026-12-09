import type { Event } from './api'

export function eventTitle(e: Event): string {
  if (e.kind === 'entrainement') return 'Entraînement'
  return `vs ${e.opponent ?? '?'} · ${e.is_home ? 'Dom.' : 'Ext.'}`
}
