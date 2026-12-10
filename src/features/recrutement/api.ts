import { supabase } from '../../lib/supabase'

export type Candidature = { id: string; prenom: string; nom: string | null; contact: string; poste: string | null; message: string | null; traitee: boolean; created_at: string; marraine?: string | null }
const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

export async function listCandidatures(teamId: string): Promise<Candidature[]> {
  const { data } = await supabase.from('candidatures').select('id, prenom, nom, contact, poste, message, traitee, created_at, marraine:members!candidatures_marraine_id_fkey(display_name)').eq('team_id', teamId).order('created_at', { ascending: false })
  return ((data ?? []) as unknown as (Omit<Candidature, 'marraine'> & { marraine: { display_name: string } | null })[]).map((c) => ({ ...c, marraine: c.marraine?.display_name ?? null }))
}
export async function marquerTraitee(id: string, traitee: boolean): Promise<void> { ok(await supabase.from('candidatures').update({ traitee }).eq('id', id)) }
export async function supprimerCandidature(id: string): Promise<void> { ok(await supabase.from('candidatures').delete().eq('id', id)) }
