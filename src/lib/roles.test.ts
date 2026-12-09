import { can } from './roles'

test('coach peut convoquer', () => expect(can('coach', 'convoquer')).toBe(true))
test('parent ne répond pas aux convocations', () => expect(can('parent', 'repondre_convocation')).toBe(false))
test('arbitre ne gère pas les événements', () => expect(can('arbitre', 'gerer_evenements')).toBe(false))
test('joueuse ne voit pas les téléphones', () => expect(can('joueuse', 'voir_telephones')).toBe(false))
test('joueuse et arbitre répondent aux convocations', () => {
  expect(can('joueuse', 'repondre_convocation')).toBe(true)
  expect(can('arbitre', 'repondre_convocation')).toBe(true)
})
