import { findStade, stadeLieu, mapsLink, STADES } from './stades'

test('retrouve le stade d’un adversaire quelle que soit l’écriture', () => {
  expect(findStade('Haillicourt Es')?.ville).toBe('Haillicourt')
  expect(findStade('HAILLICOURT ES')?.ville).toBe('Haillicourt')
  expect(findStade('Bonnières Houvin AS')?.stade).toBe('Stade Pierre Harduin')
  expect(findStade('VERDREL AEP')?.ville).toBe('Fresnicourt-le-Dolmen')
  expect(findStade('SERVINS VERDREL FC')?.ville).toBe('Servins')
  expect(findStade('Hersin FC 3')?.ville).toBe('Hersin-Coupigny')
})

test('Verdrel AEP et Servins Verdrel FC ne sont pas confondus', () => {
  expect(findStade('Servins Verdrel FC')?.club).toBe('Servins Verdrel FC')
  expect(findStade('Verdrel AEP')?.club).toBe('Verdrel AEP')
})

test('adversaire inconnu : rien', () => {
  expect(findStade('Arras FA')).toBeNull()
  expect(findStade(null)).toBeNull()
})

test('lieu complet et lien d’itinéraire', () => {
  const s = findStade('Barlin AS')!
  expect(stadeLieu(s)).toBe('Stade Raymond Derancy, rue de Versailles, 62620 Barlin')
  expect(mapsLink(stadeLieu(s))).toBe('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(stadeLieu(s)))
})

test('notre stade est dans la liste', () => {
  expect(STADES.some((s) => s.nous)).toBe(true)
})
