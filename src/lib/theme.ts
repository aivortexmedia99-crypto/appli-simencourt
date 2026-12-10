/** Apparence de l'appli : sombre (soir de match, par défaut), clair (plein soleil au stade) ou comme le téléphone. */
export type Theme = 'sombre' | 'clair' | 'auto'
const CLE = 'apparence'

export function themeChoisi(): Theme {
  try { const t = localStorage.getItem(CLE); return t === 'clair' || t === 'auto' ? t : 'sombre' } catch { return 'sombre' }
}

export function appliquerTheme(t: Theme = themeChoisi()): void {
  const clair = t === 'clair' || (t === 'auto' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: light)').matches)
  document.documentElement.classList.toggle('clair', clair)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', clair ? '#F3EFE9' : '#0E1729')
}

export function choisirTheme(t: Theme): void {
  try { localStorage.setItem(CLE, t) } catch { /* stockage indisponible */ }
  appliquerTheme(t)
}

/** Suit les changements du téléphone quand l'apparence est sur « auto ». */
export function suivreTheme(): void {
  appliquerTheme()
  window.matchMedia?.('(prefers-color-scheme: light)').addEventListener?.('change', () => { if (themeChoisi() === 'auto') appliquerTheme() })
}
