import { resumeButs, afficheMatchTextes } from './affiches'

test('buteuses regroupées, dans l’ordre des buts', () => {
  const names = new Map([['a', 'Léa'], ['b', 'Zoé']])
  const actions = [
    { side: 'nous', kind: 'but', member_id: 'a', minute: 10 }, { side: 'adverse', kind: 'but', member_id: null, minute: 20 },
    { side: 'nous', kind: 'but', member_id: 'b', minute: 30 }, { side: 'nous', kind: 'but', member_id: 'a', minute: 70 },
    { side: 'nous', kind: 'jaune', member_id: 'b', minute: 75 },
  ] as any
  expect(resumeButs(actions, names)).toEqual(['Léa ×2', 'Zoé'])
})

test('textes de l’affiche de match', () => {
  const t = afficheMatchTextes({ opponent: 'Haillicourt ES', is_home: false, starts_at: '2026-12-13T09:00:00Z', location: 'Stade municipal, rue Léon Blum, 62940 Haillicourt', competition: 'championnat' })
  expect(t.date).toBe('DIMANCHE 13 DÉCEMBRE')
  expect(t.heure).toBe('10H00')
  expect(t.lieu).toBe('Stade municipal · Haillicourt')
  expect(t.badge).toBe('CHAMPIONNAT · EXTÉRIEUR')
})
