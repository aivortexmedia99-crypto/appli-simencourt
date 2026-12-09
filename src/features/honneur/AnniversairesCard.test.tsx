import { render, screen } from '@testing-library/react'
import { withSession, memberOf } from '../../test/session'
import { AnniversairesCard } from './AnniversairesCard'

vi.mock('./api', () => ({ listAnniversaires: vi.fn(async () => {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date())
  return [{ member_id: 'a', nom: 'Léa Caron', jour: +p.slice(8, 10), mois: +p.slice(5, 7) }]
}) }))

test('anniversaire du jour sur l’accueil avec lien vers le groupe', async () => {
  render(withSession(<AnniversairesCard />, { member: memberOf('joueuse') }))
  expect(await screen.findByText(/Léa Caron/)).toBeInTheDocument()
  expect(screen.getByText(/aujourd’hui/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Lui souhaiter/ })).toHaveAttribute('href', '/messages/equipe')
})
