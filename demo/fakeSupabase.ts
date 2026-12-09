/* Faux client Supabase pour l'aperçu de design (jamais utilisé en production). */
import { db, rpcs } from './fixtures'

type Row = Record<string, unknown>

function builder(table: string) {
  let rows: Row[] = [...((db as Record<string, Row[]>)[table] ?? [])]
  let single = false
  const b: unknown = new Proxy({}, {
    get(_t, p) {
      if (p === 'then') return (res: (v: unknown) => unknown, rej: (e: unknown) => unknown) =>
        Promise.resolve({ data: single ? (rows[0] ?? null) : rows, error: null, count: rows.length }).then(res, rej)
      if (p === 'eq') return (col: string, val: unknown) => { if (rows.length && col in rows[0]) rows = rows.filter((r) => r[col] === val); return b }
      if (p === 'single' || p === 'maybeSingle') return () => { single = true; return b }
      if (p === 'insert' || p === 'upsert') return (v: Row | Row[]) => { rows = (Array.isArray(v) ? v : [v]).map((r) => ({ id: 'new', token: 'demo', ...r })); return b }
      if (p === 'update' || p === 'delete') return () => { rows = []; return b }
      return () => b
    },
  })
  return b
}

const role = new URLSearchParams(location.search).get('role')
if (role) for (const m of db.members_public) if (m.user_id === 'u1') m.role = role

const chan: unknown = new Proxy({}, { get: () => () => chan })
const storageBucket = {
  list: async (path: string) => ({ data: path.includes('/') ? Array.from({ length: 6 }, (_, i) => ({ id: 'f' + i, name: i + '.jpg' })) : [{ id: null, name: 'fc6a5369-681f-4fdc-8a66-a323f418161e' }], error: null }),
  createSignedUrls: async (paths: string[]) => ({ data: paths.map((p, i) => ({ path: p, signedUrl: `https://picsum.photos/seed/foot${i}/400/400` })), error: null }),
  upload: async () => ({ error: null }), remove: async () => ({ error: null }),
}

export const supabase = {
  from: (t: string) => builder(t),
  rpc: async (name: string) => ({ data: (rpcs as Record<string, unknown>)[name] ?? null, error: null }),
  channel: () => chan,
  removeChannel: () => {},
  storage: { from: () => storageBucket },
  auth: {
    getSession: async () => ({ data: { session: { user: { id: 'u1', email: 'coach@exemple.fr' } } } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signOut: async () => ({}), signInWithOtp: async () => ({ error: null }), signInWithOAuth: async () => ({ error: null }),
  },
}

export function dbError(e: { message: string } | null): Error | null { return e ? new Error(e.message) : null }
