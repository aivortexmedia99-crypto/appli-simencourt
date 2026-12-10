import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { CompoPage } from './CompoPage'
import * as api from './api'

vi.mock('./api', () => ({ getCompo: vi.fn(), saveCompo: vi.fn(), listJoueuses: vi.fn(), getEventLite: vi.fn() }))
vi.mock('./shareImage', () => ({ shareCompoImage: vi.fn(async () => {}) }))
import * as share from './shareImage'

beforeEach(() => {
  vi.mocked(api.getEventLite).mockResolvedValue({ id: 'e1', team_id: 'team-1', opponent: 'Barlin', is_home: true, format: 'a8', starts_at: '2027-01-17T09:00:00Z' })
  vi.mocked(api.listJoueuses).mockResolvedValue([{ id: 'lea', display_name: 'Léa M.', presente: true }, { id: 'zoe', display_name: 'Zoé', presente: false }])
  vi.mocked(api.getCompo).mockResolvedValue(null)
  vi.mocked(api.saveCompo).mockResolvedValue(undefined)
})
const page = (role: 'coach' | 'joueuse') => withSession(<CompoPage />, { member: memberOf(role), path: '/compo/e1', route: '/compo/:id' })

test('le coach place une joueuse au poste de gardienne puis enregistre', async () => {
  render(page('coach'))
  await userEvent.click(await screen.findByRole('button', { name: 'Poste G' }))
  await userEvent.click(screen.getByRole('button', { name: 'Léa M. ✓' }))
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer la compo' }))
  expect(api.saveCompo).toHaveBeenCalledWith('e1', '1-3-3-1', { 'L0-0': 'lea' })
})

test('changer de formation garde les joueuses déjà placées sur les postes communs', async () => {
  vi.mocked(api.getCompo).mockResolvedValue({ formation: '1-3-3-1', placements: { 'L0-0': 'lea' } })
  render(page('coach'))
  await userEvent.selectOptions(await screen.findByLabelText('Formation'), '1-2-3-2')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer la compo' }))
  expect(api.saveCompo).toHaveBeenCalledWith('e1', '1-2-3-2', { 'L0-0': 'lea' })
})

test('une joueuse voit la compo sans pouvoir la modifier', async () => {
  vi.mocked(api.getCompo).mockResolvedValue({ formation: '1-3-3-1', placements: { 'L0-0': 'lea' } })
  render(page('joueuse'))
  expect(await screen.findByText('Léa M.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Enregistrer la compo' })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Affiche de la compo' }))
  expect(share.shareCompoImage).toHaveBeenCalledWith(expect.objectContaining({ formation: '1-3-3-1', placements: { 'L0-0': 'lea' }, opponent: 'Barlin', is_home: true, starts_at: '2027-01-17T09:00:00Z', remplacantes: [] }))
})
