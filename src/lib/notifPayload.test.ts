import { toNotification, safeUrl } from './notifPayload'

test('notification construite à partir du message envoyé', () => {
  const n = toNotification('{"title":"⚽ But de Simencourt !","body":"Simencourt 1 - 0 Barlin","url":"/match/e1"}')
  expect(n.title).toBe('⚽ But de Simencourt !')
  expect(n.options.body).toBe('Simencourt 1 - 0 Barlin')
  expect(n.options.data.url).toBe('/match/e1')
  expect(n.options.icon).toBe('/icons/icon-192.png')
})

test('message illisible : notification générique', () => {
  expect(toNotification('pas du json').title).toBe('Simencourt Féminin FC')
})

test('seuls les liens internes sont ouverts', () => {
  expect(safeUrl('/r/abc')).toBe('/r/abc')
  expect(safeUrl('https://evil.example')).toBe('/')
  expect(safeUrl('//evil.example')).toBe('/')
  expect(safeUrl(undefined)).toBe('/')
})
