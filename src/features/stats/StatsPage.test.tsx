import { render, screen, within } from '@testing-library/react'
import { withSession, memberOf } from '../../test/session'
import { StatsPage } from './StatsPage'
import * as api from './api'

vi.mock('./api', () => ({ loadTeamStatsData: vi.fn() }))
vi.mock('../pointage/api', () => ({ listPresencesEquipe: vi.fn(async () => ({ presences: [], entrainements: new Set() })) }))
vi.mock('../vote/api', () => ({ resultats: vi.fn(async () => [{ member_id: 'lea', display_name: 'Léa', votes: 3 }]) }))

test('tableau des joueuses trié par buts, avec présence', async () => {
  vi.mocked(api.loadTeamStatsData).mockResolvedValue({
    players: [{ id: 'lea', display_name: 'Léa' }, { id: 'zoe', display_name: 'Zoé' }],
    sheets: [{ event_id: 'e1', status: 'termine', period_started_at: null, duree: 80, comp_match_id: null }],
    lineup: [{ event_id: 'e1', member_id: 'lea', titulaire: true }, { event_id: 'e1', member_id: 'zoe', titulaire: true }],
    actions: [{ id: 'a', event_id: 'e1', side: 'nous', kind: 'but', minute: 5, member_id: 'zoe', assist_member_id: 'lea', member_out_id: null, opp_number: null, opp_name: null, created_at: '' }],
    convocations: [{ member_id: 'lea', status: 'presente' }, { member_id: 'lea', status: 'absente' }, { member_id: 'zoe', status: 'presente' }],
  })
  render(withSession(<StatsPage />, { member: memberOf('joueuse') }))
  const rows = await screen.findAllByRole('row')
  const honneur = screen.getByRole('region', { name: 'Tableau d’honneur' })
  expect(within(honneur).getByText('Zoé')).toBeInTheDocument()       // meilleure buteuse
  expect(within(honneur).getAllByText('Léa').length).toBeGreaterThan(0) // passeuse et joueuse du match
  expect(screen.getAllByTitle('Premier but : A marqué en match')).toHaveLength(1)
  expect(screen.getAllByTitle('Joueuse du match : Élue au moins une fois')).toHaveLength(1)
  expect(within(rows[1]).getByText('Zoé')).toBeInTheDocument()   // 1 but, en tête
  expect(within(rows[2]).getByText('Léa')).toBeInTheDocument()
  expect(within(rows[2]).getByText('50 %')).toBeInTheDocument() // présente 1 fois sur 2
  expect(within(rows[1]).getByText('100 %')).toBeInTheDocument()
})
