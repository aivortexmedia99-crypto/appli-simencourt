import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { RecrutementPage } from './RecrutementPage'
import * as api from './api'

vi.mock('./api', () => ({
  listCandidatures: vi.fn(async () => [
    { id: 'c1', prenom: 'Camille', nom: 'Petit', contact: '06 12 34 56 78', poste: 'Milieu', message: 'J’ai joué à Arras', traitee: false, created_at: '2026-12-09T10:00:00Z', marraine: 'Léa M.' },
    { id: 'c2', prenom: 'Zoé', nom: null, contact: 'zoe@mail.fr', poste: null, message: null, traitee: true, created_at: '2026-12-01T10:00:00Z' },
  ]),
  marquerTraitee: vi.fn(async () => {}), supprimerCandidature: vi.fn(async () => {}),
}))

test('le coach voit les candidatures et rappelle', async () => {
  render(withSession(<RecrutementPage />, { member: memberOf('coach') }))
  expect(await screen.findByText('Camille Petit')).toBeInTheDocument()
  expect(screen.getByText('🤝 Invitée par Léa M.')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Appeler Camille' })).toHaveAttribute('href', 'tel:0612345678')
  expect(screen.getByRole('link', { name: 'Écrire à Zoé' })).toHaveAttribute('href', 'mailto:zoe@mail.fr')
  await userEvent.click(screen.getByRole('checkbox', { name: 'Traitée — Camille' }))
  expect(api.marquerTraitee).toHaveBeenCalledWith('c1', true)
})
