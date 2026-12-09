import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EvenementForm } from './EvenementForm'
import * as api from './api'

vi.mock('./api', () => ({ saveEvent: vi.fn(async (e: object) => ({ id: 'new', ...e })) }))

const setup = () => render(<EvenementForm teamId="team-1" onSaved={vi.fn()} onCancel={vi.fn()} />)

test('Match affiche les champs du match, Entraînement les cache', async () => {
  setup()
  expect(screen.getByLabelText('Adversaire')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'À 8' })).toBeInTheDocument()
  expect(screen.getByLabelText('Heure de rendez-vous')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Entraînement' }))
  expect(screen.queryByLabelText('Adversaire')).not.toBeInTheDocument()
  expect(screen.queryByLabelText('Compétition')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'À 8' })).not.toBeInTheDocument()
})

test('sans date : message', async () => {
  setup()
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(screen.getByText("Indique la date et l'heure")).toBeInTheDocument()
  expect(api.saveEvent).not.toHaveBeenCalled()
})

test('enregistre un match en heure de Paris avec lien de carte', async () => {
  setup()
  await userEvent.type(screen.getByLabelText('Adversaire'), 'Labourse RC')
  await userEvent.click(screen.getByRole('button', { name: 'Extérieur' }))
  await userEvent.type(screen.getByLabelText('Date'), '2026-12-13')
  await userEvent.type(screen.getByLabelText("Heure du coup d'envoi"), '11:00')
  await userEvent.type(screen.getByLabelText('Heure de rendez-vous'), '09:45')
  await userEvent.type(screen.getByLabelText('Lieu'), 'Stade de Labourse')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(api.saveEvent).toHaveBeenCalledWith(expect.objectContaining({
    team_id: 'team-1', kind: 'match', opponent: 'Labourse RC', is_home: false, competition: 'championnat', format: 'a11',
    starts_at: '2026-12-13T10:00:00.000Z', meet_at: '2026-12-13T08:45:00.000Z',
    location: 'Stade de Labourse', maps_url: 'https://www.google.com/maps/search/?api=1&query=Stade%20de%20Labourse',
  }))
})

test('lieu rempli tout seul avec le stade de l’adversaire ou le nôtre', async () => {
  render(<EvenementForm teamId="team-1" onSaved={vi.fn()} onCancel={vi.fn()} />)
  await userEvent.type(screen.getByLabelText('Adversaire'), 'Barlin AS')
  await userEvent.click(screen.getByRole('button', { name: 'Extérieur' }))
  expect(screen.getByLabelText('Lieu')).toHaveValue('Stade Raymond Derancy, rue de Versailles, 62620 Barlin')
  await userEvent.click(screen.getByRole('button', { name: 'Domicile' }))
  expect(screen.getByLabelText('Lieu')).toHaveValue('Terrain de Simencourt, rue de Gouy, 62123 Simencourt')
  await userEvent.clear(screen.getByLabelText('Lieu'))
  await userEvent.type(screen.getByLabelText('Lieu'), 'Salle des sports')
  await userEvent.click(screen.getByRole('button', { name: 'Extérieur' }))
  expect(screen.getByLabelText('Lieu')).toHaveValue('Salle des sports')
})

test('entraînement avec heure de fin', async () => {
  setup()
  await userEvent.click(screen.getByRole('button', { name: 'Entraînement' }))
  await userEvent.type(screen.getByLabelText('Date'), '2026-12-11')
  await userEvent.type(screen.getByLabelText('Heure'), '19:00')
  await userEvent.type(screen.getByLabelText('Heure de fin'), '20:30')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(api.saveEvent).toHaveBeenCalledWith(expect.objectContaining({ starts_at: '2026-12-11T18:00:00.000Z', ends_at: '2026-12-11T19:30:00.000Z' }))
})

test('heure de fin avant le début refusée', async () => {
  setup()
  await userEvent.click(screen.getByRole('button', { name: 'Entraînement' }))
  await userEvent.type(screen.getByLabelText('Date'), '2026-12-11')
  await userEvent.type(screen.getByLabelText('Heure'), '19:00')
  await userEvent.type(screen.getByLabelText('Heure de fin'), '18:00')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(screen.getByText("L'heure de fin doit être après le début")).toBeInTheDocument()
})
