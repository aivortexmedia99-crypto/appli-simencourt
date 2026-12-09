import { supabase } from '../../lib/supabase'
import type { Role } from '../../lib/roles'

export type Membre = { id: string; role: Role; display_name: string }

export async function listMembers(teamId: string): Promise<Membre[]> {
  const { data, error } = await supabase.from('members_public').select('id, role, display_name')
    .eq('team_id', teamId).order('display_name')
  if (error) throw new Error(error.message)
  return data as Membre[]
}

export async function setRole(memberId: string, role: Role): Promise<void> {
  const { error } = await supabase.from('members').update({ role }).eq('id', memberId)
  if (error) throw new Error(error.message)
}

export async function removeMember(memberId: string): Promise<void> {
  const { error } = await supabase.from('members').delete().eq('id', memberId)
  if (error) throw new Error(error.message)
}
