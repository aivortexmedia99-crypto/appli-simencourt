import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession } from '../../test/session'
import { ReponseRapidePage } from './ReponseRapidePage'
import * as api from './api'

vi.mock('./api', () => ({ respondByToken: vi.fn() }))
const page = () => withSession(<ReponseRapidePage />, { session: false, path: '/r/tok1', route: '/r/:token' })

beforeEach(() => vi.mocked(api.respondByToken).mockReset())

test('réponse sans connexion', async () => {
  vi.mocked(api.respondByToken).mockResolvedValueOnce(undefined)
  render(page())
  await userEvent.click(screen.getByRole('button', { name: 'Présente' }))
  expect(api.respondByToken).toHaveBeenCalledWith('tok1', 'presente')
  expect(await screen.findByText('Réponse enregistrée : Présente')).toBeInTheDocument()
})

test('après le coup d\'envoi', async () => {
  vi.mocked(api.respondByToken).mockRejectedValueOnce(new Error('match_commence'))
  render(page())
  await userEvent.click(screen.getByRole('button', { name: 'Absente' }))
  expect(await screen.findByText('Le match a commencé, préviens le coach.')).toBeInTheDocument()
})

test('un lien ouvert (ou prévisualisé par une messagerie) ne répond jamais tout seul', async () => {
  render(withSession(<ReponseRapidePage />, { session: false, path: '/r/tok1?s=presente', route: '/r/:token' }))
  await new Promise((r) => setTimeout(r, 50))
  expect(api.respondByToken).not.toHaveBeenCalled()
})
