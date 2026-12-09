import { supabase } from '../../lib/supabase'
export { getEventLite } from '../match/api'

export type Compo = { formation: string; placements: Record<string, string> }
export type JoueuseChoix = { id: string; display_name: string; presente: boolean }

export async function getCompo(eventId: string): Promise<Compo | null> {
  const { data } = await supabase.from('compositions').select('formation, placements').eq('event_id', eventId).maybeSingle()
  return (data as Compo) ?? null
}
export async function saveCompo(eventId: string, formation: string, placements: Record<string, string>): Promise<void> {
  const { error } = await supabase.from('compositions').upsert({ event_id: eventId, formation, placements, updated_at: new Date().toISOString() })
  if (error) throw new Error(error.message)
}
/** Joueuses de l'équipe, présentes (réponse « Présente ») en premier. */
export async function listJoueuses(teamId: string, eventId: string): Promise<JoueuseChoix[]> {
  const [{ data: ps }, { data: cs }] = await Promise.all([
    supabase.from('members_public').select('id, display_name').eq('team_id', teamId).eq('role', 'joueuse').order('display_name'),
    supabase.from('convocations').select('member_id, status').eq('event_id', eventId),
  ])
  const pres = new Set((cs ?? []).filter((c) => c.status === 'presente').map((c) => c.member_id))
  return (ps ?? []).map((p) => ({ id: p.id, display_name: p.display_name, presente: pres.has(p.id) }))
    .sort((a, b) => Number(b.presente) - Number(a.presente) || a.display_name.localeCompare(b.display_name))
}
