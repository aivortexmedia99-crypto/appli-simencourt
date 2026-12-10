import { supabase } from '../../lib/supabase'

/** Crée une équipe du club dont on devient coach ; renvoie son identifiant. */
export async function creerEquipe(nom: string): Promise<string> {
  const { data, error } = await supabase.rpc('creer_equipe', { p_nom: nom })
  if (error) throw new Error(error.message)
  return data as string
}
