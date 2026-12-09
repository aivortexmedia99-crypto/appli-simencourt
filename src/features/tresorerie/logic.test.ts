import { totaux, toCsv } from './logic'

const l = (sens: 'recette' | 'depense', montant_cents: number, categorie = 'autre', libelle = 'x', jour = '2026-12-01') =>
  ({ id: libelle, jour, libelle, categorie, sens, montant_cents })

test('totaux avec les cotisations encaissées', () => {
  const t = totaux([l('recette', 12000, 'buvette'), l('depense', 4500, 'equipement'), l('depense', 500, 'equipement')], 27000)
  expect(t).toEqual({ recettes: 39000, depenses: 5000, solde: 34000, parCategorie: [['cotisations', 27000], ['buvette', 12000], ['equipement', -5000]] })
})

test('export tableur (séparateur ; et virgule décimale)', () => {
  const csv = toCsv([l('recette', 12050, 'buvette', 'Buvette; match', '2026-12-01'), l('depense', 4500, 'equipement', 'Ballons', '2026-12-02')])
  expect(csv.split('\n')).toEqual(['Date;Libellé;Catégorie;Recette;Dépense', '01/12/2026;"Buvette; match";Buvette;120,50;', '02/12/2026;Ballons;Équipement;;45,00'])
})
