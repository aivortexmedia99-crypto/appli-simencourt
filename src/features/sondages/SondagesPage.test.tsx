import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { SondagesPage } from './SondagesPage'
import * as api from './api'

vi.mock('./api', () => ({ listPolls: vi.fn(), createPoll: vi.fn(), votePoll: vi.fn(), deletePoll: vi.fn() }))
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
