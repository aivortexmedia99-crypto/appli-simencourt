import { supabase } from '../../lib/supabase'
import type { Action, Lineup, Sheet } from '../match/logic'
import type { Player } from '../match/api'

export type StatsData = { players: Player[]; sheets: Sheet[]; lineup: Lineup[]; actions: Action[]; convocations: { member_id: string; status: string }[] }

export async function loadTeamStatsData(teamId: string): Promise<StatsData> {
  const [p, s, l, a, c] = await Promise.all([
    supabase.from('members_public').select('id, display_name').eq('team_id', teamId).eq('role', 'joueuse').order('display_name'),
    supabase.from('match_sheets').select('event_id, status, period_started_at, duree, comp_match_id, events!inner(team_id)').eq('events.team_id', teamId),
    supabase.from('match_lineup').select('event_id, member_id, titulaire'),
    supabase.from('match_actions').select('id, event_id, side, kind, minute, member_id, assist_member_id, member_out_id, opp_number, opp_name, created_at'),
    supabase.from('convocations').select('member_id, status, events!inner(team_id, starts_at)').eq('events.team_id', teamId).lt('events.starts_at', new Date().toISOString()),
  ])
  return {
    players: (p.data as Player[]) ?? [],
    sheets: ((s.data as any[]) ?? []).map(({ events: _e, ...x }) => x as Sheet),
    lineup: (l.data as Lineup[]) ?? [],
    actions: (a.data as Action[]) ?? [],
    convocations: ((c.data as any[]) ?? []).map((x) => ({ member_id: x.member_id, status: x.status })),
  }
}
