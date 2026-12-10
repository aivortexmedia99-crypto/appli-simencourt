import { supabase } from '../../lib/supabase'

export type Categorie = 'maillots' | 'chasubles' | 'ballons' | 'soins' | 'autre'
export type Materiel = { id: string; nom: string; categorie: Categorie; detenteur: string | null; depuis: string; note: string | null }
const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

export async function listMateriel(teamId: string): Promise<Materiel[]> {
  const { data } = await supabase.from('materiel').select('id, nom, categorie, detenteur, depuis, note').eq('team_id', teamId).order('nom')
  return (data as Materiel[]) ?? []
}
export async function addMateriel(m: { team_id: string; nom: string; categorie: Categorie }): Promise<void> { ok(await supabase.from('materiel').insert(m)) }
export async function preter(id: string, detenteur: string | null): Promise<void> { ok(await supabase.from('materiel').update({ detenteur }).eq('id', id)) }
export async function deleteMateriel(id: string): Promise<void> { ok(await supabase.from('materiel').delete().eq('id', id)) }
