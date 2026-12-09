import { meteoAHeure, libelleMeteo, meteoUrl } from './meteo'

const data = { hourly: {
  time: ['2026-12-13T09:00', '2026-12-13T10:00', '2026-12-13T11:00'],
  temperature_2m: [3.2, 4.6, 5.1], precipitation_probability: [10, 60, 70], weather_code: [3, 61, 61], wind_speed_10m: [12.4, 18.9, 20],
} }

test('prévision à l’heure du match (heure de Paris)', () => {
  expect(meteoAHeure(data, '2026-12-13T09:00:00Z')).toEqual({ temp: 5, pluie: 60, vent: 19, code: 61 })
  expect(meteoAHeure(data, '2026-12-20T09:00:00Z')).toBeNull()
})

test('libellés des codes météo', () => {
  expect(libelleMeteo(0)).toEqual({ emoji: '☀️', label: 'Ensoleillé' })
  expect(libelleMeteo(61).label).toBe('Pluie')
  expect(libelleMeteo(95).label).toBe('Orage')
})

test('adresse de l’API avec la bonne journée', () => {
  const u = meteoUrl(50.26, 2.64, '2026-12-13T09:00:00Z')
  expect(u).toContain('https://api.open-meteo.com/v1/forecast?latitude=50.26&longitude=2.64')
  expect(u).toContain('start_date=2026-12-13&end_date=2026-12-13')
  expect(u).toContain('timezone=Europe%2FParis')
})
