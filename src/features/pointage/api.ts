import { supabase } from '../../lib/supabase'
import type { Presence } from './logic'

export type Pointage = { joueuses: { id: string; display_name: string }[]; presences: Map<string, boolean>; prevues: Set<string> }

/** Joueuses de l'équipe, pointage déjà fait, et celles qui avaient répondu « présente ». */
export async function listPointage(teamId: string, eventId: string): Promise<Pointage> {
  const [{ data: j }, { data: p }, { data: c }] = await Promise.all([
    supabase.from('members_public').select('id, display_name').eq('team_id', teamId).eq('role', 'joueuse').order('display_name'),
    supabase.from('presences').select('member_id, present').eq('event_id', eventId),
    supabase.from('convocations').select('member_id').eq('event_id', eventId).eq('status', 'presente'),
  ])
  return {
    joueuses: (j as { id: string; display_name: string }[]) ?? [],
    presences: new Map(((p ?? []) as { member_id: string; present: boolean }[]).map((x) => [x.member_id, x.present])),
    prevues: new Set(((c ?? []) as { member_id: string }[]).map((x) => x.member_id)),
  }
}
export async function pointer(eventId: string, rows: { member_id: string; present: boolean }[]): Promise<void> {
  const { error } = await supabase.from('presences').upsert(rows.map((r) => ({ event_id: eventId, ...r })))
  if (error) throw new Error(error.message)
}
/** Pointages des entraînements de l'équipe (pour l'assiduité). */
export async function listPresencesEquipe(teamId: string): Promise<{ presences: Presence[]; entrainements: Set<string> }> {
  const { data: ev } = await supabase.from('events').select('id').eq('team_id', teamId).eq('kind', 'entrainement').lt('starts_at', new Date().toISOString())
  const ids = ((ev ?? []) as { id: string }[]).map((e) => e.id)
  if (!ids.length) return { presences: [], entrainements: new Set() }
  const { data } = await supabase.from('presences').select('event_id, member_id, present').in('event_id', ids)
  return { presences: (data as Presence[]) ?? [], entrainements: new Set(ids) }
}
