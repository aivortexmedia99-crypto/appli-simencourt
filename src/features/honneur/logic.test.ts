import { podium, badgesFor, anniversairesProches } from './logic'

const row = (nom: string, o: Partial<{ buts: number; passes: number; matchs: number; minutes: number; mvp: number; presence: number | null }>) =>
  ({ id: nom, nom, buts: 0, passes: 0, matchs: 0, minutes: 0, jaunes: 0, rouges: 0, mvp: 0, presence: null, ...o })

test('podium : 3 meilleures, sans les zéros, ex aequo par ordre alphabétique', () => {
  const rows = [row('Zoé', { buts: 3 }), row('Léa', { buts: 5 }), row('Inès', { buts: 3 }), row('Emma', { buts: 1 }), row('Sarah', {})]
  expect(podium(rows, 'buts').map((r) => `${r.nom}:${r.valeur}`)).toEqual(['Léa:5', 'Inès:3', 'Zoé:3'])
  expect(podium([row('A', {})], 'passes')).toEqual([])
})

test('badges selon les stats', () => {
  expect(badgesFor(row('Léa', {})).map((b) => b.id)).toEqual([])
  const b = badgesFor(row('Léa', { buts: 5, passes: 1, matchs: 10, minutes: 600, mvp: 1, presence: 95 })).map((x) => x.id)
  expect(b).toEqual(['debut', 'premier_but', 'buteuse', 'passeuse', 'dix_matchs', 'minutes', 'mvp', 'assidue'])
})

test('anniversaires du jour et des 7 prochains jours, y compris en changeant d’année', () => {
  const list = [
    { member_id: 'a', nom: 'Léa', jour: 9, mois: 12 }, { member_id: 'b', nom: 'Zoé', jour: 2, mois: 1 },
    { member_id: 'c', nom: 'Inès', jour: 20, mois: 1 }, { member_id: 'd', nom: 'Emma', jour: 8, mois: 12 },
  ]
  const r = anniversairesProches(list, new Date('2026-12-28T10:00:00Z'))
  expect(r.map((x) => `${x.nom}:${x.dans}`)).toEqual(['Zoé:5'])
  expect(anniversairesProches(list, new Date('2026-12-09T10:00:00Z')).map((x) => `${x.nom}:${x.dans}`)).toEqual(['Léa:0'])
})
