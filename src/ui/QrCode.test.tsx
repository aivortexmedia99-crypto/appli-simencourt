import { render, screen } from '@testing-library/react'
import { QrCode } from './QrCode'

test('affiche le QR code du lien sous forme d’image', async () => {
  render(<QrCode value="https://exemple.fr/rejoindre/abc" label="QR code d’invitation" />)
  const img = await screen.findByRole('img', { name: 'QR code d’invitation' })
  expect(img.getAttribute('src')).toMatch(/^data:image\/svg\+xml/)
})
