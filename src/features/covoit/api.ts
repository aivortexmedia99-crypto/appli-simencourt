import { supabase } from '../../lib/supabase'
export { listNames } from '../messages/api'

export type Ride = { id: string; driver_member_id: string; seats: number; depart: string | null; passengers: string[] }
const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

export async function listRides(eventId: string): Promise<Ride[]> {
  const { data } = await supabase.from('rides').select('id, driver_member_id, seats, depart, ride_passengers(member_id)').eq('event_id', eventId).order('created_at')
  return ((data ?? []) as any[]).map((r) => ({ ...r, passengers: r.ride_passengers.map((p: { member_id: string }) => p.member_id) }))
}
export async function proposeRide(eventId: string, seats: number, depart: string): Promise<void> {
  ok(await supabase.from('rides').insert({ event_id: eventId, seats, depart: depart || null }))
}
export async function joinRide(id: string): Promise<void> { ok(await supabase.rpc('join_ride', { p_ride: id })) }
export async function deleteRide(id: string): Promise<void> { ok(await supabase.from('rides').delete().eq('id', id)) }
