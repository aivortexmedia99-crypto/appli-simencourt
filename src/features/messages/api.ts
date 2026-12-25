import { suivreEnPanne, supabase } from '../../lib/supabase'
import type { Channel } from './channels'

export type Msg = { id: string; channel: Channel; author_member_id: string | null; body: string; created_at: string
  deleted_at: string | null; reactions: { emoji: string; member_id: string }[] }

const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

export async function listMessages(teamId: string, channel: Channel): Promise<Msg[]> {
  const { data, error } = await supabase.from('messages')
    .select('id, channel, author_member_id, body, created_at, deleted_at, reactions:message_reactions(emoji, member_id)')
    .eq('team_id', teamId).eq('channel', channel).is('deleted_at', null)
    .order('created_at', { ascending: false }).limit(100)
  if (error) throw new Error(error.message)
  return (data as Msg[]).reverse()
}
export async function sendMessage(teamId: string, channel: Channel, body: string): Promise<void> {
  ok(await supabase.from('messages').insert({ team_id: teamId, channel, body }))
}
export async function deleteMessage(id: string): Promise<void> {
  ok(await supabase.from('messages').update({ deleted_at: new Date().toISOString() }).eq('id', id))
}
/** Ajoute ou retire sa réaction (la base ne laisse supprimer que ses propres réactions). */
export async function toggleReaction(messageId: string, emoji: string, mine: boolean): Promise<void> {
  if (mine) ok(await supabase.from('message_reactions').delete().eq('message_id', messageId).eq('emoji', emoji))
  else ok(await supabase.from('message_reactions').insert({ message_id: messageId, emoji }))
}
export async function markRead(teamId: string, channel: Channel): Promise<void> {
  await supabase.rpc('mark_read', { p_team: teamId, p_channel: channel })
}
export async function unreadCounts(teamId: string): Promise<Record<Channel, number>> {
  const { data } = await supabase.rpc('unread_counts', { p_team: teamId })
  const r: Record<Channel, number> = { annonces: 0, equipe: 0, joueuses: 0, staff: 0 }
  for (const x of (data ?? []) as { channel: Channel; n: number }[]) r[x.channel] = x.n
  return r
}
export async function listNames(teamId: string): Promise<Map<string, string>> {
  const { data } = await supabase.from('members_public').select('id, display_name').eq('team_id', teamId)
  return new Map((data ?? []).map((m) => [m.id as string, m.display_name as string]))
}
export function subscribeMessages(teamId: string, channel: Channel, cb: () => void): () => void {
  const ch = supabase.channel(`msg-${teamId}-${channel}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `team_id=eq.${teamId}` }, cb)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'message_reactions' }, cb)
    .subscribe()
  const fin = suivreEnPanne(cb)
  return () => { fin(); supabase.removeChannel(ch) }
}
