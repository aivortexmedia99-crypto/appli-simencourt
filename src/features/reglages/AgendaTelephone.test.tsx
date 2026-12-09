import { render, screen } from '@testing-library/react'
import { AgendaTelephone } from './AgendaTelephone'

vi.mock('./api', () => ({ monJetonAgenda: vi.fn(async () => '11111111-2222-3333-4444-555555555555') }))

test('liens d’abonnement à l’agenda avec le jeton personnel', async () => {
  render(<AgendaTelephone />)
  const iphone = await screen.findByRole('link', { name: /iPhone/ })
  expect(iphone.getAttribute('href')).toMatch(/^webcal:\/\/.+\/functions\/v1\/agenda\?t=11111111-2222-3333-4444-555555555555$/)
  const google = screen.getByRole('link', { name: /Google Agenda/ })
  expect(google.getAttribute('href')).toContain('calendar.google.com/calendar/r?cid=' + encodeURIComponent('webcal://'))
})
