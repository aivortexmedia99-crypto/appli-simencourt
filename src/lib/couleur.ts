/** Palette des couleurs d'équipe (accent). Rose = couleur du club, par défaut. */
export const COULEURS = [
  { nom: 'Rose', hex: '#E0457B' }, { nom: 'Bleu', hex: '#3B82F6' }, { nom: 'Vert', hex: '#22A06B' }, { nom: 'Orange', hex: '#F08A24' },
  { nom: 'Violet', hex: '#8B5CF6' }, { nom: 'Rouge', hex: '#E5484D' }, { nom: 'Turquoise', hex: '#14B8A6' }, { nom: 'Or', hex: '#D4A017' },
]

/** Remplace la couleur d'accent de toute l'appli (boutons, onglet actif, liens…). */
export function appliquerCouleur(hex: string | null): void {
  const s = document.documentElement.style
  if (!hex || !/^#[0-9A-Fa-f]{6}$/.test(hex) || hex.toUpperCase() === '#E0457B') {
    s.removeProperty('--color-rose'); s.removeProperty('--color-rose-strong'); return
  }
  s.setProperty('--color-rose', hex)
  s.setProperty('--color-rose-strong', `color-mix(in oklab, ${hex} 82%, black)`)
}
