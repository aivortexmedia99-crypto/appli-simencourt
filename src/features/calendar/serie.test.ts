import { datesSerie } from './serie'

test('tous les mercredis et vendredis entre deux dates, bornes incluses', () => {
  // 3 = mercredi, 5 = vendredi
  expect(datesSerie('2026-12-09', '2026-12-23', [3, 5])).toEqual(['2026-12-09', '2026-12-11', '2026-12-16', '2026-12-18', '2026-12-23'])
})

test('période vide ou aucun jour coché : rien', () => {
  expect(datesSerie('2026-12-10', '2026-12-09', [3])).toEqual([])
  expect(datesSerie('2026-12-09', '2026-12-31', [])).toEqual([])
})

test('passe correctement le changement d’heure et le changement d’année', () => {
  const d = datesSerie('2027-03-24', '2027-04-02', [3])
  expect(d).toEqual(['2027-03-24', '2027-03-31'])
})

test('limité à 120 séances', () => {
  expect(datesSerie('2026-01-01', '2030-01-01', [1, 2, 3, 4, 5]).length).toBe(120)
})
