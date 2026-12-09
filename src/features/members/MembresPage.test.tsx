import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { MembresPage } from './MembresPage'
import * as api from './api'

vi.mock('./api', () => ({ listMembers: vi.fn(), setRole: vi.fn(), removeMember: vi.fn() }))

beforeEach(() => {
  vi.mocked(api.listMembers).mockResolvedValue([
    { id: 'm-coach', role: 'coach', display_name: 'Le Coach' },
    { id: 'j1', role: 'joueuse', display_name: 'Léa M.' },
  ] as any)
})

test('le coach change le rôle d\'un membre', async () => {
  render(withSession(<MembresPage />, { member: memberOf('coach') }))
  await userEvent.selectOptions(await screen.findByLabelText('Rôle de Léa M.'), 'arbitre')
  expect(api.setRole).toHaveBeenCalledWith('j1', 'arbitre')
})

test('message si on retire le dernier coach', async () => {
  vi.mocked(api.setRole).mockRejectedValueOnce(new Error('dernier_coach'))
  render(withSession(<MembresPage />, { member: memberOf('coach') }))
  await userEvent.selectOptions(await screen.findByLabelText('Rôle de Le Coach'), 'joueuse')
  expect(await screen.findByText("Il faut au moins un coach ou dirigeant dans l'équipe.")).toBeInTheDocument()
  expect(screen.getByLabelText('Rôle de Le Coach')).toHaveValue('coach')
})

test('le coach retire un membre après confirmation', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  render(withSession(<MembresPage />, { member: memberOf('coach') }))
  await userEvent.click(await screen.findByRole('button', { name: 'Retirer Léa M.' }))
  expect(api.removeMember).toHaveBeenCalledWith('j1')
  expect(screen.queryByText('Léa M.')).not.toBeInTheDocument()
})

test('une joueuse voit la liste sans pouvoir modifier', async () => {
  render(withSession(<MembresPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('Léa M.')).toBeInTheDocument()
  expect(screen.getByText('Coach / Dirigeant')).toBeInTheDocument()
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
})
