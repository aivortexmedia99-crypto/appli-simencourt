import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { CyclePage, phaseDuJour } from './CyclePage'
import { ParrainagePage } from './ParrainagePage'
import { BienvenuePage } from './BienvenuePage'

vi.mock('./api', () => ({
  getLienPage: vi.fn(async () => 'simencourt-feminin'),
  monParrainage: vi.fn(async () => ({ accueillies: 2, en_attente: 1 })),
  marraines: vi.fn(async () => [{ member_id: 'm-joueuse', n: 2 }, { member_id: 'j9', n: 1 }]),
}))
vi.mock('../members/api', () => ({ listMembers: vi.fn(async () => [{ id: 'm-joueuse', role: 'joueuse', display_name: 'Léa M.' }, { id: 'j9', role: 'joueuse', display_name: 'Inès D.' }]) }))

beforeEach(() => localStorage.clear())

test('phases du cycle', () => {
  expect(phaseDuJour(1, 28, 5).cle).toBe('regles')
  expect(phaseDuJour(8, 28, 5).cle).toBe('folliculaire')
  expect(phaseDuJour(14, 28, 5).cle).toBe('ovulation')
  expect(phaseDuJour(22, 28, 5).cle).toBe('luteale')
})

test('le cycle reste sur le téléphone', async () => {
  render(withSession(<CyclePage />, { member: memberOf('joueuse') }))
  expect(screen.getByText(/ne quittent jamais ton téléphone/)).toBeInTheDocument()
  const d = new Date(); d.setDate(d.getDate() - 2)
  await userEvent.type(screen.getByLabelText('Premier jour de mes dernières règles'), d.toISOString().slice(0, 10))
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(await screen.findByText(/Jour 3/)).toBeInTheDocument()
  expect(localStorage.getItem('cycle-m-joueuse')).toContain('"duree":28')
  await userEvent.click(screen.getByRole('button', { name: 'Effacer mes données' }))
  expect(localStorage.getItem('cycle-m-joueuse')).toBeNull()
})

test('parrainage : lien personnel et compteur', async () => {
  render(withSession(<ParrainagePage />, { member: memberOf('joueuse') }))
  expect(await screen.findByDisplayValue(/\/club\/simencourt-feminin\?marraine=m-joueuse/)).toBeInTheDocument()
  expect(screen.getByText('2 recrues')).toBeInTheDocument()
  expect(screen.getByText(/1 demande en attente/)).toBeInTheDocument()
  expect(screen.getByText('Inès D.')).toBeInTheDocument()
})

test('guide d’accueil : les étapes se cochent', async () => {
  render(withSession(<BienvenuePage />, { member: memberOf('joueuse') }))
  expect(screen.getByText('0/7')).toBeInTheDocument()
  await userEvent.click(screen.getByLabelText('Fait : Installer l’appli sur mon téléphone'))
  expect(screen.getByText('1/7')).toBeInTheDocument()
})
