import { supabase } from '../../lib/supabase'

/** Crée une équipe du club dont on devient coach ; renvoie son identifiant. */
export async function creerEquipe(nom: string): Promise<string> {
  const { data, error } = await supabase.rpc('creer_equipe', { p_nom: nom })
  if (error) throw new Error(error.message)
  return data as string
}

/** Supprime une équipe qu'on a créée, avec tout son contenu (irréversible). */
export async function supprimerEquipe(teamId: string): Promise<void> {
  const { error } = await supabase.rpc('supprimer_equipe', { p_team: teamId })
  if (error) throw new Error(error.message)
}
