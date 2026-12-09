import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { PhotosPage } from './PhotosPage'
import * as api from './api'

vi.mock('./api', () => ({ listAlbums: vi.fn(), uploadPhotos: vi.fn(), deletePhoto: vi.fn(), listMatchesForAlbums: vi.fn() }))
beforeEach(() => {
  vi.mocked(api.listMatchesForAlbums).mockResolvedValue([{ id: 'e1', label: 'vs Barlin · 17/01' }])
  vi.mocked(api.listAlbums).mockResolvedValue([{ folder: 'e1', title: 'vs Barlin · 17/01', photos: [{ path: 'team-1/e1/a.jpg', url: 'https://x/a.jpg' }] }])
})

test('album par match, et un parent ne peut pas ajouter de photo', async () => {
  render(withSession(<PhotosPage />, { member: memberOf('parent') }))
  expect(await screen.findByText('vs Barlin · 17/01')).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Photo vs Barlin · 17/01' })).toHaveAttribute('src', 'https://x/a.jpg')
  expect(screen.queryByLabelText('Ajouter des photos')).not.toBeInTheDocument()
})

test('une joueuse ajoute des photos dans l\'album du match choisi', async () => {
  vi.mocked(api.uploadPhotos).mockResolvedValue(1)
  render(withSession(<PhotosPage />, { member: memberOf('joueuse') }))
  await screen.findByRole('heading', { name: 'vs Barlin · 17/01' })
  await userEvent.selectOptions(screen.getByLabelText('Album'), 'e1')
  const file = new File(['x'], 'p.jpg', { type: 'image/jpeg' })
  await userEvent.upload(screen.getByLabelText('Ajouter des photos'), file)
  expect(api.uploadPhotos).toHaveBeenCalledWith('team-1', 'e1', [file])
})
