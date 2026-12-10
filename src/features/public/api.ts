import { supabase } from '../../lib/supabase'

export type MatchPublic = { opponent: string | null; is_home: boolean | null; starts_at: string; location: string | null; competition?: string | null }
export type PagePublic = {
  equipe: string; poule: string | null; prochain: MatchPublic | null; a_venir: MatchPublic[]
  resultats: { starts_at: string | null; home: string; away: string; home_score: number; away_score: number }[]
  classement: { rang: number; name: string; is_us: boolean; pts: number; j: number; diff: number }[]
  direct?: Direct | null
}
export type Direct = {
  opponent: string | null; is_home: boolean | null; statut: 'premiere' | 'mi_temps' | 'seconde' | 'termine'
  period_started_at: string | null; duree: number; nous: number; adverse: number; buts: { minute: number; nous: boolean; nom: string | null }[]
}

export async function getPagePublique(slug: string): Promise<PagePublic | null> {
  const { data } = await supabase.rpc('page_publique', { p_slug: slug })
  return (data as PagePublic) ?? null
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
