import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SerieForm } from './SerieForm'
import * as api from './api'

vi.mock('./api', () => ({ saveEvents: vi.fn(async (l: unknown[]) => l.length) }))

test('crée une série d’entraînements le mercredi et le vendredi', async () => {
  const onDone = vi.fn()
  render(<SerieForm teamId="team-1" onDone={onDone} onCancel={vi.fn()} />)
  await userEvent.click(screen.getByRole('checkbox', { name: 'Mercredi' }))
  await userEvent.click(screen.getByRole('checkbox', { name: 'Vendredi' }))
  await userEvent.type(screen.getByLabelText('Du'), '2026-12-09')
  await userEvent.type(screen.getByLabelText('Au'), '2026-12-18')
  await userEvent.clear(screen.getByLabelText('Début'))
  await userEvent.type(screen.getByLabelText('Début'), '19:00')
  await userEvent.clear(screen.getByLabelText('Fin'))
  await userEvent.type(screen.getByLabelText('Fin'), '20:30')
  expect(screen.getByText('4 séances')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Créer les 4 séances' }))
  const list = vi.mocked(api.saveEvents).mock.calls[0][0]
  expect(list).toHaveLength(4)
  expect(list[0]).toMatchObject({ team_id: 'team-1', kind: 'entrainement', starts_at: '2026-12-09T18:00:00.000Z', ends_at: '2026-12-09T19:30:00.000Z' })
  expect(list[0].location).toContain('Simencourt')
  expect(onDone).toHaveBeenCalled()
})
