import { supabase } from '../../lib/supabase'

const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

// Contact d'urgence (table emergency_contacts, partagée avec l'ancienne « Ma fiche »)
export type Urgence = { contact_nom: string; contact_tel: string; lien: string; infos: string }
type Row = { member_id: string; nom: string; tel: string; lien: string | null; infos: string | null }
const versUrgence = (r: Row) => ({ member_id: r.member_id, contact_nom: r.nom, contact_tel: r.tel, lien: r.lien ?? '', infos: r.infos ?? '' })
export async function getUrgence(memberId: string): Promise<Urgence | null> {
  const { data } = await supabase.from('emergency_contacts').select('member_id, nom, tel, lien, infos').eq('member_id', memberId).maybeSingle()
  return data ? versUrgence(data as Row) : null
}
export async function saveUrgence(memberId: string, u: Urgence): Promise<void> {
  if (!u.contact_nom.trim() && !u.contact_tel.trim()) { ok(await supabase.from('emergency_contacts').delete().eq('member_id', memberId)); return }
  ok(await supabase.from('emergency_contacts').upsert({ member_id: memberId, nom: u.contact_nom.trim(), tel: u.contact_tel.trim(), lien: u.lien.trim() || null, infos: u.infos.trim() || null }))
}
export type UrgenceLigne = Urgence & { member_id: string }
export async function listUrgences(): Promise<UrgenceLigne[]> {
  const { data } = await supabase.from('emergency_contacts').select('member_id, nom, tel, lien, infos')
  return ((data ?? []) as Row[]).map(versUrgence)
}

// Blessures
export const ZONES: [string, string][] = [['cheville', 'Cheville'], ['genou', 'Genou'], ['ischios', 'Ischio-jambiers'], ['quadriceps', 'Quadriceps'], ['adducteurs', 'Adducteurs'], ['mollet', 'Mollet'], ['dos', 'Dos'], ['epaule', 'Épaule'], ['tete', 'Tête (choc)'], ['autre', 'Autre']]
export const ETAPES: [string, string][] = [['repos', 'Repos'], ['soins', 'Soins / kiné'], ['reprise_individuelle', 'Reprise seule'], ['reprise_collective', 'Reprise avec le groupe'], ['apte', 'Apte à jouer']]
export const zoneLabel = (z: string) => ZONES.find((x) => x[0] === z)?.[1] ?? z
export type Blessure = { id: string; member_id: string; zone: string; description: string | null; debut: string; etape: string; retour_prevu: string | null }
export async function listBlessures(): Promise<Blessure[]> {
  const { data } = await supabase.from('blessures').select('id, member_id, zone, description, debut, etape, retour_prevu').order('debut', { ascending: false })
  return (data as Blessure[]) ?? []
}
export async function declarerBlessure(memberId: string, zone: string, description: string): Promise<void> {
  ok(await supabase.from('blessures').insert({ member_id: memberId, zone, description: description || null }))
}
export async function majBlessure(id: string, p: Partial<Pick<Blessure, 'etape' | 'retour_prevu'>>): Promise<void> {
  ok(await supabase.from('blessures').update({ ...p, updated_at: new Date().toISOString() }).eq('id', id))
}
export async function blesseesActives(teamId: string): Promise<Map<string, string>> {
  const { data } = await supabase.rpc('blessees_actives', { p_team: teamId })
  return new Map(((data ?? []) as { member_id: string; zone: string }[]).map((x) => [x.member_id, zoneLabel(x.zone)]))
}

// Signalement confidentiel
export const CATEGORIES: [string, string][] = [['propos', 'Propos déplacés'], ['comportement', 'Comportement gênant'], ['harcelement', 'Harcèlement'], ['violence', 'Violence'], ['discrimination', 'Discrimination'], ['autre', 'Autre']]
export async function getReferente(teamId: string): Promise<string | null> {
  const { data } = await supabase.from('teams').select('referente_id').eq('id', teamId).maybeSingle()
  const id = (data as { referente_id?: string | null } | null)?.referente_id
  if (!id) return null
  const { data: m } = await supabase.from('members_public').select('display_name').eq('id', id).maybeSingle()
  return (m as { display_name: string } | null)?.display_name ?? null
}
export async function signaler(teamId: string, categorie: string, message: string, anonyme: boolean): Promise<void> {
  ok(await supabase.rpc('signaler', { p_team: teamId, p_categorie: categorie, p_message: message, p_anonyme: anonyme }))
}
export type Signalement = { id: string; categorie: string; message: string; auteur: string | null; traite: boolean; created_at: string }
export async function signalementsRecus(teamId: string): Promise<Signalement[]> {
  const { data, error } = await supabase.rpc('mes_signalements_recus', { p_team: teamId })
  if (error) throw new Error(error.message)
  return (data as Signalement[]) ?? []
}
export async function marquerSignalement(id: string, traite: boolean): Promise<void> { ok(await supabase.rpc('marquer_signalement', { p_id: id, p_traite: traite })) }
export async function choisirReferente(teamId: string, memberId: string | null): Promise<void> { ok(await supabase.rpc('choisir_referente', { p_team: teamId, p_member: memberId })) }
export async function getReferenteId(teamId: string): Promise<string | null> {
  const { data } = await supabase.from('teams').select('referente_id').eq('id', teamId).maybeSingle()
  return (data as { referente_id?: string | null } | null)?.referente_id ?? null
}
