// Envoi de la lettre aux supporters via Brevo (gratuit : 300 e-mails par jour). Appelée par un coach depuis l'appli.
// Secrets : BREVO_API_KEY (clé API « xkeysib- »), LETTRE_EXPEDITEUR_EMAIL (adresse validée dans Brevo).
import { createClient } from 'npm:@supabase/supabase-js@2'
import { construireEnvois, type Abonne } from './lettre.ts'

const APP_URL = 'https://appli-simencourt.aivortex-media99.workers.dev'
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type', 'access-control-allow-methods': 'POST, OPTIONS' }
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'methode' }, 405)
  const cle = Deno.env.get('BREVO_API_KEY')
  const expediteur = Deno.env.get('LETTRE_EXPEDITEUR_EMAIL') ?? 'aivortex.media99@gmail.com'
  if (!cle) return json({ error: 'email_manquant' }, 503)
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer /, '')
  const { data: u } = await sb.auth.getUser(jwt)
  if (!u?.user) return json({ error: 'non_connecte' }, 401)
  const { lettre_id } = await req.json().catch(() => ({}))
  const { data, error } = await sb.rpc('lettre_a_envoyer', { p_lettre: lettre_id, p_user: u.user.id })
  if (error) return json({ error: error.message }, 400)
  const l = data as { sujet: string; contenu: string; club: string; abonnes: Abonne[] }
  if (l.abonnes.length === 0) return json({ error: 'aucun_abonne' }, 400)
  let envoyes = 0
  for (const envoi of construireEnvois(l, l.abonnes, APP_URL, { name: l.club, email: expediteur })) {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': cle, 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(envoi) })
    if (r.ok) envoyes += envoi.messageVersions.length
    else console.error('brevo', r.status, await r.text())
  }
  if (envoyes === 0) return json({ error: 'envoi_echoue' }, 502)
  await sb.rpc('lettre_envoyee', { p_lettre: lettre_id, p_nb: envoyes })
  return json({ envoyes })
})
