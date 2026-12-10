import { supabase } from '../../lib/supabase'
import type { Status } from '../convocations/format'

export type Enfant = { joueuse_id: string; nom: string; prochain: { event_id: string; titre: string; starts_at: string; status: Status } | null }

/** Pour un parent : ses filles rattachées et leur prochaine convocation. */
export async function mesEnfants(parentId: string): Promise<Enfant[]> {
  const { data: liens } = await supabase.from('parent_links').select('joueuse_id').eq('parent_id', parentId)
  const ids = ((liens ?? []) as { joueuse_id: string }[]).map((l) => l.joueuse_id)
  if (ids.length === 0) return []
  const [{ data: ms }, { data: cs }] = await Promise.all([
    supabase.from('members_public').select('id, display_name').in('id', ids),
    supabase.from('convocations').select('member_id, status, events!inner(id, kind, opponent, starts_at)').in('member_id', ids).gt('events.starts_at', new Date().toISOString()),
  ])
  type C = { member_id: string; status: Status; events: { id: string; kind: string; opponent: string | null; starts_at: string } }
  const conv = ((cs ?? []) as unknown as C[]).sort((a, b) => a.events.starts_at.localeCompare(b.events.starts_at))
  return ((ms ?? []) as { id: string; display_name: string }[]).map((m) => {
    const c = conv.find((x) => x.member_id === m.id)
    return {
      joueuse_id: m.id, nom: m.display_name,
      prochain: c ? { event_id: c.events.id, titre: c.events.kind === 'match' ? `Match vs ${c.events.opponent ?? '?'}` : 'Entraînement', starts_at: c.events.starts_at, status: c.status } : null,
    }
  })
}
