import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { RecuPage } from './RecuPage'
import { ActusPage } from './ActusPage'
import { LettrePage } from './LettrePage'
import { DesabonnerPage } from './DesabonnerPage'
import * as api from './api'

vi.mock('./api', () => ({
  getRecu: vi.fn(async () => ({ numero: 'R2026-ABC123', club: 'Simencourt Féminin FC', joueuse: 'Léa Martin', montant_cents: 9000, methode: 'cheque', paid_on: '2026-10-01', saison: '2026-2027', president: 'Marie P.', tresoriere: null })),
  listActus: vi.fn(async () => [{ id: 'a1', titre: 'Tournoi de Noël', texte: 'Venez nombreux', publiee: true, created_at: '2026-12-01T10:00:00Z' }]),
  creerActu: vi.fn(async () => {}), supprimerActu: vi.fn(async () => {}),
  nbAbonnes: vi.fn(async () => 42),
  listLettres: vi.fn(async () => [{ id: 'l0', sujet: 'Novembre', envoyee_le: '2026-11-30T10:00:00Z', nb_envois: 40 }]),
  creerLettre: vi.fn(async () => 'l1'), envoyerLettre: vi.fn(async () => 42),
  seDesabonner: vi.fn(async () => {}),
}))

test('reçu de cotisation imprimable', async () => {
  render(withSession(<RecuPage />, { member: memberOf('joueuse'), path: '/recu/p1', route: '/recu/:id' }))
  expect(await screen.findByText('R2026-ABC123')).toBeInTheDocument()
  expect(screen.getByText(/Léa Martin/)).toBeInTheDocument()
  expect(screen.getAllByText(/90,00/).length).toBeGreaterThan(0)
  expect(screen.getByText(/Chèque/)).toBeInTheDocument()
  expect(screen.getByText(/Marie P\./)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Imprimer ou enregistrer en PDF/ })).toBeInTheDocument()
})

test('le coach publie une actu', async () => {
  render(withSession(<ActusPage />, { member: memberOf('coach') }))
  expect(await screen.findByText('Tournoi de Noël')).toBeInTheDocument()
  await userEvent.type(screen.getByLabelText('Titre'), 'Victoire 3-1')
  await userEvent.type(screen.getByLabelText('Texte'), 'Bravo les filles')
  await userEvent.click(screen.getByRole('button', { name: 'Publier' }))
  expect(api.creerActu).toHaveBeenCalledWith('team-1', 'Victoire 3-1', 'Bravo les filles')
})

test('une joueuse lit les actus sans formulaire', async () => {
  render(withSession(<ActusPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('Tournoi de Noël')).toBeInTheDocument()
  expect(screen.queryByLabelText('Titre')).not.toBeInTheDocument()
})

test('lettre aux supporters : écrire et envoyer après confirmation', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  render(withSession(<LettrePage />, { member: memberOf('coach') }))
  expect(await screen.findByText('42 abonnés')).toBeInTheDocument()
  await userEvent.type(screen.getByLabelText('Objet'), 'Les news de décembre')
  await userEvent.type(screen.getByLabelText('Message'), 'Bonjour à tous')
  await userEvent.click(screen.getByRole('button', { name: 'Envoyer la lettre' }))
  expect(api.creerLettre).toHaveBeenCalledWith('team-1', 'Les news de décembre', 'Bonjour à tous')
  expect(api.envoyerLettre).toHaveBeenCalledWith('l1')
  expect(await screen.findByText(/Envoyée à 42 abonnés/)).toBeInTheDocument()
})

test('lettre : message clair si le service d’e-mail n’est pas branché', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  vi.mocked(api.envoyerLettre).mockRejectedValueOnce(new Error('email_manquant'))
  render(withSession(<LettrePage />, { member: memberOf('coach') }))
  await userEvent.type(await screen.findByLabelText('Objet'), 'x')
  await userEvent.type(screen.getByLabelText('Message'), 'y')
  await userEvent.click(screen.getByRole('button', { name: 'Envoyer la lettre' }))
  expect(await screen.findByText(/service d’envoi d’e-mails n’est pas encore branché/)).toBeInTheDocument()
})

test('désinscription en un clic', async () => {
  render(withSession(<DesabonnerPage />, { session: false, path: '/desabonner/11111111-2222-3333-4444-555555555555', route: '/desabonner/:jeton' }))
  await userEvent.click(screen.getByRole('button', { name: 'Me désinscrire' }))
  expect(api.seDesabonner).toHaveBeenCalledWith('11111111-2222-3333-4444-555555555555')
  expect(await screen.findByText(/plus de lettre/)).toBeInTheDocument()
})

test('lettre : envoi bloqué tant que personne n’est inscrit', async () => {
  vi.mocked(api.nbAbonnes).mockResolvedValueOnce(0)
  render(withSession(<LettrePage />, { member: memberOf('coach') }))
  expect(await screen.findByText(/Personne n’est encore inscrit/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Envoyer la lettre' })).toBeDisabled()
})
