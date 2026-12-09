import { render, screen } from '@testing-library/react'
import { MeteoBadge } from './MeteoBadge'

const soon = new Date(Date.now() + 2 * 86400000)
soon.setUTCMinutes(0, 0, 0)
const iso = soon.toISOString()
const paris = (f: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', ...f }).format(soon)

test('météo prévue à l’heure du match', async () => {
  const time = `${paris({})}T${new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', hourCycle: 'h23' }).format(soon)}:00`
  globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({ hourly: { time: [time], temperature_2m: [6.4], precipitation_probability: [70], weather_code: [61], wind_speed_10m: [22] } }))) as any
  render(<MeteoBadge lieu={{ is_home: false, opponent: 'Barlin AS', kind: 'match' }} startsAt={iso} />)
  expect(await screen.findByText('🌧️ Pluie · 6 °C')).toBeInTheDocument()
  expect(screen.getByText('Pluie 70 % · vent 22 km/h')).toBeInTheDocument()
  expect(vi.mocked(fetch).mock.calls[0][0]).toContain('latitude=50.4566')
})

test('pas de météo pour un match lointain', () => {
  globalThis.fetch = vi.fn() as any
  const { container } = render(<MeteoBadge lieu={{ is_home: true, opponent: 'X', kind: 'match' }} startsAt={new Date(Date.now() + 30 * 86400000).toISOString()} />)
  expect(container).toBeEmptyDOMElement()
  expect(fetch).not.toHaveBeenCalled()
})
