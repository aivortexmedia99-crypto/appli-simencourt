import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { SeancePanel } from './SeancePanel'
import * as api from './api'

const rondo = { id: 'x1', titre: 'Rondo 5c2', categorie: 'technique', duree_min: 15, description: 'Conservation à une touche', materiel: '5 plots' }
const match = { id: 'x2', titre: 'Match à thème', categorie: 'jeu', duree_min: 30, description: null, materiel: null }
vi.mock('./api', async (orig) => ({
  ...(await orig<typeof import('./api')>()),
  listExercices: vi.fn(async () => [rondo, match]),
  getSeance: vi.fn(async () => [rondo]),
  ajouterASeance: vi.fn(async () => {}), retirerDeSeance: vi.fn(async () => {}),
}))

test('la joueuse voit la séance du jour et sa durée', async () => {
  render(withSession(<SeancePanel eventId="e1" />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('Rondo 5c2')).toBeInTheDocument()
  expect(screen.getByText('15 min au total')).toBeInTheDocument()
  expect(screen.queryByLabelText('Ajouter un exercice')).not.toBeInTheDocument()
})

test('le coach compose la séance depuis sa bibliothèque', async () => {
  render(withSession(<SeancePanel eventId="e1" />, { member: memberOf('coach') }))
  await userEvent.selectOptions(await screen.findByLabelText('Ajouter un exercice'), 'x2')
  expect(api.ajouterASeance).toHaveBeenCalledWith('e1', 'x2', 2)
})
