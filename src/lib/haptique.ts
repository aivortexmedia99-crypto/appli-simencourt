/** Petites vibrations sur les actions importantes (si le téléphone le permet et si on ne les a pas coupées). */
const MOTIFS = { tap: 8, succes: [12, 40, 18], but: [120, 60, 220], erreur: [40, 60, 40] } as const
const CLE = 'vibrations'

export const vibrationsActives = () => { try { return localStorage.getItem(CLE) !== 'non' } catch { return true } }
export function activerVibrations(oui: boolean): void { try { localStorage.setItem(CLE, oui ? 'oui' : 'non') } catch { /* rien */ } }
export function vibrer(type: keyof typeof MOTIFS): void {
  if (!vibrationsActives()) return
  try { navigator.vibrate?.(MOTIFS[type] as number | number[]) } catch { /* non pris en charge */ }
}
