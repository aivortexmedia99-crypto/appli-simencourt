import { supabase } from '../../lib/supabase'

export type Motif = 'blessure' | 'vacances' | 'autre'
export type Absence = { id: string; member_id: string; starts_on: string; ends_on: string; motif: Motif; note: string | null }
export type NewAbsence = Omit<Absence, 'id'> & { team_id: string }

const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }
const COLS = 'id, member_id, starts_on, ends_on, motif, note'

export async function listMesAbsences(memberId: string): Promise<Absence[]> {
  const { data } = await supabase.from('absences').select(COLS).eq('member_id', memberId)
    .gte('ends_on', new Date().toISOString().slice(0, 10)).order('starts_on')
  return (data as Absence[]) ?? []
}
/** Coach : absences en cours ou à venir de toute l'équipe. */
export async function listAbsencesEquipe(teamId: string): Promise<Absence[]> {
  const { data } = await supabase.from('absences').select(COLS).eq('team_id', teamId)
    .gte('ends_on', new Date().toISOString().slice(0, 10)).order('starts_on')
  return (data as Absence[]) ?? []
}
export async function addAbsence(a: NewAbsence): Promise<void> { ok(await supabase.from('absences').insert(a)) }
export async function deleteAbsence(id: string): Promise<void> { ok(await supabase.from('absences').delete().eq('id', id)) }
