import { supabase } from '../../lib/supabase'
import { getClassement, getCompetition, listMatches, type Match } from '../classement/api'

export async function setLogo(teamId: string, cle: string, path: string | null): Promise<void> {
  const { error } = path
    ? await supabase.from('logos_adversaires').upsert({ team_id: teamId, adversaire: cle, path })
    : await supabase.from('logos_adversaires').delete().eq('team_id', teamId).eq('adversaire', cle)
  if (error) throw new Error(error.message)
}
export async function getNotes(teamId: string, cle: string): Promise<string> {
  const { data } = await supabase.from('adversaires_notes').select('notes').eq('team_id', teamId).eq('adversaire', cle).maybeSingle()
  return (data?.notes as string) ?? ''
}
export async function saveNotes(teamId: string, cle: string, notes: string): Promise<void> {
  const { error } = await supabase.from('adversaires_notes').upsert({ team_id: teamId, adversaire: cle, notes, updated_at: new Date().toISOString() })
  if (error) throw new Error(error.message)
}
/** Matchs de la poule et nom de notre équipe dans la poule. */
export async function listConfrontations(teamId: string): Promise<{ us: string; matches: Match[] }> {
  const c = await getCompetition(teamId)
  if (!c) return { us: '', matches: [] }
  const [t, m] = await Promise.all([getClassement(c.id), listMatches(c.id)])
  return { us: t.find((l) => l.is_us)?.name ?? '', matches: m }
}
