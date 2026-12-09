import type { Absence, Motif } from './api'

export const MOTIFS: [Motif, string][] = [['blessure', 'Blessure'], ['vacances', 'Vacances'], ['autre', 'Autre']]
const jm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`
/** « Blessure · du 01/12 au 20/12 » */
export const absenceLabel = (a: Pick<Absence, 'motif' | 'starts_on' | 'ends_on'>) =>
  `${MOTIFS.find((m) => m[0] === a.motif)?.[1]} · du ${jm(a.starts_on)} au ${jm(a.ends_on)}`
