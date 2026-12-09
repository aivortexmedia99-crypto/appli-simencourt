export const FORMATIONS: Record<'a8' | 'a11', string[]> = {
  a8: ['1-3-3-1', '1-2-3-2', '1-3-2-2', '1-2-4-1'],
  a11: ['1-4-4-2', '1-4-3-3', '1-3-5-2', '1-4-2-3-1'],
}

export type Slot = { id: string; label: string; x: number; y: number }

/** Postes d'une formation « 1-3-3-1 » : une ligne par chiffre, de la gardienne (en bas) vers l'attaque (en haut). x, y en %. */
export function slotsFor(formation: string): Slot[] {
  const lines = formation.split('-').map(Number)
  return lines.flatMap((n, li) => {
    const y = 90 - (li * 78) / Math.max(1, lines.length - 1)
    return Array.from({ length: n }, (_, i) => ({
      id: `L${li}-${i}`,
      label: li === 0 ? 'G' : li === lines.length - 1 ? 'ATT' : li === 1 ? 'DEF' : 'MIL',
      x: ((i + 1) * 100) / (n + 1),
      y,
    }))
  })
}
