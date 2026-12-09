import type { Role } from '../../lib/roles'

export type Channel = 'annonces' | 'equipe' | 'joueuses' | 'staff'
export const CHANNELS: { id: Channel; label: string; desc: string }[] = [
  { id: 'annonces', label: 'Annonces', desc: 'Les infos du coach et des dirigeants' },
  { id: 'equipe', label: 'Équipe', desc: 'Tout le monde, parents compris' },
  { id: 'joueuses', label: 'Joueuses', desc: 'Joueuses, coachs et arbitres' },
  { id: 'staff', label: 'Staff', desc: 'Coachs, dirigeants et arbitres' },
]
export function canRead(role: Role, ch: Channel): boolean {
  if (ch === 'joueuses') return role !== 'parent'
  if (ch === 'staff') return role === 'coach' || role === 'arbitre'
  return true
}
export function canWrite(role: Role, ch: Channel): boolean {
  return ch === 'annonces' ? role === 'coach' : canRead(role, ch)
}
export const EMOJIS = ['👍', '❤️', '😂', '⚽', '🔥', '👏'] as const
