import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { ConfidentialitePage } from './ConfidentialitePage'
import { AccordConfidentialite, VERSION_CONFIDENTIALITE } from './AccordConfidentialite'
import { MesDonnees } from './MesDonnees'
import * as api from './api'

vi.mock('./api', () => ({
  maVersion: vi.fn(async () => null), accepter: vi.fn(async () => {}),
  quitterEquipe: vi.fn(async () => {}), supprimerMonCompte: vi.fn(async () => {}), deconnecter: vi.fn(async () => {}),
}))
beforeEach(() => { localStorage.clear(); vi.clearAllMocks() })

test('la page de confidentialité dit ce qui est collecté, qui le voit et comment l’effacer', () => {
  render(withSession(<ConfidentialitePage />, { session: false }))
  for (const t of [/données de santé/i, /hébergées .*Paris/i, /Supprimer mon compte/, /CNIL/, /ne quittent jamais ton téléphone/]) expect(screen.getAllByText(t).length).toBeGreaterThan(0)
})

test('sans accord, l’appli demande d’accepter avant d’entrer', async () => {
  render(withSession(<AccordConfidentialite><p>Contenu de l’appli</p></AccordConfidentialite>, { member: memberOf('joueuse') }))
  expect(await screen.findByRole('link', { name: /politique de confidentialité/i })).toHaveAttribute('href', '/confidentialite')
  expect(screen.queryByText('Contenu de l’appli')).not.toBeInTheDocument()
  const bouton = screen.getByRole('button', { name: 'Continuer' })
  expect(bouton).toBeDisabled()
  await userEvent.click(screen.getByLabelText(/J’accepte/))
  await userEvent.click(bouton)
  expect(api.accepter).toHaveBeenCalledWith(VERSION_CONFIDENTIALITE)
  expect(await screen.findByText('Contenu de l’appli')).toBeInTheDocument()
})

test('avec l’accord déjà donné, on entre directement', async () => {
  vi.mocked(api.maVersion).mockResolvedValueOnce(VERSION_CONFIDENTIALITE)
  render(withSession(<AccordConfidentialite><p>Contenu de l’appli</p></AccordConfidentialite>, { member: memberOf('joueuse') }))
  expect(await screen.findByText('Contenu de l’appli')).toBeInTheDocument()
})

test('quitter l’équipe après confirmation', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  render(withSession(<MesDonnees />, { member: memberOf('joueuse') }))
  await userEvent.click(screen.getByRole('button', { name: 'Quitter l’équipe' }))
  expect(api.quitterEquipe).toHaveBeenCalledWith('team-1')
})

test('supprimer son compte : il faut taper SUPPRIMER', async () => {
  render(withSession(<MesDonnees />, { member: memberOf('joueuse') }))
  await userEvent.click(screen.getByRole('button', { name: 'Supprimer mon compte' }))
  const ok = screen.getByRole('button', { name: 'Supprimer définitivement' })
  expect(ok).toBeDisabled()
  await userEvent.type(screen.getByLabelText(/Tape SUPPRIMER/), 'SUPPRIMER')
  await userEvent.click(ok)
  expect(api.supprimerMonCompte).toHaveBeenCalled()
  expect(api.deconnecter).toHaveBeenCalled()
})

test('le dernier coach est prévenu qu’il doit passer la main', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  vi.mocked(api.quitterEquipe).mockRejectedValueOnce(new Error('dernier_coach'))
  render(withSession(<MesDonnees />, { member: memberOf('coach') }))
  await userEvent.click(screen.getByRole('button', { name: 'Quitter l’équipe' }))
  expect(await screen.findByText(/nomme d’abord un autre coach/)).toBeInTheDocument()
})
