import { construireEnvois } from './lettre.ts'

const lettre = { sujet: 'Les news', contenu: 'Bonjour à tous !\n\nOn joue <samedi> & dimanche.', club: 'Simencourt Féminin FC' }
const exp = { name: 'Simencourt Féminin FC', email: 'club@exemple.fr' }

test('format Brevo : un message, une version par abonné avec son lien de désinscription', () => {
  const [e] = construireEnvois(lettre, [{ email: 'a@b.fr', jeton: 'j1' }], 'https://app.fr', exp)
  expect(e.sender).toEqual(exp)
  expect(e.subject).toBe('Les news')
  expect(e.htmlContent).toContain('<p>Bonjour à tous !</p>')
  const v = e.messageVersions[0]
  expect(v.to).toEqual([{ email: 'a@b.fr' }])
  expect(v.htmlContent).toContain('&lt;samedi&gt; &amp; dimanche')
  expect(v.htmlContent).toContain('https://app.fr/desabonner/j1')
  expect(v.textContent).toContain('https://app.fr/desabonner/j1')
})

test('appels de 500 destinataires au plus', () => {
  const abonnes = Array.from({ length: 2500 }, (_, i) => ({ email: `f${i}@b.fr`, jeton: `j${i}` }))
  expect(construireEnvois(lettre, abonnes, 'https://app.fr', exp).map((e) => e.messageVersions.length)).toEqual([500, 500, 500, 500, 500])
})
