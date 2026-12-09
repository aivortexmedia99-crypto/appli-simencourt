import { render, screen } from '@testing-library/react'
import { withSession, memberOf } from '../../test/session'
import { MessagesPage } from './MessagesPage'
import * as api from './api'

vi.mock('./api', () => ({ unreadCounts: vi.fn() }))

test('salons visibles selon le rôle, avec non-lus', async () => {
  vi.mocked(api.unreadCounts).mockResolvedValue({ annonces: 2, equipe: 0, joueuses: 0, staff: 0 })
  const { unmount } = render(withSession(<MessagesPage />, { member: memberOf('parent') }))
  expect(await screen.findByText('Annonces')).toBeInTheDocument()
  expect(screen.getByText('2')).toBeInTheDocument()
  expect(screen.queryByText('Joueuses')).not.toBeInTheDocument()
  expect(screen.queryByText('Staff')).not.toBeInTheDocument()
  unmount()
  render(withSession(<MessagesPage />, { member: memberOf('arbitre') }))
  expect(await screen.findByText('Staff')).toBeInTheDocument()
})
