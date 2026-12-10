import { render, screen } from '@testing-library/react'
import { withSession, memberOf } from '../../test/session'
import { EnfantsCard } from './EnfantsCard'

vi.mock('./api', () => ({
  mesEnfants: vi.fn(async () => [{ joueuse_id: 'j1', nom: 'Léa Martin', prochain: { event_id: 'e1', titre: 'Match vs Barlin AS', starts_at: '2099-12-13T09:00:00Z', status: 'presente' } }]),
}))

test('le parent voit la convocation de sa fille', async () => {
  render(withSession(<EnfantsCard />, { member: memberOf('parent') }))
  expect(await screen.findByText('Léa Martin')).toBeInTheDocument()
  expect(screen.getByText('Match vs Barlin AS')).toBeInTheDocument()
  expect(screen.getByText('Présente')).toBeInTheDocument()
})

test('rien pour une joueuse', () => {
  const { container } = render(withSession(<EnfantsCard />, { member: memberOf('joueuse') }))
  expect(container).toBeEmptyDOMElement()
})
