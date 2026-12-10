import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Lectures } from './Lectures'
import * as api from './lectures'

vi.mock('./lectures', () => ({
  listLectures: vi.fn(async () => [{ member_id: 'a', display_name: 'Inès', lu: false }, { member_id: 'b', display_name: 'Léa', lu: true }]),
  relancerLecture: vi.fn(async () => 1),
}))

test('le coach voit qui a lu l’annonce et relance les autres', async () => {
  render(<Lectures messageId="m1" />)
  await userEvent.click(screen.getByRole('button', { name: 'Voir qui a lu' }))
  expect(await screen.findByText('Lu par 1 / 2')).toBeInTheDocument()
  expect(screen.getByText('Pas encore lu : Inès')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Relancer' }))
  expect(api.relancerLecture).toHaveBeenCalledWith('m1')
  expect(await screen.findByText('Relance envoyée à 1 personne ✅')).toBeInTheDocument()
})
