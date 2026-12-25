/**
 * Mode secours : l'appli reste utilisable quand Supabase est bloqué (quota), en panne, ou sans réseau.
 * - la session est gardée (sans ça, un refus 402 déconnecte tout le monde) ;
 * - l'essentiel (agenda, convocations, salons, classement) passe par le serveur de secours Cloudflare (worker/) ;
 * - pour le reste, ce qui a déjà été vu est relu depuis une copie sur le téléphone, propre à chaque compte ;
 * - les messages, réponses aux convocations, absences et votes attendent sur le téléphone, puis partent au retour du serveur.
 * Santé, signalements, contacts d'urgence, licences et argent ne sont jamais copiés.
 */
export type Garde = { get(k: string): Promise<unknown>; set(k: string, v: unknown): Promise<void>; del(k: string): Promise<void>; keys(): Promise<string[]> }
type Copie = { t: string; r: string | null; at: number }
export type Attente = { id: string; uid: string; path: string; method: string; body: string; at: string }
export type Etat = { panne: boolean; attente: number; relais: boolean }

const JAMAIS = /^\/rest\/v1\/(blessures|emergency_contacts|signalements|licences|payments|finances|cotisation_settings|candidatures|abonnes|parent_links|match_feedback|invites)\b|emergency_contacts|blessures/
const RPC_LUES = /^\/rest\/v1\/rpc\/(classement|unread_counts|task_counts|poll_results|ma_version_confidentialite|mon_vote|marraines|lectures_annonce|page_publique)$/
const FILE: [string, RegExp][] = [
  ['POST', /^\/rest\/v1\/messages$/], ['PATCH', /^\/rest\/v1\/convocations\?id=eq\.[\w-]+$/], ['POST', /^\/rest\/v1\/absences$/],
  ['POST', /^\/rest\/v1\/rpc\/(vote_poll|respond_convocation)$/],
]
const RELAIS = /^\/rest\/v1\/(teams|members_public|events|convocations|messages|message_reactions|competitions|comp_teams|comp_matches|rpc\/(classement|unread_counts|mark_read|ma_version_confidentialite))(\?|$)/
const PANNE = 'Le serveur est bloqué pour le moment. Réessaie plus tard.'
const JOURS = 30 * 864e5

/** Refus de service ou panne, à ne pas confondre avec un refus normal (droits, saisie…). */
export const estPanne = (s: number) => s === 402 || s === 540 || (s >= 502 && s <= 504) || (s >= 520 && s <= 530)

export function gardeIndexedDB(): Garde {
  let p: Promise<IDBDatabase> | null = null
  const db = () => (p ??= new Promise((ok, ko) => { const r = indexedDB.open('secours', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error) }))
  const faire = async <T,>(m: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => { const d = await db(); return new Promise<T>((ok, ko) => { const r = f(d.transaction('kv', m).objectStore('kv')); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error) }) }
  return {
    get: (k) => faire('readonly', (s) => s.get(k)), set: async (k, v) => { await faire('readwrite', (s) => s.put(v, k)) },
    del: async (k) => { await faire('readwrite', (s) => s.delete(k)) }, keys: async () => (await faire('readonly', (s) => s.getAllKeys())).map(String),
  }
}

const lireJeton = (auth: string | null): { sub?: string; exp?: number } => { try { return JSON.parse(atob((auth ?? '').split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) } catch { return {} } }
const uidDe = (auth: string | null) => lireJeton(auth).sub ?? 'anon'
/** Jeton périmé que l'appli croit encore bon, parce que la session a été prolongée pendant une panne (même après réouverture). */
const perime = (auth: string | null) => (lireJeton(auth).exp ?? Infinity) * 1000 < Date.now()
const json = (b: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } })

