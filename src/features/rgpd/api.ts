import { supabase } from '../../lib/supabase'

const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

export async function maVersion(): Promise<number | null> {
  const { data, error } = await supabase.rpc('ma_version_confidentialite')
  if (error) throw new Error(error.message)
  return (data as number | null) ?? null
}
export async function accepter(version: number): Promise<void> { ok(await supabase.rpc('accepter_confidentialite', { p_version: version })) }
export async function quitterEquipe(teamId: string): Promise<void> { ok(await supabase.rpc('quitter_equipe', { p_team: teamId })) }
export async function supprimerMonCompte(): Promise<void> { ok(await supabase.rpc('supprimer_mon_compte')) }
export async function deconnecter(): Promise<void> { await supabase.auth.signOut() }
