import { supabase } from '../../lib/supabase'
import type { Role } from '../../lib/roles'
import type { Bureau } from '../../lib/bureau'

export type Membre = { id: string; role: Role; display_name: string; bureau?: Bureau | null }

export async function listMembers(teamId: string): Promise<Membre[]> {
  const { data, error } = await supabase.from('members_public').select('id, role, display_name, bureau')
    .eq('team_id', teamId).order('display_name')
  if (error) throw new Error(error.message)
  return data as Membre[]
}

export async function setRole(memberId: string, role: Role): Promise<void> {
  const { error } = await supabase.from('members').update({ role }).eq('id', memberId)
  if (error) throw new Error(error.message)
}

export async function setBureau(memberId: string, bureau: Bureau | null): Promise<void> {
  const { error } = await supabase.from('members').update({ bureau }).eq('id', memberId)
  if (error) throw new Error(error.message.includes('members_bureau_unique') ? 'bureau_pris' : error.message)
}

export type Lien = { parent_id: string; joueuse_id: string }
export async function listLiens(): Promise<Lien[]> {
  const { data } = await supabase.from('parent_links').select('parent_id, joueuse_id')
  return (data as Lien[]) ?? []
}
export async function lier(parentId: string, joueuseId: string): Promise<void> {
  const { error } = await supabase.from('parent_links').insert({ parent_id: parentId, joueuse_id: joueuseId })
  if (error && !/duplicate key/.test(error.message)) throw new Error(error.message)
}
export async function delier(parentId: string, joueuseId: string): Promise<void> {
  const { error } = await supabase.from('parent_links').delete().eq('parent_id', parentId).eq('joueuse_id', joueuseId)
  if (error) throw new Error(error.message)
}

export async function removeMember(memberId: string): Promise<void> {
  const { error } = await supabase.from('members').delete().eq('id', memberId)
  if (error) throw new Error(error.message)
}
