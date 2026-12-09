import type { Event } from '../features/calendar/api'

export function makeEvent(p: Partial<Event> = {}): Event {
  return {
    id: 'e1', team_id: 'team-1', kind: 'match', competition: 'championnat', opponent: 'Labourse RC',
    is_home: false, meet_at: '2026-12-13T08:45:00Z', starts_at: '2026-12-13T10:00:00Z',
    location: 'Stade de Labourse', maps_url: null, format: 'a11', fff_match_id: null, ...p,
  }
}
