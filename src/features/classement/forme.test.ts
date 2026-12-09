import { formeRecente } from './forme'

const m = (home: string, away: string, hs: number | null, as: number | null, forfait: 'home' | 'away' | null = null, d = '2026-11-01') =>
  ({ id: home + away + d, journee: 1, starts_at: d + 'T09:00:00Z', home, away, home_score: hs, away_score: as, forfait })

test('derniers résultats de notre équipe, du plus ancien au plus récent, 5 au maximum', () => {
  const ms = [
    m('SFFC', 'A', 2, 2, null, '2026-10-01'), m('B', 'SFFC', 3, 1, null, '2026-10-08'), m('SFFC', 'C', 1, 0, null, '2026-10-15'),
    m('D', 'E', 1, 0, null, '2026-10-16'), m('SFFC', 'F', null, null, null, '2026-12-20'),
  ]
  expect(formeRecente(ms, 'SFFC')).toEqual(['N', 'D', 'V'])
})

test('un forfait compte comme une défaite pour l’équipe forfait', () => {
  expect(formeRecente([m('SFFC', 'A', null, null, 'home')], 'SFFC')).toEqual(['D'])
  expect(formeRecente([m('SFFC', 'A', null, null, 'away')], 'SFFC')).toEqual(['V'])
})

test('garde les 5 derniers', () => {
  const ms = Array.from({ length: 7 }, (_, i) => m('SFFC', 'X', i, 0, null, `2026-10-1${i}`))
  expect(formeRecente(ms, 'SFFC')).toHaveLength(5)
})
