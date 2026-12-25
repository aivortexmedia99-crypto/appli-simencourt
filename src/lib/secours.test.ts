import { beforeEach, expect, test, vi } from 'vitest'
import { creerSecours, type Garde } from './secours'
const R = 'https://x.supabase.co', jwt = (sub: string) => `a.${btoa(JSON.stringify({ sub }))}.c`
const H = (u = 'u1') => ({ Authorization: 'Bearer ' + jwt(u), apikey: 'k' })
const memoire = (): Garde => { const m = new Map<string, unknown>(); return { get: async (k) => m.get(k), set: async (k, v) => { m.set(k, structuredClone(v)) }, del: async (k) => { m.delete(k) }, keys: async () => [...m.keys()] } }
const rep = (b: unknown, s = 200) => new Response(b === null ? null : JSON.stringify(b), { status: s })
const attendre = () => new Promise((r) => setTimeout(r, 20))
let panne = false, envois: string[] = []
const serveur = vi.fn(async (u: RequestInfo | URL, i?: RequestInit) => {
  if (panne) return rep({ message: 'exceed_egress_quota' }, 402)
  if (i?.method && i.method !== 'GET') { envois.push(`${i.method} ${String(u).slice(R.length)} ${i.body}`); return rep(null, 204) }
  return rep([{ id: 'c1', status: 'en_attente' }])
}) as unknown as typeof fetch
beforeEach(() => { panne = false; envois = []; localStorage.clear() })

test('relit la copie pendant la panne, sans la donner à un autre compte', async () => {
  const s = creerSecours(R, memoire(), serveur), u = R + '/rest/v1/convocations?select=id&event_id=eq.e1'
  await s.fetch(u, { headers: H() }); await attendre(); panne = true
  expect(await (await s.fetch(u, { headers: H() })).json()).toEqual([{ id: 'c1', status: 'en_attente' }])
  expect(s.etat().panne).toBe(true)
  expect((await s.fetch(u, { headers: H('u2') })).status).toBe(503)
})
test('ne copie jamais les données de santé', async () => {
  const s = creerSecours(R, memoire(), serveur), u = R + '/rest/v1/blessures?select=*'
  await s.fetch(u, { headers: H() }); await attendre(); panne = true
  expect((await s.fetch(u, { headers: H() })).status).toBe(503)
})
test('garde les envois, montre la réponse, puis les envoie une seule fois au retour', async () => {
  const s = creerSecours(R, memoire(), serveur), u = R + '/rest/v1/convocations?select=id&event_id=eq.e1', c = R + '/rest/v1/convocations?id=eq.c1'
  await s.fetch(u, { headers: H() }); await attendre(); panne = true
  await s.fetch(c, { method: 'PATCH', headers: H(), body: '{"status":"absent"}' })
  expect((await s.fetch(c, { method: 'PATCH', headers: H(), body: '{"status":"present"}' })).ok).toBe(true)
  expect((await s.fetch(R + '/rest/v1/messages', { method: 'POST', headers: H(), body: '{"team_id":"t","channel":"equipe","body":"salut"}' })).ok).toBe(true)
  expect(s.etat().attente).toBe(2)
  expect((await (await s.fetch(u, { headers: H() })).json())[0].status).toBe('present')
  panne = false; await Promise.all([s.fetch(u, { headers: H() }), s.fetch(u, { headers: H() })]); await attendre(); await s.fetch(u, { headers: H() }); await attendre()
  expect(envois).toEqual(['PATCH /rest/v1/convocations?id=eq.c1 {"status":"present"}', 'POST /rest/v1/messages {"team_id":"t","channel":"equipe","body":"salut"}'])
  expect(s.etat()).toEqual({ panne: false, attente: 0, relais: false })
})
test('une autre écriture échoue clairement', async () => {
  const s = creerSecours(R, memoire(), serveur); panne = true
  const r = await s.fetch(R + '/rest/v1/events', { method: 'POST', headers: H(), body: '{}' })
  expect(r.status).toBe(503); expect((await r.json()).message).toMatch(/bloqué/)
})
test('garde la session ouverte, et refuse un jeton inconnu', async () => {
  const s = creerSecours(R, memoire(), serveur), u = R + '/auth/v1/token?grant_type=refresh_token'; panne = true
  localStorage.setItem('sb-x-auth-token', JSON.stringify({ access_token: 'A', refresh_token: 'B', user: { id: 'u1' } }))
  expect((await (await s.fetch(u, { method: 'POST', body: '{"refresh_token":"B"}' })).json()).access_token).toBe('A')
  expect((await s.fetch(u, { method: 'POST', body: '{"refresh_token":"Z"}' })).status).toBe(503)
})
test('au retour, renouvelle le vrai jeton après un 401', async () => {
  const vus: string[] = []
  const f = vi.fn(async (_u: RequestInfo | URL, i?: RequestInit) => { if (panne) return rep({}, 402); const a = new Headers(i?.headers).get('Authorization')!; vus.push(a); return a === 'Bearer neuf' ? rep([1]) : rep({}, 401) }) as unknown as typeof fetch
  const s = creerSecours(R, memoire(), f); s.brancher(async () => 'neuf'); panne = false
  const vieux = { Authorization: `Bearer a.${btoa(JSON.stringify({ sub: 'u1', exp: 1000 }))}.c` }
  expect(await (await s.fetch(R + '/rest/v1/events?select=*', { headers: vieux })).json()).toEqual([1])
  expect((await s.fetch(R + '/rest/v1/events?select=*', { headers: H() })).status).toBe(401) // jeton refusé mais pas périmé : on n'insiste pas
})
test('se déconnecter efface la copie', async () => {
  const g = memoire(), s = creerSecours(R, g, serveur); await s.fetch(R + '/rest/v1/events?select=*', { headers: H() }); await attendre(); panne = true
  expect((await s.fetch(R + '/auth/v1/logout?scope=global', { method: 'POST', headers: H() })).ok).toBe(true); expect(await g.keys()).toEqual([])
})
test('en panne, l’essentiel passe par le serveur de secours ; un refus reste un refus', async () => {
  const vus: string[] = []
  const f = vi.fn(async (u: RequestInfo | URL, i?: RequestInit) => { const s = String(u); if (s.startsWith(R)) return rep({}, 402); vus.push((i?.method ?? 'GET') + ' ' + s); return i?.method === 'PATCH' ? rep({}, 403) : i?.method === 'POST' ? rep(null, 204) : rep([{ id: 'e1' }]) }) as unknown as typeof fetch
  const s = creerSecours(R, memoire(), f, '/secours')
  expect(await (await s.fetch(R + '/rest/v1/events?select=id', { headers: H() })).json()).toEqual([{ id: 'e1' }])
  expect((await s.fetch(R + '/rest/v1/messages', { method: 'POST', headers: H(), body: '{"body":"a"}' })).ok).toBe(true)
  expect((await s.fetch(R + '/rest/v1/convocations?id=eq.c1', { method: 'PATCH', headers: H(), body: '{"status":"presente"}' })).status).toBe(403)
  expect((await s.fetch(R + '/rest/v1/blessures?select=*', { headers: H() })).status).toBe(503)
  expect(s.etat()).toEqual({ panne: true, attente: 0, relais: true })
  expect(vus).toEqual(['GET /secours/rest/v1/events?select=id', 'POST /secours/rest/v1/messages', 'PATCH /secours/rest/v1/convocations?id=eq.c1'])
})
