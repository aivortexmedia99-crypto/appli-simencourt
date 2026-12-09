// Agenda de l'équipe au format iCal, pour l'abonnement depuis Google Agenda ou le calendrier de l'iPhone.
// Accès : lien secret propre à chaque membre (?t=<jeton>), sans connexion.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { buildIcs, type IcsEvent } from './ics.ts'

const APP_URL = 'https://appli-simencourt.aivortex-media99.workers.dev'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

Deno.serve(async (req) => {
  if (req.method !== 'GET') return new Response('Méthode non autorisée', { status: 405 })
  const token = new URL(req.url).searchParams.get('t') ?? ''
  if (!UUID.test(token)) return new Response('Lien invalide', { status: 404 })
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data, error } = await sb.rpc('agenda_ical', { p_token: token })
  if (error) return new Response('Erreur', { status: 500 })
  const events = (data ?? []) as IcsEvent[]
  if (events.length === 0) return new Response('Lien invalide', { status: 404 })
  return new Response(buildIcs(events, APP_URL, new Date()), {
    headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'private, max-age=900' },
  })
})
