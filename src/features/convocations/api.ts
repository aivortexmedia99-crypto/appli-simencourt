import { suivreEnPanne, supabase } from '../../lib/supabase'
import type { Role } from '../../lib/roles'
import type { Status } from './format'

export type TeamMember = { id: string; role: Role; display_name: string }
export type Convocation = { id: string; member_id: string; status: Status }

export async function listTeamMembers(teamId: string): Promise<TeamMember[]> {
  const { data, error } = await supabase.from('members_public').select('id, role, display_name')
    .eq('team_id', teamId).order('display_name')
  if (error) throw new Error(error.message)
  return data as TeamMember[]
}

export async function listConvocations(eventId: string): Promise<Convocation[]> {
  const { data, error } = await supabase.from('convocations').select('id, member_id, status').eq('event_id', eventId)
  if (error) throw new Error(error.message)
  return data as Convocation[]
}

export async function convoquer(eventId: string, memberIds: string[]): Promise<void> {
  const { error } = await supabase.from('convocations')
    .upsert(memberIds.map((member_id) => ({ event_id: eventId, member_id })), { onConflict: 'event_id,member_id', ignoreDuplicates: true })
  if (error) throw new Error(error.message)
}

export async function respondMine(convocationId: string, status: Status): Promise<void> {
  const { error } = await supabase.from('convocations').update({ status }).eq('id', convocationId)
  if (error) throw new Error(error.message)
}

export async function respondByToken(token: string, status: Status): Promise<void> {
  const { error } = await supabase.rpc('respond_convocation', { p_token: token, p_status: status })
  if (error) throw new Error(error.message)
}

/** Prévient à chaque changement de convocation de l'événement. Renvoie la fonction d'arrêt. */
export function subscribeConvocations(eventId: string, cb: () => void): () => void {
  const ch = supabase.channel('conv-' + eventId)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'convocations', filter: `event_id=eq.${eventId}` }, cb)
    .subscribe()
  const fin = suivreEnPanne(cb)
  return () => { fin(); supabase.removeChannel(ch) }
}

/** Coach : notifie toutes les personnes convoquées qui n'ont pas répondu. Renvoie le nombre relancé. */
export async function relancerNonReponses(eventId: string): Promise<number> {
  const { data, error } = await supabase.rpc('relancer_non_reponses', { p_event: eventId })
  if (error) throw new Error(error.message)
  return data as number
}
