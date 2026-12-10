import { render, screen } from '@testing-library/react'
import { withSession, memberOf } from '../../test/session'
import { PlusPage } from './PlusPage'
vi.mock('../visuels/CouleurEquipe', () => ({ CouleurEquipe: () => null }))
vi.mock('../visuels/PhotoEquipeCard', () => ({ PhotoEquipeCard: () => null }))
vi.mock('../equipes/EquipesPanel', () => ({ EquipesPanel: () => null }))
vi.mock('../sante/ReferentePanel', () => ({ ReferentePanel: () => null }))
const refId = vi.hoisted(() => ({ v: null as string | null }))
vi.mock('../sante/api', () => ({ getReferenteId: vi.fn(async () => refId.v) }))

test('liens vers toutes les rubriques', () => {
  render(withSession(<PlusPage />, { member: memberOf('joueuse') }))
  for (const l of ['Stats', 'Membres', 'Cotisation', 'Sondages', 'Photos', 'Réglages']) expect(screen.getByRole('link', { name: new RegExp(l, 'i') })).toBeInTheDocument()
})

test('la trésorerie n’apparaît que pour le bureau', () => {
  const { unmount } = render(withSession(<PlusPage />, { member: memberOf('coach') }))
  expect(screen.queryByRole('link', { name: /Trésorerie/ })).not.toBeInTheDocument()
  unmount()
  render(withSession(<PlusPage />, { member: memberOf('parent', { bureau: 'vice_president' }) }))
  expect(screen.getByRole('link', { name: /Trésorerie/ })).toBeInTheDocument()
})

test('rubrique santé, et la boîte des signalements pour la référente seulement', async () => {
  const { unmount } = render(withSession(<PlusPage />, { member: memberOf('joueuse') }))
  for (const l of ['Santé', 'Échauffement', 'Signaler']) expect(screen.getByRole('link', { name: new RegExp(l) })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /Signalements reçus/ })).not.toBeInTheDocument()
  unmount()
  refId.v = 'm-joueuse'
  render(withSession(<PlusPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByRole('link', { name: /Signalements reçus/ })).toBeInTheDocument()
})

test('joueuses : parrainage, guide, et le cycle seulement pour les joueuses', () => {
  const { unmount } = render(withSession(<PlusPage />, { member: memberOf('joueuse') }))
  for (const l of ['Parrainage', 'Guide des nouvelles', 'Mon cycle']) expect(screen.getByRole('link', { name: new RegExp(l) })).toBeInTheDocument()
  unmount()
  render(withSession(<PlusPage />, { member: memberOf('parent') }))
  expect(screen.queryByRole('link', { name: /Mon cycle/ })).not.toBeInTheDocument()
})

test('actus pour tous, lettre aux supporters pour le coach', () => {
  const { unmount } = render(withSession(<PlusPage />, { member: memberOf('joueuse') }))
  expect(screen.getByRole('link', { name: /Actus/ })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /Lettre aux supporters/ })).not.toBeInTheDocument()
  unmount()
  render(withSession(<PlusPage />, { member: memberOf('coach') }))
  expect(screen.getByRole('link', { name: /Lettre aux supporters/ })).toBeInTheDocument()
})

test('progrès : quiz, objectifs, fiches par poste', () => {
  render(withSession(<PlusPage />, { member: memberOf('joueuse') }))
  for (const l of ['Quiz des règles', 'Objectifs', 'Fiches par poste']) expect(screen.getByRole('link', { name: new RegExp('^' + l) })).toBeInTheDocument()
})
