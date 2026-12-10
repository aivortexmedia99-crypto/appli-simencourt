import { supabase } from '../../lib/supabase'
import type { Defi, TypeDefi } from './defis'

const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }
const rpc = async <T,>(f: string, a: Record<string, unknown>): Promise<T> => { const { data, error } = await supabase.rpc(f, a); if (error) throw new Error(error.message); return data as T }

// Pronostics
export async function monProno(eventId: string, memberId: string): Promise<{ nous: number; eux: number } | null> {
  const { data } = await supabase.from('pronostics').select('nous, eux').eq('event_id', eventId).eq('member_id', memberId).maybeSingle()
  return (data as { nous: number; eux: number }) ?? null
}
export async function nbPronos(eventId: string): Promise<number> {
  const { count } = await supabase.from('pronostics').select('id', { count: 'exact', head: true }).eq('event_id', eventId)
  return count ?? 0
}
export const pronostiquer = (eventId: string, nous: number, eux: number) => rpc<void>('pronostiquer', { p_event: eventId, p_nous: nous, p_eux: eux })
export const classementPronos = async (teamId: string) => (await rpc<{ nom: string; points: number; exacts: number; pronos: number }[] | null>('classement_pronos_equipe', { p_team: teamId })) ?? []

// Défis
export async function listDefis(teamId: string): Promise<Defi[]> {
  const { data } = await supabase.from('defis').select('id, titre, type, objectif, valeur').eq('team_id', teamId).order('created_at')
  return (data as Defi[]) ?? []
}
export async function addDefi(teamId: string, d: { titre: string; type: TypeDefi; objectif: number }): Promise<void> { ok(await supabase.from('defis').insert({ team_id: teamId, ...d })) }
export async function deleteDefi(id: string): Promise<void> { ok(await supabase.from('defis').delete().eq('id', id)) }
export async function setValeur(id: string, valeur: number): Promise<void> { ok(await supabase.from('defis').update({ valeur }).eq('id', id)) }
/** Scores des matchs terminés depuis le début de la saison (1er août). */
export async function scoresSaison(teamId: string): Promise<{ nous: number; eux: number }[]> {
  const now = new Date(); const debut = new Date(now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1, 7, 1).toISOString()
  const { data } = await supabase.from('match_sheets').select('status, events!inner(team_id, starts_at), match_actions(side, kind)')
    .eq('status', 'termine').eq('events.team_id', teamId).gte('events.starts_at', debut)
  return ((data ?? []) as unknown as { match_actions: { side: string; kind: string }[] }[]).map((s) => ({
    nous: s.match_actions.filter((a) => a.kind === 'but' && a.side === 'nous').length,
    eux: s.match_actions.filter((a) => a.kind === 'but' && a.side === 'adverse').length,
  }))
}

// Vidéos
export type Video = { id: string; titre: string; url: string; author_member_id: string | null }
export async function listVideos(eventId: string): Promise<Video[]> {
  const { data } = await supabase.from('videos').select('id, titre, url, author_member_id').eq('event_id', eventId).order('created_at')
  return (data as Video[]) ?? []
}
export async function addVideo(eventId: string, titre: string, url: string): Promise<void> { ok(await supabase.from('videos').insert({ event_id: eventId, titre, url })) }
export async function deleteVideo(id: string): Promise<void> { ok(await supabase.from('videos').delete().eq('id', id)) }

// Livre d'or
export type MessageOr = { id: string; pseudo: string; message: string; valide: boolean; created_at: string }
export async function listLivreOr(teamId: string): Promise<MessageOr[]> {
  const { data } = await supabase.from('livre_or').select('id, pseudo, message, valide, created_at').eq('team_id', teamId).order('created_at', { ascending: false })
  return (data as MessageOr[]) ?? []
}
export async function validerMessage(id: string, valide: boolean): Promise<void> { ok(await supabase.from('livre_or').update({ valide }).eq('id', id)) }
export async function supprimerMessage(id: string): Promise<void> { ok(await supabase.from('livre_or').delete().eq('id', id)) }
