import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { FeuillePage } from './FeuillePage'
import * as api from './api'

vi.mock('./RapportCoach', () => ({ RapportCoach: () => null }))
vi.mock('./api', () => ({
  getSheet: vi.fn(), listLineup: vi.fn(), listActions: vi.fn(), addAction: vi.fn(), deleteAction: vi.fn(),
  setStatus: vi.fn(), terminer: vi.fn(), subscribeMatch: vi.fn(() => () => {}), createSheet: vi.fn(),
  listPlayers: vi.fn(), listOurCompMatches: vi.fn(async () => []), getEventLite: vi.fn(),
}))

const players = [{ id: 'lea', display_name: 'Léa M.' }, { id: 'chloe', display_name: 'Chloé D.' }, { id: 'ines', display_name: 'Inès R.' }]
beforeEach(() => {
  vi.mocked(api.getEventLite).mockResolvedValue({ id: 'e1', team_id: 'team-1', opponent: 'Labourse RC', is_home: false, format: 'a8', starts_at: '2026-12-13T09:00:00Z' })
  vi.mocked(api.getSheet).mockResolvedValue({ event_id: 'e1', status: 'premiere', period_started_at: new Date().toISOString(), duree: 80, comp_match_id: null })
  vi.mocked(api.listPlayers).mockResolvedValue(players)
  vi.mocked(api.listLineup).mockResolvedValue([
    { event_id: 'e1', member_id: 'lea', titulaire: true }, { event_id: 'e1', member_id: 'chloe', titulaire: true },
    { event_id: 'e1', member_id: 'ines', titulaire: false }])
  vi.mocked(api.listActions).mockResolvedValue([])
  vi.mocked(api.addAction).mockResolvedValue(undefined)
})

const page = (role: 'arbitre' | 'joueuse') => withSession(<FeuillePage />, { member: memberOf(role), path: '/match/e1', route: '/match/:id' })

test('l\'arbitre enregistre un but avec buteuse et passeuse', async () => {
  render(page('arbitre'))
  await userEvent.click(await screen.findByRole('button', { name: '⚽ But Simencourt' }))
  await userEvent.click(screen.getByRole('button', { name: 'Léa M.' }))
  await userEvent.click(screen.getByRole('button', { name: 'Chloé D.' }))
  expect(api.addAction).toHaveBeenCalledWith(expect.objectContaining({
    event_id: 'e1', side: 'nous', kind: 'but', member_id: 'lea', assist_member_id: 'chloe', minute: 1 }))
})

test('seules les joueuses sur le terrain sont proposées pour un but', async () => {
  render(page('arbitre'))
  await userEvent.click(await screen.findByRole('button', { name: '⚽ But Simencourt' }))
  expect(screen.queryByRole('button', { name: 'Inès R.' })).not.toBeInTheDocument()
})

test('but adverse avec numéro, puis annulation de la dernière action', async () => {
  vi.mocked(api.listActions).mockResolvedValueOnce([]).mockResolvedValue([
    { id: 'x1', event_id: 'e1', side: 'adverse', kind: 'but', minute: 5, member_id: null, assist_member_id: null, member_out_id: null, opp_number: 9, opp_name: null, created_at: '' }])
  render(page('arbitre'))
  await userEvent.click(await screen.findByRole('button', { name: '⚽ But adverse' }))
  await userEvent.type(screen.getByLabelText('Numéro (facultatif)'), '9')
  await userEvent.click(screen.getByRole('button', { name: 'Valider' }))
  expect(api.addAction).toHaveBeenCalledWith(expect.objectContaining({ side: 'adverse', kind: 'but', opp_number: 9 }))
  await userEvent.click(await screen.findByRole('button', { name: 'Annuler la dernière action' }))
  expect(api.deleteAction).toHaveBeenCalledWith('x1')
})

test('une joueuse suit le score sans boutons de saisie', async () => {
  vi.mocked(api.listActions).mockResolvedValue([
    { id: 'x1', event_id: 'e1', side: 'nous', kind: 'but', minute: 12, member_id: 'lea', assist_member_id: null, member_out_id: null, opp_number: null, opp_name: null, created_at: '' }])
  render(page('joueuse'))
  expect(await screen.findByText('1 - 0')).toBeInTheDocument()
  expect(screen.getAllByRole('listitem').some((li) => /^12'⚽ Léa M\./.test(li.textContent ?? ''))).toBe(true)
  expect(screen.queryByRole('button', { name: '⚽ But Simencourt' })).not.toBeInTheDocument()
})

test('sans réseau, le but s’affiche quand même et part au retour du réseau', async () => {
  localStorage.clear()
  vi.mocked(api.addAction).mockRejectedValueOnce(new Error('TypeError: Failed to fetch'))
  render(page('arbitre'))
  await userEvent.click(await screen.findByRole('button', { name: '⚽ But Simencourt' }))
  await userEvent.click(screen.getByRole('button', { name: 'Léa M.' }))
  await userEvent.click(screen.getByRole('button', { name: 'Sans passe' }))
  expect(await screen.findByText(/Hors connexion : 1 action en attente/)).toBeInTheDocument()
  expect(screen.getByText('⚽ Léa M.')).toBeInTheDocument()
  expect(screen.getByText('1 - 0')).toBeInTheDocument()
  // Le serveur garde ce qu'il reçoit.
  vi.mocked(api.listActions).mockImplementation(async () => [...new Map(vi.mocked(api.addAction).mock.calls.map((c) => [(c[0] as any).id, c[0] as any])).values()])
  window.dispatchEvent(new Event('online'))
  expect(await screen.findByText('⚽ Léa M.')).toBeInTheDocument()
  await vi.waitFor(() => expect(screen.queryByText(/Hors connexion/)).not.toBeInTheDocument())
  expect(api.addAction).toHaveBeenCalledTimes(2)
})

test('la feuille s’ouvre sans réseau avec le dernier état connu', async () => {
  localStorage.clear()
  const { unmount } = render(page('arbitre'))
  expect(await screen.findByRole('button', { name: '⚽ But Simencourt' })).toBeInTheDocument()
  unmount()
  vi.mocked(api.getSheet).mockRejectedValue(new Error('TypeError: Failed to fetch'))
  vi.mocked(api.getEventLite).mockRejectedValue(new Error('TypeError: Failed to fetch'))
  vi.mocked(api.listPlayers).mockRejectedValue(new Error('TypeError: Failed to fetch'))
  render(page('arbitre'))
  expect(await screen.findByRole('button', { name: '⚽ But Simencourt' })).toBeInTheDocument()
  expect(screen.getByText('Labourse RC')).toBeInTheDocument()
})
