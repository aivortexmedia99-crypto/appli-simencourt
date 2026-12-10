import { supabase } from '../../lib/supabase'

export type Rapport = { points_forts: string; a_travailler: string; notes: string }

export async function getRapport(eventId: string): Promise<Rapport> {
  const { data } = await supabase.from('match_rapports').select('points_forts, a_travailler, notes').eq('event_id', eventId).maybeSingle()
  return { points_forts: data?.points_forts ?? '', a_travailler: data?.a_travailler ?? '', notes: data?.notes ?? '' }
}
export async function saveRapport(eventId: string, r: Rapport): Promise<void> {
  const { error } = await supabase.from('match_rapports').upsert({ event_id: eventId, ...r, updated_at: new Date().toISOString() })
  if (error) throw new Error(error.message)
}
