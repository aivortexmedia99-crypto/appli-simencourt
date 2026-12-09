import { supabase } from '../../lib/supabase'
import type { Channel } from '../messages/channels'

export type Prefs = { muted_channels: Channel[]; notif_buts: boolean }

export async function getPrefs(memberId: string): Promise<Prefs> {
  const { data } = await supabase.from('member_prefs').select('muted_channels, notif_buts').eq('member_id', memberId).maybeSingle()
  return (data as Prefs) ?? { muted_channels: [], notif_buts: true }
}
export async function savePrefs(memberId: string, p: Prefs): Promise<void> {
  const { error } = await supabase.from('member_prefs').upsert({ member_id: memberId, ...p })
  if (error) throw new Error(error.message)
}
