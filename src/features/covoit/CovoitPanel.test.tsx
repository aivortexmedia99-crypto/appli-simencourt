import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { CovoitPanel } from './CovoitPanel'
import * as api from './api'

vi.mock('./api', () => ({ listRides: vi.fn(), proposeRide: vi.fn(), joinRide: vi.fn(), deleteRide: vi.fn(), listNames: vi.fn() }))
beforeEach(() => {
  vi.mocked(api.listNames).mockResolvedValue(new Map([['m-parent', 'Papa de Léa'], ['zoe', 'Zoé']]))
  vi.mocked(api.listRides).mockResolvedValue([{ id: 'r1', driver_member_id: 'm-parent', seats: 2, depart: 'Église 9h', passengers: ['zoe'] }])
})

test('places restantes et réservation', async () => {
  render(withSession(<CovoitPanel eventId="e1" />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('Papa de Léa · 1 place libre')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Je monte' }))
  expect(api.joinRide).toHaveBeenCalledWith('r1')
})

test('proposer sa voiture', async () => {
  render(withSession(<CovoitPanel eventId="e1" />, { member: memberOf('joueuse') }))
  await userEvent.click(await screen.findByRole('button', { name: 'Je propose ma voiture' }))
  await userEvent.selectOptions(screen.getByLabelText('Places libres'), '3')
  await userEvent.type(screen.getByLabelText('Départ (lieu, heure)'), 'Mairie 8h45')
  await userEvent.click(screen.getByRole('button', { name: 'Proposer' }))
  expect(api.proposeRide).toHaveBeenCalledWith('e1', 3, 'Mairie 8h45')
})
