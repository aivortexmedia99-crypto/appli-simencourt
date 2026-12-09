// Envoie les notifications push en attente (appelée chaque minute par pg_cron).
// Authentification : en-tête x-cron-secret comparé au secret rangé dans Vault.
import webpush from 'npm:web-push@3.6.7'
import { createClient } from 'npm:@supabase/supabase-js@2'

type Row = { id: number; user_id: string; title: string; body: string; url: string }
type Sub = { id: string; user_id: string; endpoint: string; p256dh: string; auth: string }

function sameSecret(a: string | null, b: string | undefined): boolean {
  if (!a || !b || a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Méthode non autorisée', { status: 405 })
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: cfg, error: cfgErr } = await sb.rpc('push_config')
  if (cfgErr || !cfg) return new Response('Configuration absente', { status: 500 })
  if (!sameSecret(req.headers.get('x-cron-secret'), cfg.cron)) return new Response('Non autorisé', { status: 401 })

  webpush.setVapidDetails(cfg.subject, cfg.public, cfg.private)
  const { data: rows } = await sb.rpc('take_outbox', { p_limit: 300 })
  const list = (rows ?? []) as Row[]
  if (list.length === 0) return Response.json({ envoyees: 0 })

  const users = [...new Set(list.map((r) => r.user_id))]
  const { data: subs } = await sb.from('push_subscriptions').select('id, user_id, endpoint, p256dh, auth').in('user_id', users)
  const byUser = new Map<string, Sub[]>()
  for (const s of (subs ?? []) as Sub[]) byUser.set(s.user_id, [...(byUser.get(s.user_id) ?? []), s])

  let sent = 0
  const expired: string[] = []
  await Promise.all(list.flatMap((r) => (byUser.get(r.user_id) ?? []).map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ title: r.title, body: r.body, url: r.url }), { TTL: 3600 })
      sent++
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode
      if (code === 404 || code === 410) expired.push(s.id)
    }
  })))
  if (expired.length) await sb.from('push_subscriptions').delete().in('id', expired)
  return Response.json({ envoyees: sent, expirees: expired.length })
})
