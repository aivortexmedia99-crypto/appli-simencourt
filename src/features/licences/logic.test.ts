import { statutCertificat } from './logic'

test('statut du certificat médical', () => {
  const t = '2026-12-10'
  expect(statutCertificat(null, t)).toEqual({ code: 'manquant', label: 'Certificat à fournir' })
  expect(statutCertificat('2026-12-09', t)).toEqual({ code: 'expire', label: 'Certificat expiré' })
  expect(statutCertificat('2026-12-30', t)).toEqual({ code: 'bientot', label: 'Expire dans 20 j' })
  expect(statutCertificat('2027-09-01', t)).toEqual({ code: 'ok', label: 'Valable jusqu’au 01/09/2027' })
})
