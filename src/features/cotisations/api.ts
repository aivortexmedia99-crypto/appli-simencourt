import { supabase } from '../../lib/supabase'

export type Settings = { saison: string; montant_cents: number; helloasso_url: string | null }
export type Payment = { id: string; montant_cents: number; methode: string; paid_on: string }
export type Ligne = { member_id: string; display_name: string; paye_cents: number; reste_cents: number }
const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

export async function getSettings(teamId: string): Promise<Settings | null> {
  const { data } = await supabase.from('cotisation_settings').select('saison, montant_cents, helloasso_url').eq('team_id', teamId).maybeSingle()
  return (data as Settings) ?? null
}
export async function saveSettings(teamId: string, s: Settings): Promise<void> { ok(await supabase.from('cotisation_settings').upsert({ team_id: teamId, ...s })) }
export async function myPayments(memberId: string): Promise<Payment[]> {
  const { data } = await supabase.from('payments').select('id, montant_cents, methode, paid_on').eq('member_id', memberId).order('paid_on')
  return (data as Payment[]) ?? []
}
export async function bilan(teamId: string): Promise<Ligne[]> {
  const { data } = await supabase.rpc('cotisations_bilan', { p_team: teamId })
  return (data as Ligne[]) ?? []
}
export async function addPayment(teamId: string, memberId: string, cents: number, methode: string): Promise<void> {
  ok(await supabase.from('payments').insert({ team_id: teamId, member_id: memberId, montant_cents: cents, methode }))
}
export async function relancer(memberId: string): Promise<void> { ok(await supabase.rpc('relancer_cotisation', { p_member: memberId })) }
