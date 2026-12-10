// Envoi de la lettre aux supporters via Resend. Appelée par un coach depuis l'appli.
// Secrets : RESEND_API_KEY (obligatoire), LETTRE_EXPEDITEUR (facultatif, « Nom <adresse@domaine> »).
import { createClient } from 'npm:@supabase/supabase-js@2'
import { construireLots, type Abonne } from './lettre.ts'

const APP_URL = 'https://appli-simencourt.aivortex-media99.workers.dev'
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type', 'access-control-allow-methods': 'POST, OPTIONS' }
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'methode' }, 405)
  const cle = Deno.env.get('RESEND_API_KEY')
  if (!cle) return json({ error: 'resend_manquant' }, 503)
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer /, '')
  const { data: u } = await sb.auth.getUser(jwt)
  if (!u?.user) return json({ error: 'non_connecte' }, 401)
  const { lettre_id } = await req.json().catch(() => ({}))
  const { data, error } = await sb.rpc('lettre_a_envoyer', { p_lettre: lettre_id, p_user: u.user.id })
  if (error) return json({ error: error.message }, 400)
  const l = data as { sujet: string; contenu: string; club: string; abonnes: Abonne[] }
  if (l.abonnes.length === 0) return json({ error: 'aucun_abonne' }, 400)
  const from = Deno.env.get('LETTRE_EXPEDITEUR') ?? `${l.club} <onboarding@resend.dev>`
  let envoyes = 0
  for (const lot of construireLots(l, l.abonnes, APP_URL, from)) {
    const r = await fetch('https://api.resend.com/emails/batch', { method: 'POST', headers: { authorization: `Bearer ${cle}`, 'content-type': 'application/json' }, body: JSON.stringify(lot) })
    if (r.ok) envoyes += lot.length
    else console.error('resend', r.status, await r.text())
  }
  if (envoyes === 0) return json({ error: 'envoi_echoue' }, 502)
  await sb.rpc('lettre_envoyee', { p_lettre: lettre_id, p_nb: envoyes })
  return json({ envoyes })
})
