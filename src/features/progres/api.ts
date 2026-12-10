import { supabase } from '../../lib/supabase'

export type Objectif = { id: string; member_id: string; texte: string; echeance: string | null; atteint: boolean; commentaire_coach: string | null; created_at: string }
const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

export async function listObjectifs(memberId: string): Promise<Objectif[]> {
  const { data } = await supabase.from('objectifs').select('id, member_id, texte, echeance, atteint, commentaire_coach, created_at').eq('member_id', memberId).order('created_at')
  return (data as Objectif[]) ?? []
}
export async function ajouterObjectif(memberId: string, texte: string, echeance: string | null): Promise<void> {
  ok(await supabase.from('objectifs').insert({ member_id: memberId, texte, echeance }))
}
export async function majObjectif(id: string, p: Partial<Pick<Objectif, 'atteint' | 'commentaire_coach' | 'echeance'>>): Promise<void> {
  ok(await supabase.from('objectifs').update(p).eq('id', id))
}
export async function supprimerObjectif(id: string): Promise<void> { ok(await supabase.from('objectifs').delete().eq('id', id)) }
