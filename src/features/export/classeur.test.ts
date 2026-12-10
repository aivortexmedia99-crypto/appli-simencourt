import { classeurSaison } from './classeur'

test('classeur de la saison : une feuille par sujet, montants en euros', () => {
  const c = classeurSaison({
    joueuses: [{ id: 'l', nom: 'Léa', matchs: 5, minutes: 400, buts: 3, passes: 2, jaunes: 1, rouges: 0, mvp: 1, presence: 80 }],
    assiduite: [{ id: 'l', nom: 'Léa', presences: 9, seances: 10, taux: 90 }],
    matchs: [{ date: '2026-09-13', domicile: 'SFFC', exterieur: 'BARLIN AS', score: '2 - 0' }],
    cotisations: [{ member_id: 'l', display_name: 'Léa', paye_cents: 6000, reste_cents: 2000 }],
    finances: [{ id: 'f', jour: '2026-12-01', libelle: 'Buvette', categorie: 'buvette', sens: 'recette', montant_cents: 12050 }],
  })
  expect(c.map((s) => s.sheet)).toEqual(['Joueuses', 'Assiduité', 'Matchs', 'Cotisations', 'Trésorerie'])
  const j = c[0].data
  expect(j[0].map((x) => x.value)).toEqual(['Joueuse', 'Matchs', 'Minutes', 'Buts', 'Passes', 'Jaunes', 'Rouges', 'Joueuse du match', 'Présence aux convocations (%)'])
  expect(j[1].map((x) => x.value)).toEqual(['Léa', 5, 400, 3, 2, 1, 0, 1, 80])
  expect(c[3].data[1].map((x) => x.value)).toEqual(['Léa', 60, 20])
  expect(c[4].data[1].map((x) => x.value)).toEqual(['01/12/2026', 'Buvette', 'Buvette', 120.5, null])
})

test('sans trésorerie (pas au bureau), pas de feuille trésorerie', () => {
  const c = classeurSaison({ joueuses: [], assiduite: [], matchs: [], cotisations: [], finances: null })
  expect(c.map((s) => s.sheet)).toEqual(['Joueuses', 'Assiduité', 'Matchs', 'Cotisations'])
})
