import { supabase } from '../../lib/supabase'

const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

export type Recu = { numero: string; club: string; joueuse: string; montant_cents: number; methode: string; paid_on: string; saison: string | null; president: string | null; tresoriere: string | null }
export async function getRecu(paymentId: string): Promise<Recu> {
  const { data, error } = await supabase.rpc('recu', { p_payment: paymentId })
  if (error) throw new Error(error.message)
  return data as Recu
}

export type Actu = { id: string; titre: string; texte: string; publiee: boolean; created_at: string }
export async function listActus(teamId: string): Promise<Actu[]> {
  const { data } = await supabase.from('actus').select('id, titre, texte, publiee, created_at').eq('team_id', teamId).order('created_at', { ascending: false }).limit(50)
  return (data as Actu[]) ?? []
}
export async function creerActu(teamId: string, titre: string, texte: string): Promise<void> { ok(await supabase.from('actus').insert({ team_id: teamId, titre, texte })) }
export async function supprimerActu(id: string): Promise<void> { ok(await supabase.from('actus').delete().eq('id', id)) }

export async function nbAbonnes(teamId: string): Promise<number> {
  const { data } = await supabase.rpc('nb_abonnes', { p_team: teamId })
  return Number(data ?? 0)
}
export type LettreEnvoyee = { id: string; sujet: string; envoyee_le: string | null; nb_envois: number | null }
export async function listLettres(teamId: string): Promise<LettreEnvoyee[]> {
  const { data } = await supabase.from('lettres').select('id, sujet, envoyee_le, nb_envois').eq('team_id', teamId).not('envoyee_le', 'is', null).order('envoyee_le', { ascending: false }).limit(20)
  return (data as LettreEnvoyee[]) ?? []
}
export async function creerLettre(teamId: string, sujet: string, contenu: string): Promise<string> {
  const { data, error } = await supabase.from('lettres').insert({ team_id: teamId, sujet, contenu }).select('id').single()
  if (error) throw new Error(error.message)
  return (data as { id: string }).id
}
/** Envoi par la fonction serveur (Resend). Renvoie le nombre d'e-mails partis. */
export async function envoyerLettre(id: string): Promise<number> {
  const { data, error } = await supabase.functions.invoke('lettre-envoi', { body: { lettre_id: id } })
  if (error) {
    const corps = await (error as { context?: Response }).context?.json?.().catch(() => null)
    throw new Error(corps?.error ?? 'envoi_echoue')
  }
  return (data as { envoyes: number }).envoyes
}
export async function seDesabonner(jeton: string): Promise<void> { ok(await supabase.rpc('se_desabonner', { p_jeton: jeton })) }
