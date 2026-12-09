import { supabase } from '../../lib/supabase'
import type { Action, Lineup, Sheet, SheetStatus } from './logic'

export type EventLite = { id: string; team_id: string; opponent: string | null; is_home: boolean | null; format: 'a11' | 'a8'; starts_at: string }
export type Player = { id: string; display_name: string }
export type CompMatchChoice = { id: string; label: string }
export type NewAction = Omit<Action, 'id' | 'created_at'>

const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

export async function getEventLite(id: string): Promise<EventLite | null> {
  const { data } = await supabase.from('events').select('id, team_id, opponent, is_home, format, starts_at').eq('id', id).maybeSingle()
  return (data as EventLite) ?? null
}
export async function getSheet(eventId: string): Promise<Sheet | null> {
  const { data } = await supabase.from('match_sheets').select('event_id, status, period_started_at, duree, comp_match_id').eq('event_id', eventId).maybeSingle()
  return (data as Sheet) ?? null
}
export async function createSheet(eventId: string, duree: number, compMatchId: string | null, lineup: Omit<Lineup, 'event_id'>[]): Promise<void> {
  ok(await supabase.from('match_sheets').insert({ event_id: eventId, duree, comp_match_id: compMatchId }))
  if (lineup.length) ok(await supabase.from('match_lineup').insert(lineup.map((l) => ({ ...l, event_id: eventId }))))
}
export async function listLineup(eventId: string): Promise<Lineup[]> {
  const { data } = await supabase.from('match_lineup').select('event_id, member_id, titulaire').eq('event_id', eventId)
  return (data as Lineup[]) ?? []
}
export async function listPlayers(teamId: string): Promise<Player[]> {
  const { data } = await supabase.from('members_public').select('id, display_name').eq('team_id', teamId).eq('role', 'joueuse').order('display_name')
  return (data as Player[]) ?? []
}
export async function listActions(eventId: string): Promise<Action[]> {
  const { data } = await supabase.from('match_actions')
    .select('id, event_id, side, kind, minute, member_id, assist_member_id, member_out_id, opp_number, opp_name, created_at')
    .eq('event_id', eventId).order('created_at')
  return (data as Action[]) ?? []
}
export async function addAction(a: NewAction): Promise<void> { ok(await supabase.from('match_actions').insert(a)) }
export async function deleteAction(id: string): Promise<void> { ok(await supabase.from('match_actions').delete().eq('id', id)) }
export async function setStatus(eventId: string, status: SheetStatus): Promise<void> {
  const patch: Record<string, unknown> = { status, updated_at: new Date().toISOString() }
  if (status === 'premiere' || status === 'seconde') patch.period_started_at = new Date().toISOString()
  ok(await supabase.from('match_sheets').update(patch).eq('event_id', eventId))
}
export async function terminer(eventId: string): Promise<void> { ok(await supabase.rpc('terminer_match', { p_event: eventId })) }

/** Matchs de championnat de notre équipe encore sans score, pour lier la feuille. */
export async function listOurCompMatches(teamId: string): Promise<CompMatchChoice[]> {
  const { data } = await supabase.from('comp_matches')
    .select('id, starts_at, home_score, home:home_id(name, is_us), away:away_id(name, is_us), competitions!inner(team_id)')
    .eq('competitions.team_id', teamId).is('home_score', null).order('starts_at')
  return ((data as any[]) ?? []).filter((m) => m.home.is_us || m.away.is_us)
    .map((m) => ({ id: m.id, label: `${m.home.name} - ${m.away.name}${m.starts_at ? ' · ' + new Date(m.starts_at).toLocaleDateString('fr-FR') : ''}` }))
}

export function subscribeMatch(eventId: string, cb: () => void): () => void {
  const ch = supabase.channel('match-' + eventId)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'match_actions', filter: `event_id=eq.${eventId}` }, cb)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'match_sheets', filter: `event_id=eq.${eventId}` }, cb)
    .subscribe()
  return () => { supabase.removeChannel(ch) }
}
