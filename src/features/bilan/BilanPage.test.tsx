import { render, screen } from '@testing-library/react'
import { withSession, memberOf } from '../../test/session'
import { BilanPage } from './BilanPage'

vi.mock('../export/ExportSaison', () => ({ ExportSaison: () => null }))
vi.mock('../classement/api', () => ({
  getCompetition: vi.fn(async () => ({ id: 'c1', name: 'FEMININES SENIORS A 8', poule: 'C', fff_url: null, base_date: null })),
  getClassement: vi.fn(async () => [{ rang: 6, team_id: 't', name: 'SFFC', is_us: true, forfait_general: false, pts: 2, j: 4, g: 0, n: 2, p: 2, bp: 4, bc: 9, diff: -5 }]),
  listMatches: vi.fn(async () => [
    { id: '1', journee: 1, starts_at: '2026-09-13T08:00:00Z', home: 'SFFC', away: 'A', home_score: 2, away_score: 2, forfait: null },
    { id: '2', journee: 2, starts_at: '2026-09-27T08:00:00Z', home: 'B', away: 'SFFC', home_score: 2, away_score: 1, forfait: null }]),
}))
vi.mock('../stats/api', () => ({ loadTeamStatsData: vi.fn(async () => ({ players: [{ id: 'lea', display_name: 'Léa' }], sheets: [], lineup: [], actions: [], convocations: [{ member_id: 'lea', status: 'presente' }] })) }))
vi.mock('../vote/api', () => ({ resultats: vi.fn(async () => []) }))

test('bilan : classement, résultats, buts et bouton d’impression', async () => {
  render(withSession(<BilanPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('6e sur 1')).toBeInTheDocument()
  expect(screen.getByText('0 V · 1 N · 1 D')).toBeInTheDocument()
  expect(screen.getByText('3 buts marqués · 4 encaissés')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Imprimer ou enregistrer en PDF/ })).toBeInTheDocument()
})
