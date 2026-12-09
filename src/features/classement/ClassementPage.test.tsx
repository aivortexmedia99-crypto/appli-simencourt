import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { ClassementPage } from './ClassementPage'
import * as api from './api'

vi.mock('./api', () => ({ getCompetition: vi.fn(), getClassement: vi.fn(), listMatches: vi.fn(), saveScore: vi.fn() }))

const row = (rang: number, name: string, pts: number, is_us = false) =>
  ({ rang, team_id: name, name, is_us, forfait_general: false, pts, j: 5, g: 1, n: 1, p: 3, bp: 0, bc: 0, diff: -2 })

beforeEach(() => {
  vi.mocked(api.getCompetition).mockResolvedValue({ id: 'c1', name: 'FEMININES SENIORS A 8', poule: 'C', fff_url: null, base_date: '2026-12-09' })
  vi.mocked(api.getClassement).mockResolvedValue([row(1, 'BONNIERES HOUVIN AS', 13), row(6, 'SFFC', 2, true)])
  vi.mocked(api.listMatches).mockResolvedValue([
    { id: 'm1', journee: 11, starts_at: '2026-12-13T09:00:00Z', home: 'HAILLICOURT ES', away: 'SFFC', home_score: null, away_score: null, forfait: null },
    { id: 'm0', journee: 6, starts_at: '2026-11-15T09:00:00Z', home: 'SFFC', away: 'BARLIN AS', home_score: 2, away_score: 2, forfait: null },
  ])
})

test('classement avec notre équipe mise en avant et le titre de la poule', async () => {
  render(withSession(<ClassementPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('FEMININES SENIORS A 8 · Poule C')).toBeInTheDocument()
  const us = screen.getByText('SFFC', { selector: 'td *, td' }).closest('tr')!
  expect(us).toHaveAttribute('data-us', 'true')
  expect(within(us).getByText('2')).toBeInTheDocument()
  expect(screen.getByText(/classement FFF du 9 déc/)).toBeInTheDocument()
})

test('matchs à venir et résultats', async () => {
  render(withSession(<ClassementPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('2 - 2')).toBeInTheDocument()
  expect(screen.getByText('dim. 13 déc. · 10:00')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Saisir le score/ })).not.toBeInTheDocument()
})

test('un dirigeant saisit un score', async () => {
  vi.mocked(api.saveScore).mockResolvedValue(undefined)
  render(withSession(<ClassementPage />, { member: memberOf('coach') }))
  await userEvent.click(await screen.findByRole('button', { name: 'Saisir le score HAILLICOURT ES - SFFC' }))
  await userEvent.type(screen.getByLabelText('Buts HAILLICOURT ES'), '1')
  await userEvent.type(screen.getByLabelText('Buts SFFC'), '3')
  await userEvent.click(screen.getByRole('button', { name: 'Valider le score' }))
  expect(api.saveScore).toHaveBeenCalledWith('m1', 1, 3, null)
  expect(api.getClassement).toHaveBeenCalledTimes(2)
})

test('aucun championnat configuré', async () => {
  vi.mocked(api.getCompetition).mockResolvedValue(null)
  render(withSession(<ClassementPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText("Le championnat n'est pas encore configuré.")).toBeInTheDocument()
})

test('match reporté sans date : « Date à fixer »', async () => {
  vi.mocked(api.listMatches).mockResolvedValue([
    { id: 'r1', journee: null, starts_at: null, home: 'SFFC', away: 'HESDIGNEUL US', home_score: null, away_score: null, forfait: null },
  ])
  render(withSession(<ClassementPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('Date à fixer')).toBeInTheDocument()
})

test('longues listes repliées : 6 matchs puis « Voir tout »', async () => {
  vi.mocked(api.listMatches).mockResolvedValue(Array.from({ length: 9 }, (_, i) => (
    { id: 'p' + i, journee: i, starts_at: `2026-10-0${i + 1}T09:00:00Z`, home: 'SFFC', away: 'X' + i, home_score: 1, away_score: 0, forfait: null })))
  render(withSession(<ClassementPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('X8')).toBeInTheDocument()
  expect(screen.queryByText('X0')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /Voir les 9 résultats/ }))
  expect(screen.getByText('X0')).toBeInTheDocument()
})
