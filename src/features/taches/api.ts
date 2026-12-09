import { supabase } from '../../lib/supabase'

export type Task = { id: string; label: string; member_id: string | null; done: boolean }
const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

export async function listTasks(eventId: string): Promise<Task[]> {
  const { data } = await supabase.from('event_tasks').select('id, label, member_id, done').eq('event_id', eventId).order('created_at')
  return (data as Task[]) ?? []
}
export async function addTask(eventId: string, label: string): Promise<void> { ok(await supabase.from('event_tasks').insert({ event_id: eventId, label })) }
export async function assignTask(id: string, memberId: string | null): Promise<void> { ok(await supabase.from('event_tasks').update({ member_id: memberId }).eq('id', id)) }
export async function deleteTask(id: string): Promise<void> { ok(await supabase.from('event_tasks').delete().eq('id', id)) }
export async function takeTask(id: string): Promise<void> { ok(await supabase.rpc('take_task', { p_task: id })) }
export async function taskCounts(teamId: string): Promise<Map<string, number>> {
  const { data } = await supabase.rpc('task_counts', { p_team: teamId })
  return new Map(((data ?? []) as { member_id: string; n: number }[]).map((r) => [r.member_id, r.n]))
}
export async function listAssignables(teamId: string): Promise<{ id: string; display_name: string }[]> {
  const { data } = await supabase.from('members_public').select('id, display_name').eq('team_id', teamId).in('role', ['coach', 'joueuse', 'parent']).order('display_name')
  return data ?? []
}
