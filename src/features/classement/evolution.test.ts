import { evolutionRang, bilanResultats } from './evolution'

const m = (d: string, home: string, away: string, hs: number, as: number) =>
  ({ id: d + home, journee: null, starts_at: d + 'T09:00:00Z', home, away, home_score: hs, away_score: as, forfait: null })
const ligne = (name: string, pts: number, is_us = false) =>
  ({ rang: 0, team_id: name, name, is_us, forfait_general: false, pts, j: 0, g: 0, n: 0, p: 0, bp: 0, bc: 0, diff: 0 })

test('rang de notre équipe après chaque journée, pénalités prises en compte', () => {
  const matches = [m('2026-09-13', 'NOUS', 'A', 2, 2), m('2026-09-13', 'B', 'C', 1, 0),
    m('2026-09-27', 'A', 'NOUS', 0, 1), m('2026-09-27', 'C', 'B', 3, 0)]
  // C a une pénalité de 3 points : 3 pts sur les résultats, 0 officiellement
  const cl = [ligne('NOUS', 4, true), ligne('A', 1), ligne('B', 3), ligne('C', 0)]
  expect(evolutionRang(matches, cl)).toEqual([
    { date: '2026-09-13', rang: 2, pts: 1 },  // B 3, NOUS 1, A 1, C -3
    { date: '2026-09-27', rang: 1, pts: 4 },  // NOUS 4, B 3, A 1, C 0
  ])
})

test('sans résultats : rien', () => {
  expect(evolutionRang([], [ligne('NOUS', 0, true)])).toEqual([])
})

test('bilan de nos matchs joués', () => {
  const matches = [m('2026-09-13', 'NOUS', 'A', 2, 2), m('2026-09-27', 'A', 'NOUS', 0, 1), m('2026-10-04', 'NOUS', 'B', 0, 4), m('2026-10-04', 'A', 'B', 1, 1)]
  expect(bilanResultats(matches, 'NOUS')).toEqual({ joues: 3, v: 1, n: 1, d: 1, bp: 3, bc: 6 })
})
