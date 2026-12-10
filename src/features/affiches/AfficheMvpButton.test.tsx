import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AfficheMvpButton } from './AfficheButtons'
import * as dessin from '../../lib/affiches'
import * as vote from '../vote/api'

vi.mock('../../lib/affiches', async (orig) => ({ ...(await orig<typeof import('../../lib/affiches')>()), dessinerAfficheMvp: vi.fn(async () => ({}) as HTMLCanvasElement), partagerCanvas: vi.fn(async () => {}) }))
vi.mock('../vote/api', () => ({ resultats: vi.fn() }))
vi.mock('../fiche/api', () => ({ listFiches: vi.fn(async () => new Map([['lea', { member_id: 'lea', poste: 'Attaquante', numero: 9 }]])) }))
vi.mock('../sponsors/api', () => ({ listSponsors: vi.fn(async () => [{ id: 's', nom: 'D', url: null, logo_path: 't/d.png', ordre: 0 }]), logoUrl: (p: string) => 'https://cdn/' + p }))

const ev = { id: 'e1', team_id: 'team-1', opponent: 'Barlin AS', is_home: true, starts_at: '2026-12-13T09:00:00Z' }
const but = (id: string, member: string | null, assist: string | null = null) => ({ id, event_id: 'e1', side: 'nous' as const, kind: 'but' as const, minute: 10, member_id: member, assist_member_id: assist, member_out_id: null, opp_number: null, opp_name: null, created_at: '' })

test('affiche de la joueuse élue, avec ses stats du match et les sponsors', async () => {
  vi.mocked(vote.resultats).mockResolvedValue([{ member_id: 'lea', display_name: 'Léa Martin', votes: 7 }] as any)
  render(<AfficheMvpButton event={ev} actions={[but('a', 'lea'), but('b', 'lea'), but('c', 'ines', 'lea')]} />)
  await userEvent.click(await screen.findByRole('button', { name: /Affiche joueuse de la semaine/ }))
  expect(dessin.dessinerAfficheMvp).toHaveBeenCalledWith({ nom: 'Léa Martin', numero: 9, poste: 'Attaquante', buts: 2, passes: 1, votes: 7, opponent: 'Barlin AS' }, ['https://cdn/t/d.png'])
})

test('pas de bouton tant que personne n’a voté', async () => {
  vi.mocked(vote.resultats).mockResolvedValue([])
  render(<AfficheMvpButton event={ev} actions={[]} />)
  await new Promise((r) => setTimeout(r, 20))
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})
