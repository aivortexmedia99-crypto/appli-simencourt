import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { MaterielPage } from './MaterielPage'
import * as api from './api'

vi.mock('../members/api', () => ({ listMembers: vi.fn(async () => [{ id: 'm-joueuse', role: 'joueuse', display_name: 'Léa M.' }, { id: 'j2', role: 'joueuse', display_name: 'Inès D.' }]) }))
vi.mock('./api', () => ({
  listMateriel: vi.fn(async () => [
    { id: 'x1', nom: 'Jeu de maillots domicile', categorie: 'maillots', detenteur: 'm-joueuse', depuis: '2026-12-01', note: null },
    { id: 'x2', nom: 'Trousse de soins', categorie: 'soins', detenteur: null, depuis: '2026-11-01', note: null },
  ]),
  addMateriel: vi.fn(async () => {}), preter: vi.fn(async () => {}), deleteMateriel: vi.fn(async () => {}),
}))

test('la joueuse voit ce qu’elle a chez elle', async () => {
  render(withSession(<MaterielPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByRole('heading', { name: 'Chez toi' })).toBeInTheDocument()
  expect(screen.getByText('Jeu de maillots domicile')).toBeInTheDocument()
  expect(screen.queryByLabelText(/Qui a/)).not.toBeInTheDocument()
})

test('le coach prête et ajoute du matériel', async () => {
  render(withSession(<MaterielPage />, { member: memberOf('coach') }))
  await userEvent.selectOptions(await screen.findByLabelText('Qui a : Trousse de soins'), 'j2')
  expect(api.preter).toHaveBeenCalledWith('x2', 'j2')
  await userEvent.type(screen.getByLabelText('Nom du matériel'), '10 chasubles')
  await userEvent.selectOptions(screen.getByLabelText('Type'), 'chasubles')
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }))
  expect(api.addMateriel).toHaveBeenCalledWith({ team_id: 'team-1', nom: '10 chasubles', categorie: 'chasubles' })
})
