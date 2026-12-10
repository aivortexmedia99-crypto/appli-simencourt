export type Bureau = 'president' | 'vice_president' | 'tresoriere'

export const BUREAU_LABELS: Record<Bureau, string> = {
  president: 'Président', vice_president: 'Vice-président', tresoriere: 'Trésorière',
}
export const BUREAUX = Object.keys(BUREAU_LABELS) as Bureau[]

/** Miroir de la règle de la base : la trésorerie est réservée au bureau du club. */
export function voitTresorerie(m: { bureau?: Bureau | null } | null): boolean {
  return !!m?.bureau
}
