import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { SponsorsPage } from './SponsorsPage'
import * as api from './api'

vi.mock('./api', () => ({
  listSponsors: vi.fn(async () => [{ id: 's1', nom: 'Boulangerie Dupont', url: 'https://dupont.fr', logo_path: 't/dupont.png', ordre: 0 }]),
  addSponsor: vi.fn(async () => {}), deleteSponsor: vi.fn(async () => {}),
  logoUrl: (p: string) => 'https://cdn/' + p,
}))

test('le coach ajoute un sponsor avec son logo', async () => {
  render(withSession(<SponsorsPage />, { member: memberOf('coach') }))
  expect(await screen.findByText('Boulangerie Dupont')).toBeInTheDocument()
  await userEvent.type(screen.getByLabelText('Nom'), 'Garage Martin')
  await userEvent.type(screen.getByLabelText('Site web (facultatif)'), 'garage-martin.fr')
  const logo = new File(['x'], 'logo.png', { type: 'image/png' })
  await userEvent.upload(screen.getByLabelText('Logo'), logo)
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter le sponsor' }))
  expect(api.addSponsor).toHaveBeenCalledWith('team-1', { nom: 'Garage Martin', url: 'https://garage-martin.fr' }, logo)
})

test('réservé au coach', async () => {
  render(withSession(<SponsorsPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('Réservé aux coachs et dirigeants.')).toBeInTheDocument()
})
