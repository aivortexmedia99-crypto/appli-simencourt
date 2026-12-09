import { render, screen } from '@testing-library/react'
import { withSession, memberOf } from '../../test/session'
import { makeEvent } from '../../test/fixtures'
import { AccueilPage } from './AccueilPage'
import * as cal from '../calendar/api'

vi.mock('../calendar/api', () => ({ listUpcoming: vi.fn() }))
vi.mock('../convocations/ConvocationPanel', () => ({ ConvocationPanel: (p: { compact?: boolean }) => <div>PANEL {p.compact ? 'compact' : ''}</div> }))
vi.mock('../classement/api', () => ({
  getCompetition: vi.fn(async () => ({ id: 'c1', name: 'FEMININES SENIORS A 8', poule: 'C', fff_url: null, base_date: null })),
  getClassement: vi.fn(async () => [
    { rang: 1, name: 'A', is_us: false, pts: 13 }, { rang: 6, name: 'SFFC', is_us: true, pts: 2 }, { rang: 9, name: 'Z', is_us: false, pts: 0 }]),
}))
vi.mock('../messages/api', () => ({ listMessages: vi.fn(async () => [{ id: 'a1', body: 'Entraînement annulé ce soir', created_at: '2026-12-09T17:00:00Z', reactions: [] }]) }))
vi.mock('../invites/InvitesPanel', () => ({ InvitesPanel: () => <div>INVITES</div> }))

test('prochain événement, réponse compacte et emplacement classement', async () => {
  vi.mocked(cal.listUpcoming).mockResolvedValue([makeEvent()])
  render(withSession(<AccueilPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('vs Labourse RC · Ext.')).toBeInTheDocument()
  expect(screen.getByText('PANEL compact')).toBeInTheDocument()
  expect(screen.getByText('Classement')).toBeInTheDocument()
  expect(await screen.findByText('6e sur 3 · 2 pts')).toBeInTheDocument()
  expect(await screen.findByText('Entraînement annulé ce soir')).toBeInTheDocument()
})

test('aucun événement', async () => {
  vi.mocked(cal.listUpcoming).mockResolvedValue([])
  render(withSession(<AccueilPage />, { member: memberOf('coach') }))
  expect(await screen.findByText("Rien de prévu pour l'instant.")).toBeInTheDocument()
})
