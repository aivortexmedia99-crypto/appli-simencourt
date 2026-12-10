import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { CotisationsPage } from './CotisationsPage'
import * as api from './api'

vi.mock('./api', () => ({ getSettings: vi.fn(), myPayments: vi.fn(), bilan: vi.fn(), addPayment: vi.fn(), saveSettings: vi.fn(), relancer: vi.fn() }))
beforeEach(() => {
  vi.mocked(api.getSettings).mockResolvedValue({ saison: '2026-2027', montant_cents: 8000, helloasso_url: 'https://www.helloasso.com/associations/x' })
})

test('joueuse : payé, reste à payer et lien HelloAsso', async () => {
  vi.mocked(api.myPayments).mockResolvedValue([{ id: 'p', montant_cents: 3000, methode: 'especes', paid_on: '2026-10-01' }])
  render(withSession(<CotisationsPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('Reste à payer : 50,00 €')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Payer en ligne avec HelloAsso' })).toHaveAttribute('href', 'https://www.helloasso.com/associations/x')
  expect(screen.getByRole('link', { name: /Reçu/ })).toHaveAttribute('href', '/recu/p')
})

test('coach : tableau, enregistrement d\'un paiement et relance', async () => {
  vi.mocked(api.bilan).mockResolvedValue([{ member_id: 'lea', display_name: 'Léa', paye_cents: 3000, reste_cents: 5000 }])
  vi.mocked(api.addPayment).mockResolvedValue(undefined)
  render(withSession(<CotisationsPage />, { member: memberOf('coach') }))
  expect(await screen.findByText('Léa')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Relancer Léa' }))
  expect(api.relancer).toHaveBeenCalledWith('lea')
  await userEvent.click(screen.getByRole('button', { name: 'Paiement reçu de Léa' }))
  await userEvent.clear(screen.getByLabelText('Montant reçu (€)'))
  await userEvent.type(screen.getByLabelText('Montant reçu (€)'), '50')
  await userEvent.selectOptions(screen.getByLabelText('Moyen'), 'cheque')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer le paiement' }))
  expect(api.addPayment).toHaveBeenCalledWith('team-1', 'lea', 5000, 'cheque')
})
