import { supabase } from '../../lib/supabase'

export type Fiche = { poste: string | null; numero: number | null; urgence_nom: string; urgence_tel: string; birth_day: number | null; birth_month: number | null }
export type FichePublique = { member_id: string; poste: string | null; numero: number | null }
const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

export async function getFiche(memberId: string): Promise<Fiche> {
  const [{ data: p }, { data: u }] = await Promise.all([
    supabase.from('player_profiles').select('poste, numero, birth_day, birth_month').eq('member_id', memberId).maybeSingle(),
    supabase.from('emergency_contacts').select('nom, tel').eq('member_id', memberId).maybeSingle(),
  ])
  return { poste: p?.poste ?? null, numero: p?.numero ?? null, urgence_nom: u?.nom ?? '', urgence_tel: u?.tel ?? '', birth_day: p?.birth_day ?? null, birth_month: p?.birth_month ?? null }
}
export async function saveFiche(memberId: string, f: Fiche): Promise<void> {
  ok(await supabase.from('player_profiles').upsert({ member_id: memberId, poste: f.poste, numero: f.numero, birth_day: f.birth_day, birth_month: f.birth_month, updated_at: new Date().toISOString() }))
  if (f.urgence_nom.trim() && f.urgence_tel.trim()) ok(await supabase.from('emergency_contacts').upsert({ member_id: memberId, nom: f.urgence_nom.trim(), tel: f.urgence_tel.trim() }))
  else ok(await supabase.from('emergency_contacts').delete().eq('member_id', memberId))
}
export async function listFiches(): Promise<Map<string, FichePublique>> {
  const { data } = await supabase.from('player_profiles').select('member_id, poste, numero')
  return new Map(((data ?? []) as FichePublique[]).map((f) => [f.member_id, f]))
}
/** Contacts d'urgence : la base ne les renvoie qu'au coach (et à la joueuse elle-même). */
export async function listUrgences(): Promise<Map<string, string>> {
  const { data } = await supabase.from('emergency_contacts').select('member_id, nom, tel')
  return new Map((data ?? []).map((u) => [u.member_id as string, `${u.nom} · ${u.tel}`]))
}
