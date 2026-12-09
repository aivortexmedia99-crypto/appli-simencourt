import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession } from '../../test/session'
import { RejoindrePage } from './RejoindrePage'
import * as api from './api'

vi.mock('./api', () => ({ acceptInvite: vi.fn() }))
vi.mock('../auth/login', () => ({ sendMagicLink: vi.fn(), signInWithGoogle: vi.fn() }))

const page = (session: boolean) =>
  withSession(<RejoindrePage />, { session, path: '/rejoindre/abc', route: '/rejoindre/:token' })

test('sans session : propose de se connecter pour rejoindre', () => {
  render(page(false))
  expect(screen.getByText('Rejoindre Simencourt Féminin FC')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Recevoir un lien par e-mail' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Continuer avec Google' })).toBeInTheDocument()
})

test('invitation invalide : message clair', async () => {
  vi.mocked(api.acceptInvite).mockRejectedValueOnce(new Error('invite_invalide'))
  render(page(true))
  await userEvent.type(screen.getByLabelText('Ton prénom et ton nom'), 'Léa Martin')
  await userEvent.click(screen.getByRole('button', { name: "Rejoindre l'équipe" }))
  expect(await screen.findByText("Ce lien d'invitation n'est plus valide. Demande un nouveau lien au coach.")).toBeInTheDocument()
})

test('invitation valide : envoie le token et le nom puis va à l\'accueil', async () => {
  vi.mocked(api.acceptInvite).mockResolvedValueOnce(undefined)
  render(page(true))
  await userEvent.type(screen.getByLabelText('Ton prénom et ton nom'), 'Léa Martin')
  await userEvent.click(screen.getByRole('button', { name: "Rejoindre l'équipe" }))
  expect(await screen.findByText('ACCUEIL')).toBeInTheDocument()
  expect(api.acceptInvite).toHaveBeenCalledWith('abc', 'Léa Martin')
})
