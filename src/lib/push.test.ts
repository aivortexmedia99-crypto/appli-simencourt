import { urlBase64ToUint8Array, pushSupport } from './push'

test('clé VAPID base64url → octets', () => {
  const b = urlBase64ToUint8Array('AQID_-8')
  expect(Array.from(b)).toEqual([1, 2, 3, 255, 239])
})

test('support des notifications : iPhone non installé → il faut ajouter à l\'écran d\'accueil', () => {
  expect(pushSupport({ hasSW: true, hasPush: false, ios: true, standalone: false })).toBe('ios_installer')
  expect(pushSupport({ hasSW: true, hasPush: true, ios: true, standalone: true })).toBe('ok')
  expect(pushSupport({ hasSW: true, hasPush: true, ios: false, standalone: false })).toBe('ok')
  expect(pushSupport({ hasSW: false, hasPush: false, ios: false, standalone: false })).toBe('non_supporte')
})
