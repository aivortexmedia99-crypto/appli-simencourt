import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { RessentiPanel } from './RessentiPanel'
import * as api from './api'

vi.mock('./api', () => ({
  getMonRessenti: vi.fn(async () => null), saveRessenti: vi.fn(),
  listRessentis: vi.fn(async () => [{ member_id: 'a', forme: 4, fatigue: 2 }, { member_id: 'b', forme: 2, fatigue: 4 }]),
}))

test('la joueuse de la feuille donne sa forme et sa fatigue', async () => {
  render(withSession(<RessentiPanel eventId="e1" lineup={['m-joueuse']} names={new Map()} />, { member: memberOf('joueuse') }))
  await userEvent.click(await screen.findByRole('button', { name: 'Forme 4 sur 5' }))
  await userEvent.click(screen.getByRole('button', { name: 'Fatigue 2 sur 5' }))
  await userEvent.click(screen.getByRole('button', { name: 'Envoyer mon ressenti' }))
  expect(api.saveRessenti).toHaveBeenCalledWith('e1', 'm-joueuse', 4, 2)
  expect(await screen.findByText('Merci, c’est noté 👍')).toBeInTheDocument()
})

test('le coach voit la moyenne et le détail', async () => {
  render(withSession(<RessentiPanel eventId="e1" lineup={['a', 'b']} names={new Map([['a', 'Léa'], ['b', 'Zoé']])} />, { member: memberOf('coach') }))
  expect(await screen.findByText('Forme moyenne 3,0/5 · fatigue 3,0/5 · 2 réponses')).toBeInTheDocument()
  expect(screen.getByText('Léa')).toBeInTheDocument()
})

test('rien pour une joueuse qui n’était pas sur la feuille', () => {
  const { container } = render(withSession(<RessentiPanel eventId="e1" lineup={['x']} names={new Map()} />, { member: memberOf('joueuse') }))
  expect(container).toBeEmptyDOMElement()
})
