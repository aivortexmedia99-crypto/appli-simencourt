import { render, screen } from '@testing-library/react'
import { Reseaux } from './Reseaux'

test('liens Instagram et TikTok du club, sans paramètres de suivi', () => {
  render(<Reseaux />)
  expect(screen.getByRole('link', { name: /Instagram/ })).toHaveAttribute('href', 'https://www.instagram.com/simencourt_feminin/')
  expect(screen.getByRole('link', { name: /TikTok/ })).toHaveAttribute('href', 'https://www.tiktok.com/@simencourt.feminin')
})
