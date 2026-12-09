import { buildIcs, type IcsEvent } from './ics.ts'

const base: IcsEvent = { id: 'e1', kind: 'match', opponent: 'Barlin AS', is_home: false, competition: 'championnat',
  starts_at: '2027-01-17T09:00:00Z', ends_at: null, meet_at: '2027-01-17T08:00:00Z', location: 'Stade Raymond Derancy, rue de Versailles, 62620 Barlin' }

test('calendrier iCal valide avec un match', () => {
  const ics = buildIcs([base], 'https://app.test', new Date('2026-12-09T20:00:00Z'))
  expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
  expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true)
  expect(ics).toContain('UID:e1@simencourt')
  expect(ics).toContain('DTSTART:20270117T090000Z')
  expect(ics).toContain('DTEND:20270117T110000Z')   // match sans fin : 2 h
  expect(ics).toContain('SUMMARY:⚽ Barlin AS (extérieur)')
  expect(ics).toContain('LOCATION:Stade Raymond Derancy\\, rue de Versailles\\, 62620 Barlin')
  expect(ics).toContain('Rendez-vous 09:00')
  expect(ics).toContain('URL:https://app.test/evenement/e1')
  expect(ics.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true)
})

test('entraînement avec heure de fin', () => {
  const ics = buildIcs([{ ...base, id: 'e2', kind: 'entrainement', opponent: null, is_home: null, competition: null,
    starts_at: '2026-12-11T18:00:00Z', ends_at: '2026-12-11T19:30:00Z', meet_at: null }], 'https://app.test', new Date())
  expect(ics).toContain('SUMMARY:🏃 Entraînement')
  expect(ics).toContain('DTEND:20261211T193000Z')
})
