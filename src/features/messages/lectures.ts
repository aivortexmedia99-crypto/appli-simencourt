import { supabase } from '../../lib/supabase'

export type Lecture = { member_id: string; display_name: string; lu: boolean }
export async function listLectures(messageId: string): Promise<Lecture[]> {
  const { data, error } = await supabase.rpc('lectures_annonce', { p_message: messageId })
  if (error) throw new Error(error.message)
  return (data as Lecture[]) ?? []
}
export async function relancerLecture(messageId: string): Promise<number> {
  const { data, error } = await supabase.rpc('relancer_lecture', { p_message: messageId })
  if (error) throw new Error(error.message)
  return (data as number) ?? 0
}
