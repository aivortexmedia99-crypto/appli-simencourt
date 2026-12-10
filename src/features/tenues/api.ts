import { supabase } from '../../lib/supabase'
import type { Article, Commande } from './logic'

export type Campagne = { id: string; titre: string; date_limite: string; articles: Article[] }
const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

export async function listCampagnes(teamId: string): Promise<Campagne[]> {
  const { data } = await supabase.from('tenue_campagnes').select('id, titre, date_limite, articles:tenue_articles(id, nom, prix_cents)')
    .eq('team_id', teamId).order('date_limite', { ascending: false })
  return (data as Campagne[]) ?? []
}
/** Les commandes que la base laisse voir : les miennes, ou toutes pour le coach. */
export async function listCommandes(): Promise<Commande[]> {
  const { data } = await supabase.from('tenue_commandes').select('id, article_id, member_id, taille, quantite, flocage')
  return (data as Commande[]) ?? []
}
export async function commander(c: Omit<Commande, 'id'>): Promise<void> { ok(await supabase.from('tenue_commandes').insert(c)) }
export async function annulerCommande(id: string): Promise<void> { ok(await supabase.from('tenue_commandes').delete().eq('id', id)) }
export async function creerCampagne(teamId: string, c: { titre: string; date_limite: string; articles: { nom: string; prix_cents: number }[] }): Promise<void> {
  const { data, error } = await supabase.from('tenue_campagnes').insert({ team_id: teamId, titre: c.titre, date_limite: c.date_limite }).select('id').single()
  if (error) throw new Error(error.message)
  ok(await supabase.from('tenue_articles').insert(c.articles.map((a) => ({ ...a, campagne_id: (data as { id: string }).id }))))
}
export async function supprimerCampagne(id: string): Promise<void> { ok(await supabase.from('tenue_campagnes').delete().eq('id', id)) }
