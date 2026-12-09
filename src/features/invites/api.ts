import { supabase } from '../../lib/supabase'
import type { Role } from '../../lib/roles'

export async function acceptInvite(token: string, displayName: string): Promise<void> {
  const { error } = await supabase.rpc('accept_invite', { p_token: token, p_display_name: displayName })
  if (error) throw new Error(error.message)
}

/** Renvoie un lien d'invitation encore valide pour ce rôle, ou en crée un. */
export async function getOrCreateInvite(teamId: string, role: Role): Promise<string> {
  const { data } = await supabase.from('invites').select('token, uses, max_uses')
    .eq('team_id', teamId).eq('role', role).gt('expires_at', new Date().toISOString())
    .order('expires_at', { ascending: false })
  const ok = (data ?? []).find((i) => i.uses < i.max_uses)
  if (ok) return ok.token
  const { data: created, error } = await supabase.from('invites').insert({ team_id: teamId, role }).select('token').single()
  if (error) throw new Error(error.message)
  return created.token
}
