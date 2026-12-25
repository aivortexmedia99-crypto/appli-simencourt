import { createClient } from '@supabase/supabase-js'
import { creerSecours, gardeIndexedDB } from './secours'

const url = import.meta.env.VITE_SUPABASE_URL || 'http://localhost:54321'
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || 'cle-de-dev'

export const secours = creerSecours(url.replace(/\/+$/, ''), gardeIndexedDB())

export const supabase = createClient(url, key, {
  global: { fetch: secours.fetch },
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})

secours.brancher(async () => (await supabase.auth.refreshSession()).data.session?.access_token ?? null)

/** Vrai si le serveur refuse tout service (quota) ou ne répond pas : évite d'envoyer quelqu'un sur une page d'erreur. */
export async function serveurBloque(): Promise<boolean> {
  try { return !(await secours.fetch(url.replace(/\/+$/, '') + '/auth/v1/settings', { headers: { apikey: key } })).ok } catch { return true }
}

/** Message d'erreur Postgres ('invite_invalide', 'match_commence'…) sous forme d'Error. */
export function dbError(e: { message: string } | null): Error | null {
  return e ? new Error(e.message) : null
}
