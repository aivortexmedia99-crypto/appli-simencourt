import { render, screen } from '@testing-library/react'
import { withSession, memberOf } from '../../test/session'
import { PlusPage } from './PlusPage'

test('liens vers toutes les rubriques', () => {
  render(withSession(<PlusPage />, { member: memberOf('joueuse') }))
  for (const l of ['Stats', 'Membres', 'Cotisation', 'Sondages', 'Photos', 'Réglages']) expect(screen.getByRole('link', { name: new RegExp(l, 'i') })).toBeInTheDocument()
})