export function creerSecours(racine: string, garde: Garde, vrai: typeof fetch = (...a) => fetch(...a), relais: string | null = null) {
  let etat: Etat = { panne: false, attente: 0, relais: false }
  let rejeu: Promise<void> | null = null
  let renouveler: () => Promise<string | null> = async () => null
  const abonnes = new Set<() => void>()
  const poser = (e: Partial<Etat>) => { const n = { ...etat, ...e }; if (n.panne !== etat.panne || n.attente !== etat.attente || n.relais !== etat.relais) { etat = n; abonnes.forEach((f) => f()) } }
  const sur = async <T,>(f: () => Promise<T>, defaut: T): Promise<T> => { try { return await f() } catch { return defaut } }
  const file = async (uid: string) => ((await sur(() => garde.get('file:' + uid), null)) as Attente[] | null) ?? []
  const nettoyer = async () => { const l = (await garde.keys()).filter((k) => k.startsWith('vu:')); if (l.length < 400) return; const v = await Promise.all(l.map(async (k) => [k, ((await garde.get(k)) as Copie | undefined)?.at ?? 0] as const)); for (const [k] of v.sort((a, b) => a[1] - b[1]).slice(0, 150)) await garde.del(k) }
  const oublier = async (uid?: string) => { for (const k of await garde.keys()) if (!uid || k.startsWith('vu:' + uid) || k === 'file:' + uid) await garde.del(k); poser({ attente: 0 }) }

  /** Session déjà ouverte sur ce téléphone : prolongée de 10 min, le temps de réessayer. Le serveur, lui, vérifie toujours le vrai jeton. */
  function prolonger(corps: string): Response | null {
    try {
      const jeton = (JSON.parse(corps) as { refresh_token: string }).refresh_token
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)!; if (!/^sb-.*-auth-token$/.test(k)) continue
        const s = JSON.parse(localStorage.getItem(k)!)
        if (jeton && s?.refresh_token === jeton && s.access_token && s.user) return json({ access_token: s.access_token, refresh_token: jeton, token_type: 'bearer', expires_in: 600, expires_at: Math.floor(Date.now() / 1000) + 600, user: s.user })
      }
    } catch { /* pas de session enregistrée */ }
    return null
  }
  /** Montre tout de suite ce qui attend d'être envoyé. */
  async function completer(path: string, texte: string, uid: string): Promise<string> {
    const f = await file(uid); if (!f.length) return texte
    const l = JSON.parse(texte); if (!Array.isArray(l)) return texte
    const q = new URLSearchParams(path.split('?')[1] ?? '')
    if (path.startsWith('/rest/v1/messages?') && q.get('channel')) {
      const membres = (JSON.parse(localStorage.getItem('membres-' + uid) ?? 'null') as { membres: { id: string; team_id: string }[] } | null)?.membres ?? []
      for (const a of f) if (a.path === '/rest/v1/messages') { const m = JSON.parse(a.body) as { team_id: string; channel: string; body: string }
        if (q.get('channel') === 'eq.' + m.channel && q.get('team_id') === 'eq.' + m.team_id) l.unshift({ id: a.id, channel: m.channel, author_member_id: membres.find((x) => x.team_id === m.team_id)?.id ?? null, body: m.body + ' ⏳', created_at: a.at, deleted_at: null, reactions: [] }) }
    }
    if (path.startsWith('/rest/v1/convocations?')) for (const a of f) { const i = a.path.match(/^\/rest\/v1\/convocations\?id=eq\.([\w-]+)$/); if (i) for (const c of l) if (c.id === i[1] && 'status' in c) c.status = (JSON.parse(a.body) as { status: string }).status }
    return JSON.stringify(l)
  }
  async function envoyerFile(uid: string, entetes: Headers) {
    let f = await file(uid)
    while (f.length) {
      const a = f[0]; const h = new Headers({ apikey: entetes.get('apikey') ?? '', Authorization: entetes.get('Authorization') ?? '', 'Content-Type': 'application/json', Prefer: 'return=minimal' })
      let r: Response; try { r = await vrai(racine + a.path, { method: a.method, body: a.body, headers: h }) } catch { return }
      if (estPanne(r.status) || r.status === 401 || r.status === 408 || r.status === 429) return
      f = (await file(uid)).filter((x) => x.id !== a.id) // envoyé, ou refusé pour de bon par le serveur
      await garde.set('file:' + uid, f); poser({ attente: f.length })
    }
  }

  const secoursFetch: typeof fetch = async (entree, init) => {
    const url = typeof entree === 'string' ? entree : entree instanceof URL ? entree.href : entree.url
    if (!url.startsWith(racine + '/') || typeof entree === 'object' && 'method' in entree) return vrai(entree, init)
    const path = url.slice(racine.length), method = (init?.method ?? 'GET').toUpperCase(), corps = typeof init?.body === 'string' ? init.body : ''
    const h = new Headers(init?.headers), uid = uidDe(h.get('Authorization')), rest = path.startsWith('/rest/v1/')
    const lisible = rest && !JAMAIS.test(path) && (method === 'GET' || (method === 'POST' && RPC_LUES.test(path)))
    const cle = `vu:${uid}:${method}:${path.replace(/((?:gte|lte|gt|lt)\.\d{4}-\d\d-\d\d)T[^&]*/g, '$1')}:${h.get('Accept') ?? ''}:${corps}`
    let r: Response | null = null, err: unknown = null
    try { r = await vrai(url, init) } catch (e) { if ((e as Error)?.name === 'AbortError') throw e; err = e }

    if (r && !estPanne(r.status)) {
      if (r.status === 401 && rest && perime(h.get('Authorization'))) { const j = await sur(renouveler, null); if (j) { h.set('Authorization', 'Bearer ' + j); r = await vrai(url, { ...init, headers: h }) } }
      if (/^\/auth\/v1\/logout/.test(path)) await sur(() => oublier(uid), undefined)
      if (rest && r.ok) {
        poser({ panne: false, relais: false })
        if (lisible) { const c = r.clone(); void sur(async () => { const t = await c.text(); if (t.length < 5e5) { await garde.set(cle, { t, r: c.headers.get('content-range'), at: Date.now() } satisfies Copie); if (Math.random() < 0.02) await nettoyer() } }, undefined) }
        if (uid !== 'anon' && !rejeu) rejeu = sur(async () => { const n = (await file(uid)).length; poser({ attente: n }); if (n) await envoyerFile(uid, h) }, undefined).finally(() => { rejeu = null })
      }
      return r
    }
    // --- Panne ---
    if (path.startsWith('/auth/v1/token?grant_type=refresh_token')) { const s = prolonger(corps); if (s) { poser({ panne: true }); return s } }
    if (/^\/auth\/v1\/logout/.test(path)) { if (relais) await sur(() => vrai(relais + '/sortir', { method: 'POST', headers: { Authorization: h.get('Authorization') ?? '', 'Content-Type': 'application/json' }, body: '{}' }), null); await sur(() => oublier(uid), undefined); return json(null, 204) }
    if (rest) poser({ panne: true })
    if (relais && uid !== 'anon' && RELAIS.test(path)) {
      const x = await sur(() => vrai(relais + path, { method, body: corps || undefined, headers: { Authorization: h.get('Authorization') ?? '', Accept: h.get('Accept') ?? '*/*', 'Content-Type': 'application/json', 'X-Envoi': crypto.randomUUID() } }), null)
      if (x && (x.ok || x.status === 406)) { poser({ relais: true }); return method === 'GET' && x.ok ? new Response(await sur(async () => completer(path, await x.clone().text(), uid), '[]'), { status: 200, headers: x.headers }) : x }
      if (x?.status === 403) return json({ message: 'Refusé.', code: 'panne' }, 403)
    }
    if (lisible) { const c = (await sur(() => garde.get(cle), null)) as Copie | null; if (c && Date.now() - c.at < JOURS) return new Response(await sur(() => completer(path, c.t, uid), c.t), { status: 200, headers: { 'Content-Type': 'application/json', ...(c.r ? { 'Content-Range': c.r } : {}) } }) }
    if (rest && uid !== 'anon' && corps && FILE.some(([m, re]) => m === method && re.test(path))) {
      const ok = await sur(async () => {
        const f = await file(uid); if (f.length >= 100) return false
        const garder = method === 'PATCH' || path.endsWith('vote_poll') ? f.filter((x) => !(x.path === path && (method === 'PATCH' || JSON.parse(x.body).p_poll === JSON.parse(corps).p_poll))) : f // seule la dernière réponse compte
        const n = [...garder, { id: 'attente-' + crypto.randomUUID(), uid, path, method, body: corps, at: new Date().toISOString() }]
        await garde.set('file:' + uid, n); poser({ attente: n.length }); return true
      }, false)
      if (ok) return path.includes('/rpc/') ? json(null) : json(null, 204)
    }
    if (r || (path.startsWith('/auth/v1/') && !path.includes('/token') && navigator.onLine)) return json({ message: PANNE, msg: PANNE, code: 'panne' }, path.startsWith('/auth/v1/') && !path.includes('/token') ? 400 : 503)
    throw err
  }
  return { fetch: secoursFetch, etat: () => etat, abonner: (f: () => void) => { abonnes.add(f); return () => { abonnes.delete(f) } }, brancher: (f: () => Promise<string | null>) => { renouveler = f } }
}
