import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { CarteBienvenue } from './CarteBienvenue'

const arrivee = vi.hoisted(() => ({ v: new Date().toISOString() }))
vi.mock('./api', () => ({ dateArrivee: vi.fn(async () => arrivee.v) }))
beforeEach(() => localStorage.clear())

test('une nouvelle voit son guide, et peut le masquer', async () => {
  render(withSession(<CarteBienvenue />, { member: memberOf('joueuse') }))
  expect(await screen.findByRole('link', { name: /Ton guide de démarrage/ })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Masquer le guide' }))
  expect(screen.queryByRole('link', { name: /Ton guide/ })).not.toBeInTheDocument()
  expect(localStorage.getItem('accueil-masque-m-joueuse')).toBe('1')
})

test('rien pour une ancienne', async () => {
  arrivee.v = '2025-01-01T00:00:00Z'
  const { container } = render(withSession(<CarteBienvenue />, { member: memberOf('joueuse') }))
  await new Promise((r) => setTimeout(r, 20))
  expect(container).toBeEmptyDOMElement()
})
