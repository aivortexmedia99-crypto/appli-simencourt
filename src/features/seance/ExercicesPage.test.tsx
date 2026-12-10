import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { ExercicesPage } from './ExercicesPage'
import * as api from './api'

vi.mock('./api', async (orig) => ({ ...(await orig<typeof import('./api')>()), listExercices: vi.fn(async () => []), addExercices: vi.fn(async () => {}), deleteExercice: vi.fn(async () => {}) }))

test('bibliothèque vide : on démarre avec les exercices de base', async () => {
  render(withSession(<ExercicesPage />, { member: memberOf('coach') }))
  await userEvent.click(await screen.findByRole('button', { name: 'Ajouter les exercices de base' }))
  expect(vi.mocked(api.addExercices).mock.calls[0][1].length).toBeGreaterThanOrEqual(8)
})

test('le coach crée son exercice', async () => {
  render(withSession(<ExercicesPage />, { member: memberOf('coach') }))
  await userEvent.type(await screen.findByLabelText('Titre'), 'Finition en 1 contre 1')
  await userEvent.selectOptions(screen.getByLabelText('Type'), 'technique')
  await userEvent.clear(screen.getByLabelText('Durée (min)'))
  await userEvent.type(screen.getByLabelText('Durée (min)'), '20')
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter l’exercice' }))
  expect(api.addExercices).toHaveBeenCalledWith('team-1', [{ titre: 'Finition en 1 contre 1', categorie: 'technique', duree_min: 20, description: null, materiel: null }])
})
