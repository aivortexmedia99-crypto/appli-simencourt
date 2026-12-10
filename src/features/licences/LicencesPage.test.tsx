import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { LicencesPage } from './LicencesPage'
import * as api from './api'

vi.mock('./api', () => ({
  listLicences: vi.fn(async () => [
    { member_id: 'j1', display_name: 'Léa M.', numero: '2547896321', validee: false, certificat_jusquau: null },
    { member_id: 'j2', display_name: 'Inès D.', numero: null, validee: true, certificat_jusquau: '2099-01-01' },
  ]),
  validerLicence: vi.fn(async () => {}),
}))

test('le coach suit les licences et en valide une', async () => {
  render(withSession(<LicencesPage />, { member: memberOf('coach') }))
  expect(await screen.findByText('Certificat à fournir')).toBeInTheDocument()
  expect(screen.getByText('1 / 2 licences validées')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('checkbox', { name: 'Licence validée — Léa M.' }))
  expect(api.validerLicence).toHaveBeenCalledWith('j1', true)
})

test('réservé au coach', async () => {
  render(withSession(<LicencesPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('Réservé aux coachs et dirigeants.')).toBeInTheDocument()
})
