/** Installation de l'appli sur l'écran d'accueil (PWA). */
type InvitationInstall = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let invitation: InvitationInstall | null = null

/** À appeler au démarrage : Android/Chrome propose l'installation via cet événement. */
export function capturerInstallation(): void {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invitation = e as InvitationInstall })
  window.addEventListener('appinstalled', () => { invitation = null })
}
export const peutInstallerDirectement = () => invitation !== null
export async function installer(): Promise<boolean> {
  if (!invitation) return false
  await invitation.prompt()
  const r = await invitation.userChoice.catch(() => ({ outcome: 'dismissed' }))
  invitation = null
  return r.outcome === 'accepted'
}
export function plateforme(): 'ios' | 'android' | 'ordinateur' {
  const u = navigator.userAgent
  if (/iPhone|iPad|iPod/i.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return 'ios'
  if (/Android/i.test(u)) return 'android'
  return 'ordinateur'
}
export const estInstallee = () =>
  (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches) || (navigator as { standalone?: boolean }).standalone === true
