import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { TresoreriePage } from './TresoreriePage'
import * as api from './api'

vi.mock('./api', () => ({
  listFinances: vi.fn(async () => [{ id: 'f1', jour: '2026-12-01', libelle: 'Buvette match', categorie: 'buvette', sens: 'recette', montant_cents: 12000 }]),
  totalCotisations: vi.fn(async () => 27000), addFinance: vi.fn(), deleteFinance: vi.fn(),
}))

test('la trésorière (même joueuse) voit le solde et ajoute une dépense', async () => {
  render(withSession(<TresoreriePage />, { member: memberOf('joueuse', { bureau: 'tresoriere' }) }))
  expect(await screen.findAllByText('390,00 €')).toHaveLength(2)   // solde et recettes (pas encore de dépense)
  await userEvent.click(screen.getByRole('button', { name: 'Dépense' }))
  await userEvent.type(screen.getByLabelText('Libellé'), 'Ballons')
  await userEvent.type(screen.getByLabelText('Montant (€)'), '45,50')
  await userEvent.selectOptions(screen.getByLabelText('Catégorie'), 'equipement')
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }))
  expect(api.addFinance).toHaveBeenCalledWith(expect.objectContaining({ team_id: 'team-1', libelle: 'Ballons', sens: 'depense', montant_cents: 4550, categorie: 'equipement' }))
})

test.each(['coach', 'joueuse'] as const)('réservé au bureau : refusé pour %s hors bureau', async (role) => {
  render(withSession(<TresoreriePage />, { member: memberOf(role) }))
  expect(await screen.findByText('Réservé au président, au vice-président et à la trésorière.')).toBeInTheDocument()
  expect(api.listFinances).not.toHaveBeenCalledWith('team-1', expect.anything())
})
