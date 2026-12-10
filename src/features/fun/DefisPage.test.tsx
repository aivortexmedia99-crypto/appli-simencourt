import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { DefisPage } from './DefisPage'
import * as api from './api'

vi.mock('./api', () => ({
  listDefis: vi.fn(async () => [{ id: 'd1', titre: '30 buts cette saison', type: 'buts', objectif: 30, valeur: 0 }]),
  scoresSaison: vi.fn(async () => [{ nous: 3, eux: 0 }, { nous: 3, eux: 1 }]),
  addDefi: vi.fn(async () => {}), deleteDefi: vi.fn(async () => {}), setValeur: vi.fn(async () => {}),
  classementPronos: vi.fn(async () => [{ nom: 'Léa', points: 7, exacts: 2, pronos: 4 }]),
}))

test('défis avec progression et classement des pronos', async () => {
  render(withSession(<DefisPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('30 buts cette saison')).toBeInTheDocument()
  expect(screen.getByText('6 / 30')).toBeInTheDocument()
  expect(screen.getByText('Léa')).toBeInTheDocument()
  expect(screen.getByText('7 pts')).toBeInTheDocument()
})

test('le coach lance un défi', async () => {
  render(withSession(<DefisPage />, { member: memberOf('coach') }))
  await userEvent.type(await screen.findByLabelText('Défi'), '5 victoires')
  await userEvent.selectOptions(screen.getByLabelText('Mesuré par'), 'victoires')
  await userEvent.clear(screen.getByLabelText('Objectif'))
  await userEvent.type(screen.getByLabelText('Objectif'), '5')
  await userEvent.click(screen.getByRole('button', { name: 'Lancer le défi' }))
  expect(api.addDefi).toHaveBeenCalledWith('team-1', { titre: '5 victoires', type: 'victoires', objectif: 5 })
})

test('sans pronostic encore, la page s’affiche quand même', async () => {
  vi.mocked(api.classementPronos).mockResolvedValueOnce(null as any)
  render(withSession(<DefisPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText(/Le classement démarre/)).toBeInTheDocument()
})
