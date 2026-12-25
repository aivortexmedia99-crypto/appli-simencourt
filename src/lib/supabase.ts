import { createClient } from '@supabase/supabase-js'
import { creerSecours, gardeIndexedDB } from './secours'

const url = import.meta.env.VITE_SUPABASE_URL || 'http://localhost:54321'
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || 'cle-de-dev'

export const secours = creerSecours(url.replace(/\/+$/, ''), gardeIndexedDB(), undefined, '/secours')

export const supabase = createClient(url, key, {
  global: { fetch: secours.fetch },
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})

secours.brancher(async () => (await supabase.auth.refreshSession()).data.session?.access_token ?? null)

/** Vrai si le serveur refuse tout service (quota) ou ne répond pas : évite d'envoyer quelqu'un sur une page d'erreur. */
export async function serveurBloque(): Promise<boolean> {
  try { return !(await secours.fetch(url.replace(/\/+$/, '') + '/auth/v1/settings', { headers: { apikey: key } })).ok } catch { return true }
}

/** Rejoue `cb` toutes les 15 s tant que le direct est coupé (serveur de secours). Renvoie la fonction d'arrêt. */
export function suivreEnPanne(cb: () => void): () => void {
  const t = setInterval(() => { if (secours.etat().panne && document.visibilityState === 'visible') cb() }, 15_000)
  return () => clearInterval(t)
}

async function poster(chemin: string, corps: unknown): Promise<Record<string, unknown>> {
  const r = await fetch('/secours' + chemin, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) })
  const j = await r.json().catch(() => ({})) as Record<string, unknown>
  if (!r.ok) throw new Error(String(j.message ?? 'Le serveur de secours ne répond pas.'))
  return j
}
/** Connexion pendant une panne : code à 6 chiffres reçu par e-mail. */
export const demanderCode = (email: string) => poster('/code', { email })
export async function entrerCode(email: string, code: string): Promise<void> {
  const s = await poster('/entrer', { email, code })
  localStorage.setItem(`sb-${new URL(url).hostname.split('.')[0]}-auth-token`, JSON.stringify(s))
}

/** Message d'erreur Postgres ('invite_invalide', 'match_commence'…) sous forme d'Error. */
export function dbError(e: { message: string } | null): Error | null {
  return e ? new Error(e.message) : null
}
