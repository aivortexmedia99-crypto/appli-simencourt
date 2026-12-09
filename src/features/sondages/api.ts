import { supabase } from '../../lib/supabase'

export type Poll = { id: string; question: string; multiple: boolean; closes_at: string | null; results: { idx: number; label: string; n: number }[]; mine: number[] }
const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

export async function listPolls(teamId: string): Promise<Poll[]> {
  const { data } = await supabase.from('polls').select('id, question, multiple, closes_at, poll_votes(option_idx)')
    .eq('team_id', teamId).order('created_at', { ascending: false }).limit(20)
  return Promise.all(((data ?? []) as any[]).map(async (p) => {
    const { data: r } = await supabase.rpc('poll_results', { p_poll: p.id })
    return { id: p.id, question: p.question, multiple: p.multiple, closes_at: p.closes_at, results: (r ?? []) as Poll['results'],
      mine: (p.poll_votes ?? []).map((v: { option_idx: number }) => v.option_idx) }
  }))
}
export async function createPoll(teamId: string, question: string, options: string[], multiple: boolean): Promise<void> {
  ok(await supabase.from('polls').insert({ team_id: teamId, question, options, multiple }))
}
export async function votePoll(id: string, choices: number[]): Promise<void> { ok(await supabase.rpc('vote_poll', { p_poll: id, p_choices: choices })) }
export async function deletePoll(id: string): Promise<void> { ok(await supabase.from('polls').delete().eq('id', id)) }
