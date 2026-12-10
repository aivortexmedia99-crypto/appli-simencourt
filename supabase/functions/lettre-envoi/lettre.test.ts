import { construireLots } from './lettre.ts'

const lettre = { sujet: 'Les news', contenu: 'Bonjour à tous !\n\nOn joue <samedi> & dimanche.', club: 'Simencourt Féminin FC' }

test('un e-mail par abonné, lien de désinscription personnel, texte échappé', () => {
  const lots = construireLots(lettre, [{ email: 'a@b.fr', jeton: 'j1' }], 'https://app.fr', 'Club <x@y.fr>')
  expect(lots).toHaveLength(1)
  const e = lots[0][0]
  expect(e).toMatchObject({ from: 'Club <x@y.fr>', to: ['a@b.fr'], subject: 'Les news' })
  expect(e.html).toContain('<p>Bonjour à tous !</p>')
  expect(e.html).toContain('&lt;samedi&gt; &amp; dimanche')
  expect(e.html).toContain('https://app.fr/desabonner/j1')
  expect(e.text).toContain('https://app.fr/desabonner/j1')
  expect(e.headers['List-Unsubscribe']).toBe('<https://app.fr/desabonner/j1>')
})

test('lots de 100 au plus', () => {
  const abonnes = Array.from({ length: 250 }, (_, i) => ({ email: `f${i}@b.fr`, jeton: `j${i}` }))
  expect(construireLots(lettre, abonnes, 'https://app.fr', 'x').map((l) => l.length)).toEqual([100, 100, 50])
})
