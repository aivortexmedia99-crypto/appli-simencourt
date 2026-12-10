import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { PointagePanel } from './PointagePanel'
import * as api from './api'

vi.mock('./api', () => ({
  listPointage: vi.fn(async () => ({ joueuses: [{ id: 'lea', display_name: 'Léa M.' }, { id: 'ines', display_name: 'Inès D.' }], presences: new Map([['lea', true]]), prevues: new Set(['ines']) })),
  pointer: vi.fn(async () => {}),
}))

test('le coach pointe les présentes, pré-cochées d’après les réponses', async () => {
  render(withSession(<PointagePanel eventId="e1" />, { member: memberOf('coach') }))
  expect(await screen.findByRole('checkbox', { name: 'Léa M. présente' })).toBeChecked()
  expect(screen.getByRole('checkbox', { name: 'Inès D. présente' })).toBeChecked()
  expect(screen.getByText('2 / 2 présentes')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('checkbox', { name: 'Inès D. présente' }))
  expect(api.pointer).toHaveBeenCalledWith('e1', [{ member_id: 'lea', present: true }, { member_id: 'ines', present: false }])
})

test('rien pour une joueuse', () => {
  const { container } = render(withSession(<PointagePanel eventId="e1" />, { member: memberOf('joueuse') }))
  expect(container).toBeEmptyDOMElement()
})
