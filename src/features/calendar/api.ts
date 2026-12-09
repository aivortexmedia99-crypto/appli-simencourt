import { supabase } from '../../lib/supabase'

export type Event = {
  id: string
  team_id: string
  kind: 'match' | 'entrainement'
  competition: 'championnat' | 'coupe' | 'amical' | null
  opponent: string | null
  is_home: boolean | null
  meet_at: string | null
  starts_at: string
  ends_at?: string | null
  location: string | null
  maps_url: string | null
  format: 'a11' | 'a8'
  fff_match_id: number | null
}
export type EventInput = Omit<Event, 'id' | 'fff_match_id'> & { id?: string }

const COLS = 'id, team_id, kind, competition, opponent, is_home, meet_at, starts_at, ends_at, location, maps_url, format, fff_match_id'

/** Événements à venir (y compris celui en cours depuis moins de 3 h), du plus proche au plus lointain. */
export async function listUpcoming(teamId: string): Promise<Event[]> {
  const since = new Date(Date.now() - 3 * 3600_000).toISOString()
  const { data, error } = await supabase.from('events').select(COLS)
    .eq('team_id', teamId).gte('starts_at', since).order('starts_at')
  if (error) throw new Error(error.message)
  return data as Event[]
}

export async function getEvent(id: string): Promise<Event | null> {
  const { data } = await supabase.from('events').select(COLS).eq('id', id).maybeSingle()
  return (data as Event) ?? null
}

export async function saveEvent(e: EventInput): Promise<Event> {
  const q = e.id
    ? supabase.from('events').update(e).eq('id', e.id).select(COLS).single()
    : supabase.from('events').insert(e).select(COLS).single()
  const { data, error } = await q
  if (error) throw new Error(error.message)
  return data as Event
}

/** Crée plusieurs événements d'un coup (série d'entraînements). Renvoie le nombre créé. */
export async function saveEvents(list: EventInput[]): Promise<number> {
  const { error } = await supabase.from('events').insert(list)
  if (error) throw new Error(error.message)
  return list.length
}
