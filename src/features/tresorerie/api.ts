import { supabase } from '../../lib/supabase'
import type { Ligne } from './logic'

const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

export async function listFinances(teamId: string): Promise<Ligne[]> {
  const { data } = await supabase.from('finances').select('id, jour, libelle, categorie, sens, montant_cents').eq('team_id', teamId).order('jour', { ascending: false })
  return (data as Ligne[]) ?? []
}
/** Total des cotisations encaissées (paiements enregistrés). */
export async function totalCotisations(teamId: string): Promise<number> {
  const { data } = await supabase.from('payments').select('montant_cents').eq('team_id', teamId)
  return ((data ?? []) as { montant_cents: number }[]).reduce((n, p) => n + p.montant_cents, 0)
}
export async function addFinance(l: Omit<Ligne, 'id'> & { team_id: string }): Promise<void> { ok(await supabase.from('finances').insert(l)) }
export async function deleteFinance(id: string): Promise<void> { ok(await supabase.from('finances').delete().eq('id', id)) }
