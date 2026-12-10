import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { AdversairePage } from './AdversairePage'
import * as api from './api'

vi.mock('./api', () => ({ setLogo: vi.fn(), getNotes: vi.fn(async () => 'Pressing haut'), saveNotes: vi.fn(async () => {}), listConfrontations: vi.fn(async () => ({ us: 'SFFC', matches: [] })) }))

test('le coach complète la fiche de l’adversaire', async () => {
  render(withSession(<AdversairePage />, { member: memberOf('coach'), path: '/adversaire/Barlin%20AS', route: '/adversaire/:nom' }))
  expect(await screen.findByRole('heading', { name: 'Barlin AS' })).toBeInTheDocument()
  const t = screen.getByLabelText('Notes sur l’adversaire')
  expect(t).toHaveValue('Pressing haut')
  await userEvent.type(t, ', n°9 rapide')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(api.saveNotes).toHaveBeenCalledWith('team-1', 'BARLIN AS', 'Pressing haut, n°9 rapide')
})
