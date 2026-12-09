import { FORMATIONS, slotsFor } from './formations'

test('formations proposées selon le format', () => {
  expect(FORMATIONS.a8).toContain('1-3-3-1')
  expect(FORMATIONS.a11).toContain('1-4-4-2')
})

test('postes d\'une formation à 8 : 8 postes, gardienne en bas, positions dans le terrain', () => {
  const s = slotsFor('1-3-3-1')
  expect(s).toHaveLength(8)
  expect(s[0]).toMatchObject({ id: 'L0-0', label: 'G' })
  expect(s[0].y).toBeGreaterThan(s[7].y)
  for (const p of s) { expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(100); expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThan(100) }
})

test('à 11 : 11 postes', () => expect(slotsFor('1-4-3-3')).toHaveLength(11))
