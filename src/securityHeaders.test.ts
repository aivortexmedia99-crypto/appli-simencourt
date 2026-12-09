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
