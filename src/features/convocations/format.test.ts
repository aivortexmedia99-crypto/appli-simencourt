import { buildWhatsappConvocation, countLabel } from './format'
import { makeEvent } from '../../test/fixtures'

test('message WhatsApp de groupe : adversaire, date, RDV, lien de l\'événement, aucun lien personnel', () => {
  const msg = buildWhatsappConvocation(makeEvent(), 'https://app.test')
  expect(msg).toContain('Labourse RC')
  expect(msg).toContain('dim. 13 déc. · 11:00')
  expect(msg).toContain('RDV 09:45')
  expect(msg).toContain('https://app.test/evenement/e1')
  expect(msg).not.toContain('/r/')
})

test('compteur avec accords', () => {
  expect(countLabel({ presente: 9, absente: 2, incertaine: 1, en_attente: 4 }))
    .toBe('9 présentes · 2 absentes · 1 incertaine · 4 sans réponse')
  expect(countLabel({ presente: 1, absente: 0, incertaine: 2, en_attente: 0 }))
    .toBe('1 présente · 0 absente · 2 incertaines · 0 sans réponse')
})
