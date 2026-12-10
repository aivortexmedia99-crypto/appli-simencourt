import { supabase } from '../../lib/supabase'
import type { Channel } from './channels'

export type Programme = { id: string; body: string; envoyer_a: string }

/** Mes messages programmés pas encore partis, dans ce salon. */
export async function listProgrammes(teamId: string, channel: Channel): Promise<Programme[]> {
  const { data } = await supabase.from('messages_programmes').select('id, body, envoyer_a')
    .eq('team_id', teamId).eq('channel', channel).is('envoye_at', null).order('envoyer_a')
  return (data as Programme[]) ?? []
}
export async function programmer(teamId: string, channel: Channel, body: string, envoyerA: string): Promise<void> {
  const { error } = await supabase.from('messages_programmes').insert({ team_id: teamId, channel, body, envoyer_a: envoyerA })
  if (error) throw new Error(error.message)
}
export async function annulerProgramme(id: string): Promise<void> {
  const { error } = await supabase.from('messages_programmes').delete().eq('id', id)
  if (error) throw new Error(error.message)
}
