import { mvpTextes } from './affiches'

test('textes de l’affiche joueuse de la semaine', () => {
  expect(mvpTextes({ nom: 'Léa Martin', numero: 9, poste: 'Attaquante', buts: 2, passes: 1, votes: 7, opponent: 'Barlin AS' })).toEqual({
    titre: 'JOUEUSE DE LA SEMAINE', prenom: 'LÉA', nom: 'MARTIN', badge: '9', ligne: 'ATTAQUANTE', stats: ['2 BUTS', '1 PASSE'], pied: 'vs Barlin AS · 7 votes de l’équipe',
  })
  expect(mvpTextes({ nom: 'Inès', numero: null, poste: null, buts: 0, passes: 0, votes: 1, opponent: null }).stats).toEqual([])
})
