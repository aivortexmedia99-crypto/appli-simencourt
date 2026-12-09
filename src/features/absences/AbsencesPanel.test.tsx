import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { AbsencesPanel } from './AbsencesPanel'
import * as api from './api'

vi.mock('./api', () => ({
  listMesAbsences: vi.fn(async () => [{ id: 'a1', member_id: 'm-joueuse', starts_on: '2026-12-01', ends_on: '2026-12-20', motif: 'blessure', note: null }]),
  addAbsence: vi.fn(), deleteAbsence: vi.fn(),
}))

test('une joueuse voit et déclare ses absences', async () => {
  render(withSession(<AbsencesPanel />, { member: memberOf('joueuse') }))
  expect(await screen.findByText(/Blessure · du 01\/12 au 20\/12/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Déclarer une absence' }))
  await userEvent.click(screen.getByRole('button', { name: 'Vacances' }))
  await userEvent.type(screen.getByLabelText('Du'), '2027-02-13')
  await userEvent.type(screen.getByLabelText('Au'), '2027-02-21')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer l’absence' }))
  expect(api.addAbsence).toHaveBeenCalledWith({ team_id: 'team-1', member_id: 'm-joueuse', starts_on: '2027-02-13', ends_on: '2027-02-21', motif: 'vacances', note: null })
})

test('pas de section pour un parent', () => {
  const { container } = render(withSession(<AbsencesPanel />, { member: memberOf('parent') }))
  expect(container).toBeEmptyDOMElement()
})
