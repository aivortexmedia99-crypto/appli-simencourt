import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { ReferentePanel } from './ReferentePanel'
import * as api from './api'

vi.mock('./api', async (orig) => ({ ...(await orig<typeof import('./api')>()), getReferenteId: vi.fn(async () => null), choisirReferente: vi.fn(async () => {}) }))
vi.mock('../members/api', () => ({ listMembers: vi.fn(async () => [{ id: 'j2', role: 'joueuse', display_name: 'Inès D.' }]) }))

test('le coach désigne la référente', async () => {
  render(withSession(<ReferentePanel />, { member: memberOf('coach') }))
  await userEvent.selectOptions(await screen.findByLabelText('Référente des signalements'), 'j2')
  expect(api.choisirReferente).toHaveBeenCalledWith('team-1', 'j2')
})

test('invisible pour une joueuse', () => {
  const { container } = render(withSession(<ReferentePanel />, { member: memberOf('joueuse') }))
  expect(container).toBeEmptyDOMElement()
})
