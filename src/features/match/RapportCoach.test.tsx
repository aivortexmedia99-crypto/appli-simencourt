import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RapportCoach } from './RapportCoach'
import * as api from './rapport'

vi.mock('./rapport', () => ({ getRapport: vi.fn(async () => ({ points_forts: 'Pressing haut', a_travailler: '', notes: '' })), saveRapport: vi.fn(async () => {}) }))

test('le coach complète son rapport privé', async () => {
  render(<RapportCoach eventId="e1" />)
  await userEvent.click(await screen.findByRole('button', { name: /Rapport du coach/ }))
  expect(screen.getByLabelText('Points forts')).toHaveValue('Pressing haut')
  await userEvent.type(screen.getByLabelText('À travailler'), 'Relances courtes')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer le rapport' }))
  expect(api.saveRapport).toHaveBeenCalledWith('e1', { points_forts: 'Pressing haut', a_travailler: 'Relances courtes', notes: '' })
  expect(await screen.findByText('Rapport enregistré ✅')).toBeInTheDocument()
})
