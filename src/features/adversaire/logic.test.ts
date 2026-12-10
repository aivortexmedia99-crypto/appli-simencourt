import { confrontations, memeEquipe } from './logic'

test('reconnaît l’adversaire malgré la casse et les accents', () => {
  expect(memeEquipe('Bonnières Houvin AS', 'BONNIERES HOUVIN AS')).toBe(true)
  expect(memeEquipe('Barlin AS', 'BARLIN AS 2')).toBe(false)
})

test('historique et bilan contre un adversaire', () => {
  const m = (home: string, away: string, hs: number | null, as: number | null, d = '2026-10-01') => ({ id: home + away + d, journee: 1, starts_at: d, home, away, home_score: hs, away_score: as, forfait: null })
  const r = confrontations([
    m('SFFC', 'BARLIN AS', 2, 0, '2026-09-13'), m('BARLIN AS', 'SFFC', 1, 1, '2026-11-08'), m('SFFC', 'HERSIN FC 3', 3, 0), m('SFFC', 'BARLIN AS', null, null, '2027-01-17'),
  ] as any, 'SFFC', 'Barlin AS')
  expect(r.joues.map((x) => `${x.nous}-${x.eux}`)).toEqual(['1-1', '2-0'])
  expect(r.bilan).toEqual({ v: 1, n: 1, d: 0 })
  expect(r.aVenir).toHaveLength(1)
})
