import { render, screen } from '@testing-library/react'
import { withSession, memberOf } from '../../test/session'
import { PlusPage } from './PlusPage'
vi.mock('../visuels/CouleurEquipe', () => ({ CouleurEquipe: () => null }))
vi.mock('../visuels/PhotoEquipeCard', () => ({ PhotoEquipeCard: () => null }))
vi.mock('../equipes/EquipesPanel', () => ({ EquipesPanel: () => null }))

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
