import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { TachesPanel } from './TachesPanel'
import * as api from './api'

vi.mock('./api', () => ({ listTasks: vi.fn(), addTask: vi.fn(), assignTask: vi.fn(), takeTask: vi.fn(), deleteTask: vi.fn(), taskCounts: vi.fn(), listAssignables: vi.fn() }))

beforeEach(() => {
  vi.mocked(api.listTasks).mockResolvedValue([
    { id: 't1', label: 'Maillots', member_id: null, done: false },
    { id: 't2', label: 'Goûter', member_id: 'm-coach', done: false },
  ])
  vi.mocked(api.listAssignables).mockResolvedValue([{ id: 'lea', display_name: 'Léa' }, { id: 'zoe', display_name: 'Zoé' }, { id: 'm-coach', display_name: 'Coach' }])
  vi.mocked(api.taskCounts).mockResolvedValue(new Map([['lea', 3], ['zoe', 0], ['m-coach', 1]]))
})

test('une joueuse se porte volontaire sur une tâche libre', async () => {
  render(withSession(<TachesPanel eventId="e1" />, { member: memberOf('joueuse') }))
  await userEvent.click(await screen.findByRole('button', { name: "Je m'en charge : Maillots" }))
  expect(api.takeTask).toHaveBeenCalledWith('t1')
  expect(screen.getByText('Coach')).toBeInTheDocument()
})

test('le coach ajoute une tâche depuis les modèles et la confie (moins chargées en premier)', async () => {
  render(withSession(<TachesPanel eventId="e1" />, { member: memberOf('coach') }))
  await userEvent.click(await screen.findByRole('button', { name: '+ Buvette' }))
  expect(api.addTask).toHaveBeenCalledWith('e1', 'Buvette')
  const select = screen.getByLabelText('Confier Maillots')
  expect((select as HTMLSelectElement).options[1].textContent).toBe('Zoé (0)')
  await userEvent.selectOptions(select, 'zoe')
  expect(api.assignTask).toHaveBeenCalledWith('t1', 'zoe')
})
