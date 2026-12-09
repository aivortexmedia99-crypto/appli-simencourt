import { supabase } from '../../lib/supabase'

export type Anniv = { member_id: string; nom: string; jour: number; mois: number }
export type Ressenti = { member_id: string; forme: number; fatigue: number }

export async function listAnniversaires(teamId: string): Promise<Anniv[]> {
  const [{ data: p }, { data: m }] = await Promise.all([
    supabase.from('player_profiles').select('member_id, birth_day, birth_month').not('birth_day', 'is', null),
    supabase.from('members_public').select('id, display_name').eq('team_id', teamId),
  ])
  const noms = new Map((m ?? []).map((x) => [x.id as string, x.display_name as string]))
  return ((p ?? []) as { member_id: string; birth_day: number; birth_month: number }[])
    .filter((x) => noms.has(x.member_id))
    .map((x) => ({ member_id: x.member_id, nom: noms.get(x.member_id)!, jour: x.birth_day, mois: x.birth_month }))
}

export async function getMonRessenti(eventId: string, memberId: string): Promise<Ressenti | null> {
  const { data } = await supabase.from('match_feedback').select('member_id, forme, fatigue').eq('event_id', eventId).eq('member_id', memberId).maybeSingle()
  return (data as Ressenti) ?? null
}
export async function saveRessenti(eventId: string, memberId: string, forme: number, fatigue: number): Promise<void> {
  const { error } = await supabase.from('match_feedback').upsert({ event_id: eventId, member_id: memberId, forme, fatigue })
  if (error) throw new Error(error.message)
}
/** Coach : toutes les réponses du match (la base ne renvoie que la sienne à une joueuse). */
export async function listRessentis(eventId: string): Promise<Ressenti[]> {
  const { data } = await supabase.from('match_feedback').select('member_id, forme, fatigue').eq('event_id', eventId)
  return (data as Ressenti[]) ?? []
}
