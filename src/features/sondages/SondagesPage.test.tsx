import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { SondagesPage } from './SondagesPage'
import * as api from './api'

vi.mock('./api', () => ({ listPolls: vi.fn(), createPoll: vi.fn(), votePoll: vi.fn(), deletePoll: vi.fn(), createDatePoll: vi.fn(async () => {}), fixerMatch: vi.fn(async () => 'ev9') }))
beforeEach(() => {
  vi.mocked(api.listPolls).mockResolvedValue([{ id: 'p1', question: 'Repas d\'équipe ?', multiple: false, closes_at: null,
    results: [{ idx: 0, label: 'Samedi', n: 3 }, { idx: 1, label: 'Dimanche', n: 1 }], mine: [] }])
})

test('voter et voir les résultats', async () => {
  render(withSession(<SondagesPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('Repas d\'équipe ?')).toBeInTheDocument()
  expect(screen.getByText('3 (75 %)')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /Dimanche/ }))
  expect(api.votePoll).toHaveBeenCalledWith('p1', [1])
  expect(screen.queryByRole('button', { name: 'Nouveau sondage' })).not.toBeInTheDocument()
})

test('le coach crée un sondage', async () => {
  render(withSession(<SondagesPage />, { member: memberOf('coach') }))
  await userEvent.click(await screen.findByRole('button', { name: 'Nouveau sondage' }))
  await userEvent.type(screen.getByLabelText('Question'), 'Couleur du maillot extérieur ?')
  await userEvent.type(screen.getByLabelText('Choix 1'), 'Rose')
  await userEvent.type(screen.getByLabelText('Choix 2'), 'Blanc')
  await userEvent.click(screen.getByRole('button', { name: 'Publier' }))
  expect(api.createPoll).toHaveBeenCalledWith('team-1', 'Couleur du maillot extérieur ?', ['Rose', 'Blanc'], false)
})

test('le coach propose des dates pour un match à fixer', async () => {
  render(withSession(<SondagesPage />, { member: memberOf('coach') }))
  await userEvent.click(await screen.findByRole('button', { name: 'Match à fixer' }))
  await userEvent.type(screen.getByLabelText('Adversaire'), 'Duisans US')
  await userEvent.type(screen.getByLabelText('Date 1'), '2027-01-09T15:00')
  await userEvent.type(screen.getByLabelText('Date 2'), '2027-01-10T10:00')
  await userEvent.click(screen.getByRole('button', { name: 'Envoyer le sondage' }))
  expect(api.createDatePoll).toHaveBeenCalledWith('team-1', { opponent: 'Duisans US', is_home: true, competition: 'amical',
    dates: [new Date('2027-01-09T15:00').toISOString(), new Date('2027-01-10T10:00').toISOString()] })
})

test('le coach fixe la date la plus choisie : le match est créé', async () => {
  vi.mocked(api.listPolls).mockResolvedValue([{ id: 'p2', question: 'Match à fixer : Duisans US', multiple: true, closes_at: null, dates: ['2027-01-09T14:00:00Z', '2027-01-10T09:00:00Z'], fixe_event: null,
    results: [{ idx: 0, label: 'sam. 9 janv. 15:00', n: 2 }, { idx: 1, label: 'dim. 10 janv. 10:00', n: 5 }], mine: [] }] as any)
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  render(withSession(<SondagesPage />, { member: memberOf('coach') }))
  await userEvent.click(await screen.findByRole('button', { name: 'Fixer le dim. 10 janv. 10:00' }))
  expect(api.fixerMatch).toHaveBeenCalledWith('p2', 1)
})
