/** Mises à jour sans manipulation : on vérifie au retour sur l'appli, et on recharge dès que la nouvelle version prend la main. */
export function installAutoUpdate(): void {
  if (!('serviceWorker' in navigator)) return
  let reloaded = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded) return
    reloaded = true
    window.location.reload()
  })
  const check = () => navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {})
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check() })
  setInterval(check, 30 * 60 * 1000)
}
