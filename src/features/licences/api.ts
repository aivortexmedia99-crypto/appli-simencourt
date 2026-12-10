import { supabase } from '../../lib/supabase'

export type Licence = { numero: string | null; certificat_jusquau: string | null }
export type LigneLicence = Licence & { member_id: string; display_name: string; validee: boolean }
const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

export async function getMaLicence(memberId: string): Promise<(Licence & { validee: boolean }) | null> {
  const { data } = await supabase.from('licences').select('numero, certificat_jusquau, validee').eq('member_id', memberId).maybeSingle()
  return data as (Licence & { validee: boolean }) | null
}
export async function saveMaLicence(memberId: string, l: Licence): Promise<void> {
  ok(await supabase.from('licences').upsert({ member_id: memberId, ...l, updated_at: new Date().toISOString() }))
}
/** Coach : toutes les joueuses et arbitres, avec ou sans licence renseignée. */
export async function listLicences(teamId: string): Promise<LigneLicence[]> {
  const [{ data: ms }, { data: ls }] = await Promise.all([
    supabase.from('members_public').select('id, display_name, role').eq('team_id', teamId).in('role', ['joueuse', 'arbitre']).order('display_name'),
    supabase.from('licences').select('member_id, numero, validee, certificat_jusquau'),
  ])
  const par = new Map(((ls ?? []) as LigneLicence[]).map((l) => [l.member_id, l]))
  return ((ms ?? []) as { id: string; display_name: string }[]).map((m) => ({
    member_id: m.id, display_name: m.display_name, numero: null, validee: false, certificat_jusquau: null, ...par.get(m.id),
  }))
}
export async function validerLicence(memberId: string, validee: boolean): Promise<void> {
  ok(await supabase.from('licences').upsert({ member_id: memberId, validee }))
}
