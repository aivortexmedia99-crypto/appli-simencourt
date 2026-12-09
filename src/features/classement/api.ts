import { supabase } from '../../lib/supabase'

export type Competition = { id: string; name: string; poule: string | null; fff_url: string | null; base_date: string | null }
export type Ligne = { rang: number; team_id: string; name: string; is_us: boolean; forfait_general: boolean
  pts: number; j: number; g: number; n: number; p: number; bp: number; bc: number; diff: number }
export type Forfait = 'home' | 'away' | null
export type Match = { id: string; journee: number | null; starts_at: string | null; home: string; away: string
  home_score: number | null; away_score: number | null; forfait: Forfait }

export async function getCompetition(teamId: string): Promise<Competition | null> {
  const { data } = await supabase.from('competitions').select('id, name, poule, fff_url, base_date')
    .eq('team_id', teamId).order('created_at', { ascending: false }).limit(1).maybeSingle()
  return (data as Competition) ?? null
}

export async function getClassement(competitionId: string): Promise<Ligne[]> {
  const { data, error } = await supabase.rpc('classement', { p_competition: competitionId })
  if (error) throw new Error(error.message)
  return data as Ligne[]
}

export async function listMatches(competitionId: string): Promise<Match[]> {
  const { data, error } = await supabase.from('comp_matches')
    .select('id, journee, starts_at, home_score, away_score, forfait, home:home_id(name), away:away_id(name)')
    .eq('competition_id', competitionId).order('starts_at')
  if (error) throw new Error(error.message)
  return (data as any[]).map((m) => ({ ...m, home: m.home.name, away: m.away.name }))
}

export async function saveScore(matchId: string, home: number | null, away: number | null, forfait: Forfait): Promise<void> {
  const { error } = await supabase.from('comp_matches').update({ home_score: home, away_score: away, forfait }).eq('id', matchId)
  if (error) throw new Error(error.message)
}
