import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AfficheMatchButton, AfficheResultatButton } from './AfficheButtons'
import * as aff from '../../lib/affiches'

vi.mock('../../lib/affiches', async (orig) => ({
  ...(await orig<typeof aff>()),
  dessinerAfficheMatch: vi.fn(async () => 'CANVAS'), dessinerAfficheResultat: vi.fn(async () => 'CANVAS2'), partagerCanvas: vi.fn(),
}))
vi.mock('../sponsors/api', () => ({ listSponsors: vi.fn(async () => [{ id: 's', nom: 'D', url: null, logo_path: 't/d.png', ordre: 0 }]), logoUrl: (p: string) => 'https://cdn/' + p }))
vi.mock('../fiche/api', () => ({ listFiches: vi.fn(async () => new Map()) }))
vi.mock('../vote/api', () => ({ resultats: vi.fn(async () => [{ member_id: 'a', display_name: 'Léa', votes: 5 }]) }))

const ev = { id: 'e1', opponent: 'Barlin AS', is_home: true, starts_at: '2027-01-17T09:00:00Z', location: 'Terrain', competition: 'championnat' }

test('affiche du match partagée en image', async () => {
  render(<AfficheMatchButton event={ev as any} />)
  await userEvent.click(screen.getByRole('button', { name: 'Affiche du match' }))
  expect(aff.dessinerAfficheMatch).toHaveBeenCalledWith(expect.objectContaining({ opponent: 'Barlin AS' }), ['https://cdn/t/d.png'])
  expect(aff.partagerCanvas).toHaveBeenCalledWith('CANVAS', 'affiche-match.png', expect.any(String))
})

test('affiche du résultat avec score, buteuses et joueuse du match', async () => {
  const actions = [{ side: 'nous', kind: 'but', member_id: 'a', minute: 10 }, { side: 'adverse', kind: 'but', member_id: null, minute: 20 }, { side: 'nous', kind: 'but', member_id: 'a', minute: 50 }]
  render(<AfficheResultatButton event={ev as any} actions={actions as any} names={new Map([['a', 'Léa']])} />)
  await userEvent.click(screen.getByRole('button', { name: 'Affiche du résultat' }))
  expect(aff.dessinerAfficheResultat).toHaveBeenCalledWith(expect.objectContaining({ nous: 2, eux: 1, buteuses: ['Léa ×2'], mvp: 'Léa', opponent: 'Barlin AS' }), ['https://cdn/t/d.png'])
  expect(aff.partagerCanvas).toHaveBeenCalledWith('CANVAS2', 'resultat.png', expect.any(String))
})
