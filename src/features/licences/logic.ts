export type StatutCertificat = { code: 'manquant' | 'expire' | 'bientot' | 'ok'; label: string }

/** État du certificat médical à une date donnée (AAAA-MM-JJ). */
export function statutCertificat(jusquau: string | null, aujourdhui: string): StatutCertificat {
  if (!jusquau) return { code: 'manquant', label: 'Certificat à fournir' }
  const jours = Math.round((Date.parse(jusquau) - Date.parse(aujourdhui)) / 86400000)
  if (jours < 0) return { code: 'expire', label: 'Certificat expiré' }
  if (jours <= 30) return { code: 'bientot', label: `Expire dans ${jours} j` }
  return { code: 'ok', label: `Valable jusqu’au ${jusquau.split('-').reverse().join('/')}` }
}

export const STATUT_CLASSES: Record<StatutCertificat['code'], string> = {
  manquant: 'bg-white/10 text-mist ring-line', expire: 'bg-loss/15 text-loss ring-loss/30',
  bientot: 'bg-draw/15 text-draw ring-draw/30', ok: 'bg-win/15 text-win ring-win/30',
}
export const aujourdhui = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' })
