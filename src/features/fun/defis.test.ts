import { progression } from './defis'

test('progression des défis d’après les matchs terminés', () => {
  const scores = [{ nous: 3, eux: 0 }, { nous: 1, eux: 1 }, { nous: 0, eux: 2 }, { nous: 2, eux: 1 }]
  expect(progression({ type: 'buts', objectif: 30, valeur: 0 }, scores)).toEqual({ valeur: 6, pct: 20 })
  expect(progression({ type: 'victoires', objectif: 4, valeur: 0 }, scores)).toEqual({ valeur: 2, pct: 50 })
  expect(progression({ type: 'clean_sheets', objectif: 5, valeur: 0 }, scores)).toEqual({ valeur: 1, pct: 20 })
  expect(progression({ type: 'manuel', objectif: 10, valeur: 12 }, scores)).toEqual({ valeur: 12, pct: 100 })
})
