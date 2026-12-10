import { supabase } from '../../lib/supabase'
import type { Channel } from '../messages/channels'

export type Kind = 'recap' | 'rappel_veille' | 'coup_envoi' | 'sondages' | 'anniversaires' | 'ressenti' | 'taches'
export type Prefs = { muted_channels: Channel[]; notif_buts: boolean; muted_kinds: Kind[] }
export const KINDS: [Kind, string][] = [
  ['rappel_veille', 'Rappel la veille du match'], ['coup_envoi', 'Coup d’envoi des matchs'], ['sondages', 'Nouveaux sondages'],
  ['recap', 'Récap du dimanche soir'], ['anniversaires', 'Anniversaires'], ['ressenti', 'Ressenti après match'], ['taches', 'Tâches confiées'],
]

export async function getPrefs(memberId: string): Promise<Prefs> {
  const { data } = await supabase.from('member_prefs').select('muted_channels, notif_buts, muted_kinds').eq('member_id', memberId).maybeSingle()
  return { muted_channels: [], notif_buts: true, muted_kinds: [], ...(data as Partial<Prefs> | null) }
}
export async function savePrefs(memberId: string, p: Prefs): Promise<void> {
  const { error } = await supabase.from('member_prefs').upsert({ member_id: memberId, ...p })
  if (error) throw new Error(error.message)
}

/** Jeton secret personnel pour l'abonnement à l'agenda (créé au premier appel). */
export async function monJetonAgenda(): Promise<string> {
  const { data, error } = await supabase.rpc('mon_jeton_agenda')
  if (error) throw new Error(error.message)
  return data as string
}
