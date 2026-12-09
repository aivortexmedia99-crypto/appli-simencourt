import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL || 'http://localhost:54321'
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || 'cle-de-dev'

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})

/** Message d'erreur Postgres ('invite_invalide', 'match_commence'…) sous forme d'Error. */
export function dbError(e: { message: string } | null): Error | null {
  return e ? new Error(e.message) : null
}
