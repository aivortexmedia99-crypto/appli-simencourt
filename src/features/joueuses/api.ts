import { supabase } from '../../lib/supabase'

/** Adresse de la page supporters (null si elle est fermée). */
export async function getLienPage(teamId: string): Promise<string | null> {
  const { data } = await supabase.from('teams').select('public_slug, public_page').eq('id', teamId).maybeSingle()
  const t = data as { public_slug: string | null; public_page: boolean } | null
  return t?.public_page ? t.public_slug : null
}
export async function monParrainage(teamId: string): Promise<{ accueillies: number; en_attente: number }> {
  const { data } = await supabase.rpc('mon_parrainage', { p_team: teamId })
  const r = ((data ?? []) as { accueillies: number; en_attente: number }[])[0]
  return { accueillies: Number(r?.accueillies ?? 0), en_attente: Number(r?.en_attente ?? 0) }
}
export async function marraines(teamId: string): Promise<{ member_id: string; n: number }[]> {
  const { data } = await supabase.rpc('marraines', { p_team: teamId })
  return ((data ?? []) as { member_id: string; n: number }[]).map((x) => ({ member_id: x.member_id, n: Number(x.n) }))
}
export async function dateArrivee(memberId: string): Promise<string | null> {
  const { data } = await supabase.from('members_public').select('created_at').eq('id', memberId).maybeSingle()
  return (data as { created_at: string } | null)?.created_at ?? null
}
