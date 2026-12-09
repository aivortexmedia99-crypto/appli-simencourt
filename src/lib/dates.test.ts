import { formatKickoff, toUtcIso } from './dates'

test('formatKickoff en heure de Paris, heure d\'été (29 mars 2026)', () =>
  expect(formatKickoff('2026-03-29T09:00:00Z')).toBe('dim. 29 mars · 11:00'))
test('formatKickoff en heure d\'hiver (25 oct. 2026)', () =>
  expect(formatKickoff('2026-10-25T10:00:00Z')).toBe('dim. 25 oct. · 11:00'))
test('toUtcIso le jour du passage à l\'heure d\'été', () =>
  expect(toUtcIso('2026-03-29', '11:00')).toBe('2026-03-29T09:00:00.000Z'))
test('toUtcIso le jour du passage à l\'heure d\'hiver', () =>
  expect(toUtcIso('2026-10-25', '11:00')).toBe('2026-10-25T10:00:00.000Z'))
test('toUtcIso en hiver', () =>
  expect(toUtcIso('2026-12-13', '14:30')).toBe('2026-12-13T13:30:00.000Z'))
import { toParisParts, formatTime } from './dates'
test('toParisParts inverse toUtcIso (formulaire d\'édition)', () =>
  expect(toParisParts('2026-03-29T09:00:00.000Z')).toEqual({ date: '2026-03-29', time: '11:00' }))
test('formatTime', () => expect(formatTime('2026-12-13T13:30:00Z')).toBe('14:30'))
