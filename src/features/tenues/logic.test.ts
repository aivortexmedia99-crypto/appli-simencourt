import { recap, toCsvCommandes } from './logic'

const articles = [{ id: 'a1', nom: 'Survêtement', prix_cents: 4500 }, { id: 'a2', nom: 'Sweat', prix_cents: 3000 }]
const cmds = [
  { id: 'c1', article_id: 'a1', member_id: 'j1', taille: 'M', quantite: 1, flocage: 'LÉA 9' },
  { id: 'c2', article_id: 'a1', member_id: 'j2', taille: 'M', quantite: 2, flocage: null },
  { id: 'c3', article_id: 'a2', member_id: 'j1', taille: 'S', quantite: 1, flocage: null },
]

test('récap par article et taille, avec le total', () => {
  const r = recap(articles, cmds)
  expect(r.lignes).toEqual([
    { article: 'Survêtement', taille: 'M', quantite: 3 },
    { article: 'Sweat', taille: 'S', quantite: 1 },
  ])
  expect(r.totalCents).toBe(4500 * 3 + 3000)
})

test('export pour le fournisseur', () => {
  const noms = new Map([['j1', 'Léa M.'], ['j2', 'Inès D.']])
  expect(toCsvCommandes(articles, cmds, noms).split('\n')).toEqual([
    'Joueuse;Article;Taille;Quantité;Flocage;Prix',
    'Inès D.;Survêtement;M;2;;90,00',
    'Léa M.;Survêtement;M;1;LÉA 9;45,00',
    'Léa M.;Sweat;S;1;;30,00',
  ])
})
