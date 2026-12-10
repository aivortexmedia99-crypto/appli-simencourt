import { supabase } from '../../lib/supabase'

export type Categorie = 'echauffement' | 'technique' | 'tactique' | 'physique' | 'jeu' | 'retour_calme'
export type Exercice = { id: string; titre: string; categorie: Categorie | string; duree_min: number; description: string | null; materiel: string | null }
export type NouvelExercice = Omit<Exercice, 'id'>
const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

export const CATEGORIES: [Categorie, string][] = [
  ['echauffement', 'Échauffement'], ['technique', 'Technique'], ['tactique', 'Tactique'], ['physique', 'Physique'], ['jeu', 'Jeu'], ['retour_calme', 'Retour au calme'],
]
export const catLabel = (c: string) => CATEGORIES.find((x) => x[0] === c)?.[1] ?? c

/** Pour démarrer : exercices classiques du football à 8. */
export const EXERCICES_BASE: NouvelExercice[] = [
  { titre: 'Échauffement ballon par deux', categorie: 'echauffement', duree_min: 10, description: 'Passes courtes, contrôles orientés, puis talonnades et jongles en se déplaçant.', materiel: '1 ballon pour 2' },
  { titre: 'Toros (rondo 5 contre 2)', categorie: 'technique', duree_min: 15, description: 'Carré de 10 m. Conserver le ballon à 2 touches max ; celle qui perd la balle passe au milieu.', materiel: '4 plots, chasubles' },
  { titre: 'Conduite et dribble en slalom', categorie: 'technique', duree_min: 10, description: 'Slalom entre plots pied droit puis pied gauche, accélération à la sortie.', materiel: '10 plots' },
  { titre: 'Frappes après une-deux', categorie: 'technique', duree_min: 15, description: 'Une-deux avec la remiseuse à 20 m, frappe au but. Alterner les côtés.', materiel: 'Ballons, but' },
  { titre: 'Conservation 4 contre 4 + 2 jokers', categorie: 'tactique', duree_min: 15, description: '10 passes = 1 point. Les jokers jouent avec l’équipe en possession.', materiel: 'Chasubles de 3 couleurs' },
  { titre: 'Pressing à la perte', categorie: 'tactique', duree_min: 15, description: 'Jeu réduit : après une perte, l’équipe a 5 secondes pour récupérer, sinon point adverse.', materiel: 'Chasubles, 4 mini-buts' },
  { titre: 'Fractionné 30/30', categorie: 'physique', duree_min: 12, description: '30 s de course rapide, 30 s de marche, 2 séries de 6.', materiel: 'Plots' },
  { titre: 'Match à thème (2 touches)', categorie: 'jeu', duree_min: 25, description: 'Match à 8, deux touches de balle maximum, but valable après au moins 3 passes.', materiel: 'Chasubles, 2 buts' },
  { titre: 'Étirements et retour au calme', categorie: 'retour_calme', duree_min: 10, description: 'Footing léger puis étirements des ischios, quadriceps, adducteurs et mollets.', materiel: null },
]

export async function listExercices(teamId: string): Promise<Exercice[]> {
  const { data } = await supabase.from('exercices').select('id, titre, categorie, duree_min, description, materiel').eq('team_id', teamId).order('categorie').order('titre')
  return (data as Exercice[]) ?? []
}
export async function addExercices(teamId: string, ex: NouvelExercice[]): Promise<void> { ok(await supabase.from('exercices').insert(ex.map((e) => ({ ...e, team_id: teamId })))) }
export async function deleteExercice(id: string): Promise<void> { ok(await supabase.from('exercices').delete().eq('id', id)) }
export async function getSeance(eventId: string): Promise<Exercice[]> {
  const { data } = await supabase.from('seance_exercices').select('ordre, exercices(id, titre, categorie, duree_min, description, materiel)').eq('event_id', eventId).order('ordre')
  return ((data ?? []) as unknown as { exercices: Exercice }[]).map((x) => x.exercices).filter(Boolean)
}
export async function ajouterASeance(eventId: string, exerciceId: string, ordre: number): Promise<void> {
  ok(await supabase.from('seance_exercices').upsert({ event_id: eventId, exercice_id: exerciceId, ordre }))
}
export async function retirerDeSeance(eventId: string, exerciceId: string): Promise<void> {
  ok(await supabase.from('seance_exercices').delete().eq('event_id', eventId).eq('exercice_id', exerciceId))
}
