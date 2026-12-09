import { readFileSync } from 'node:fs'

const headers = readFileSync('public/_headers', 'utf8')

test('en-têtes de sécurité servis sur toutes les pages', () => {
  expect(headers).toMatch(/^\/\*$/m)
  expect(headers).toContain('Strict-Transport-Security: max-age=31536000')
  expect(headers).toContain('X-Content-Type-Options: nosniff')
  expect(headers).toContain("frame-ancestors 'none'")
  expect(headers).toContain("script-src 'self'")
  expect(headers).toContain('connect-src')
  expect(headers).toContain('wss://mdxzettsfwuhvizasyfd.supabase.co')
  expect(headers).not.toContain("'unsafe-eval'")
})

test('la météo (Open-Meteo) est autorisée, et rien d’autre de nouveau', () => {
  const csp = headers.split('\n').find((l) => l.includes('Content-Security-Policy'))!
  expect(csp).toContain('connect-src \'self\' https://mdxzettsfwuhvizasyfd.supabase.co wss://mdxzettsfwuhvizasyfd.supabase.co https://api.open-meteo.com;')
})
