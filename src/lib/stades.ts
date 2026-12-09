/** Stades de la poule C (District Artois). Adresses issues du recensement des équipements sportifs. */
export type Stade = { club: string; cle: string[]; stade: string; adresse: string; ville: string; nous?: boolean }

export const STADES: Stade[] = [
  { club: 'Simencourt Féminin FC', cle: ['SIMENCOURT', 'SFFC'], stade: 'Terrain de Simencourt', adresse: 'rue de Gouy, 62123', ville: 'Simencourt', nous: true },
  { club: 'Haillicourt ES', cle: ['HAILLICOURT'], stade: 'Stade municipal', adresse: 'rue Léon Blum, 62940', ville: 'Haillicourt' },
  { club: 'Barlin AS', cle: ['BARLIN'], stade: 'Stade Raymond Derancy', adresse: 'rue de Versailles, 62620', ville: 'Barlin' },
  { club: 'Bonnières Houvin AS', cle: ['BONNIERES'], stade: 'Stade Pierre Harduin', adresse: 'chemin des Deux Abbayes, 62270', ville: 'Bonnières' },
  { club: 'Servins Verdrel FC', cle: ['SERVINS'], stade: 'Complexe sportif Paul Tételin', adresse: 'rue Paul Tételin, 62530', ville: 'Servins' },
  { club: 'Verdrel AEP', cle: ['VERDREL AEP', 'EDUC POP VERDREL'], stade: 'Stade municipal', adresse: 'rue des Lilas, 62150', ville: 'Fresnicourt-le-Dolmen' },
  { club: 'Hesdigneul US', cle: ['HESDIGNEUL'], stade: 'Complexe sportif', adresse: 'place du Rietz, 62196', ville: 'Hesdigneul-lès-Béthune' },
  { club: 'Hersin FC', cle: ['HERSIN'], stade: 'Complexe sportif Futura', adresse: 'rue Romain Rolland, 62530', ville: 'Hersin-Coupigny' },
]

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()

/** Stade d'une équipe à partir de son nom (« Haillicourt Es », « HERSIN FC 3 »…). */
export function findStade(nom: string | null | undefined): Stade | null {
  if (!nom) return null
  const n = norm(nom)
  return STADES.find((s) => s.cle.some((k) => n.startsWith(k) || n === k)) ?? null
}

/** « Stade Raymond Derancy, rue de Versailles, 62620 Barlin » */
export const stadeLieu = (s: Stade) => `${s.stade}, ${s.adresse} ${s.ville}`

export const mapsLink = (lieu: string) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(lieu)
