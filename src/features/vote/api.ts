import { supabase } from '../../lib/supabase'

export type MonVote = { voted_member_id: string | null; votantes: number; ferme_le: string | null }
export type Resultat = { member_id: string; display_name: string; votes: number }

export async function monVote(eventId: string): Promise<MonVote | null> {
  const { data } = await supabase.rpc('mon_vote', { p_event: eventId })
  return ((data as MonVote[]) ?? [])[0] ?? null
}
export async function voter(eventId: string, memberId: string): Promise<void> {
  const { error } = await supabase.rpc('voter', { p_event: eventId, p_for: memberId })
  if (error) throw new Error(error.message)
}
export async function resultats(eventId: string): Promise<Resultat[]> {
  const { data } = await supabase.rpc('resultats_vote', { p_event: eventId })
  return (data as Resultat[]) ?? []
}
