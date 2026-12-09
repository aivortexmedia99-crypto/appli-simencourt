/** Transforme le contenu d'une notification push en notification affichable. Partagé avec le service worker. */
export function safeUrl(u: unknown): string {
  return typeof u === 'string' && u.startsWith('/') && !u.startsWith('//') ? u : '/'
}

export function toNotification(text: string): { title: string; options: NotificationOptions & { data: { url: string } } } {
  let p: { title?: unknown; body?: unknown; url?: unknown } = {}
  try { p = JSON.parse(text) } catch { /* message illisible */ }
  return {
    title: typeof p.title === 'string' ? p.title : 'Simencourt Féminin FC',
    options: {
      body: typeof p.body === 'string' ? p.body : '',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: { url: safeUrl(p.url) },
    },
  }
}
