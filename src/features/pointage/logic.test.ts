import { assiduite } from './logic'

test('assiduité aux entraînements pointés, de la plus régulière à la moins', () => {
  const p = [
    { event_id: 'e1', member_id: 'lea', present: true }, { event_id: 'e2', member_id: 'lea', present: true },
    { event_id: 'e1', member_id: 'ines', present: true }, { event_id: 'e2', member_id: 'ines', present: false },
    { event_id: 'm1', member_id: 'ines', present: true },
  ]
  const entrainements = new Set(['e1', 'e2'])
  const noms = new Map([['lea', 'Léa'], ['ines', 'Inès'], ['zoe', 'Zoé']])
  expect(assiduite(p, entrainements, noms)).toEqual([
    { id: 'lea', nom: 'Léa', presences: 2, seances: 2, taux: 100 },
    { id: 'ines', nom: 'Inès', presences: 1, seances: 2, taux: 50 },
    { id: 'zoe', nom: 'Zoé', presences: 0, seances: 2, taux: 0 },
  ])
})
