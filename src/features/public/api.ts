import { supabase } from '../../lib/supabase'

export type MatchPublic = { opponent: string | null; is_home: boolean | null; starts_at: string; location: string | null; competition?: string | null }
export type PagePublic = {
  equipe: string; poule: string | null; prochain: MatchPublic | null; a_venir: MatchPublic[]
  resultats: { starts_at: string | null; home: string; away: string; home_score: number; away_score: number }[]
  classement: { rang: number; name: string; is_us: boolean; pts: number; j: number; diff: number }[]
  direct?: Direct | null
  sponsors?: { nom: string; url: string | null; logo_path: string | null }[]
  pronos?: { nom: string; points: number; exacts: number }[]
  videos?: { titre: string; url: string; opponent: string | null; starts_at: string }[]
  livre_or?: { pseudo: string; message: string; created_at: string }[]
  actus?: { titre: string; texte: string; created_at: string }[]
}
export type Direct = {
  opponent: string | null; is_home: boolean | null; statut: 'premiere' | 'mi_temps' | 'seconde' | 'termine'
  period_started_at: string | null; duree: number; nous: number; adverse: number; buts: { minute: number; nous: boolean; nom: string | null }[]
}

export async function getPagePublique(slug: string): Promise<PagePublic | null> {
  const { data } = await supabase.rpc('page_publique', { p_slug: slug })
  return (data as PagePublic) ?? null
}
export const logoUrl = (path: string) => supabase.storage.from('sponsors').getPublicUrl(path).data.publicUrl

export type Demande = { prenom: string; nom: string; contact: string; poste: string; message: string; consentement: boolean }
/** « Viens essayer » : demande envoyée au coach (sans compte). */
export async function postuler(slug: string, d: Demande, marraine: string | null = null): Promise<void> {
  const { error } = await supabase.rpc('postuler', { p_slug: slug, p_prenom: d.prenom, p_nom: d.nom, p_contact: d.contact, p_poste: d.poste, p_message: d.message, p_consentement: d.consentement, p_marraine: marraine })
  if (error) throw new Error(error.message)
}

export async function pronostiquerPublic(slug: string, pseudo: string, nous: number, eux: number): Promise<void> {
  const { error } = await supabase.rpc('pronostiquer_public', { p_slug: slug, p_pseudo: pseudo, p_nous: nous, p_eux: eux })
  if (error) throw new Error(error.message)
}
export async function laisserMessage(slug: string, pseudo: string, message: string): Promise<void> {
  const { error } = await supabase.rpc('laisser_message', { p_slug: slug, p_pseudo: pseudo, p_message: message })
  if (error) throw new Error(error.message)
}

export async function getPageState(teamId: string): Promise<{ public_page: boolean; public_slug: string | null }> {
  const { data } = await supabase.from('teams').select('public_page, public_slug').eq('id', teamId).maybeSingle()
  return (data as { public_page: boolean; public_slug: string | null }) ?? { public_page: false, public_slug: null }
}
export async function ouvrirPage(teamId: string, slug: string): Promise<void> {
  const { error } = await supabase.rpc('ouvrir_page_publique', { p_team: teamId, p_slug: slug })
  if (error) throw new Error(error.message)
}
export async function fermerPage(teamId: string): Promise<void> {
  const { error } = await supabase.rpc('fermer_page_publique', { p_team: teamId })
  if (error) throw new Error(error.message)
}
export async function sAbonner(slug: string, email: string, consentement: boolean): Promise<void> {
  const { error } = await supabase.rpc('s_abonner', { p_slug: slug, p_email: email, p_consentement: consentement })
  if (error) throw new Error(error.message)
}
