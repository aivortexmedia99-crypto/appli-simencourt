/** Prévisions météo (Open-Meteo, sans clé) à l'heure d'un match. */
export type Meteo = { temp: number; pluie: number; vent: number; code: number }
type Reponse = { hourly?: { time: string[]; temperature_2m: number[]; precipitation_probability: number[]; weather_code: number[]; wind_speed_10m: number[] } }

const parisJour = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date(iso))
const parisHeure = (iso: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', hourCycle: 'h23' }).format(new Date(iso))

export function meteoUrl(lat: number, lon: number, iso: string): string {
  const j = parisJour(iso)
  const q = new URLSearchParams({ latitude: String(lat), longitude: String(lon), hourly: 'temperature_2m,precipitation_probability,weather_code,wind_speed_10m', timezone: 'Europe/Paris', start_date: j, end_date: j })
  return 'https://api.open-meteo.com/v1/forecast?' + q.toString()
}

export function meteoAHeure(data: Reponse, iso: string): Meteo | null {
  const h = data.hourly
  if (!h) return null
  const i = h.time.indexOf(`${parisJour(iso)}T${parisHeure(iso)}:00`)
  if (i < 0) return null
  return { temp: Math.round(h.temperature_2m[i]), pluie: Math.round(h.precipitation_probability[i] ?? 0), vent: Math.round(h.wind_speed_10m[i]), code: h.weather_code[i] }
}

export function libelleMeteo(code: number): { emoji: string; label: string } {
  if (code === 0) return { emoji: '☀️', label: 'Ensoleillé' }
  if (code <= 2) return { emoji: '🌤️', label: 'Éclaircies' }
  if (code === 3) return { emoji: '☁️', label: 'Couvert' }
  if (code <= 48) return { emoji: '🌫️', label: 'Brouillard' }
  if (code <= 57) return { emoji: '🌦️', label: 'Bruine' }
  if (code <= 67) return { emoji: '🌧️', label: 'Pluie' }
  if (code <= 77) return { emoji: '🌨️', label: 'Neige' }
  if (code <= 82) return { emoji: '🌧️', label: 'Averses' }
  if (code <= 86) return { emoji: '🌨️', label: 'Averses de neige' }
  return { emoji: '⛈️', label: 'Orage' }
}
