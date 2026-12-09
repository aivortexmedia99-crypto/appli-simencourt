import { supabase } from './supabase'

export function urlBase64ToUint8Array(b64: string): Uint8Array {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

export type PushSupport = 'ok' | 'ios_installer' | 'non_supporte'
export function pushSupport(env: { hasSW: boolean; hasPush: boolean; ios: boolean; standalone: boolean }): PushSupport {
  if (env.ios && !env.standalone) return 'ios_installer'
  if (!env.hasSW || !env.hasPush) return 'non_supporte'
  return 'ok'
}

export function currentPushSupport(): PushSupport {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true
  return pushSupport({ hasSW: 'serviceWorker' in navigator, hasPush: 'PushManager' in window, ios, standalone: !!standalone })
}

export async function isSubscribed(): Promise<boolean> {
  const reg = await navigator.serviceWorker?.getRegistration()
  return !!(await reg?.pushManager.getSubscription())
}

/** Demande la permission, s'abonne et enregistre l'abonnement (lié à l'utilisatrice connectée). */
export async function enablePush(): Promise<'ok' | 'refuse' | 'erreur'> {
  if ((await Notification.requestPermission()) !== 'granted') return 'refuse'
  try {
    const { data: key, error } = await supabase.rpc('vapid_public_key')
    if (error || !key) return 'erreur'
    const reg = await navigator.serviceWorker.ready
    const sub = (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key as string) as BufferSource }))
    const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } }
    await supabase.from('push_subscriptions').delete().eq('endpoint', j.endpoint)
    const { error: e2 } = await supabase.from('push_subscriptions').insert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth })
    return e2 ? 'erreur' : 'ok'
  } catch { return 'erreur' }
}

export async function disablePush(): Promise<void> {
  const reg = await navigator.serviceWorker?.getRegistration()
  const sub = await reg?.pushManager.getSubscription()
  if (!sub) return
  await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
  await sub.unsubscribe()
}
