import { render, screen } from '@testing-library/react'
import { withSession, memberOf } from '../../test/session'
import { makeEvent } from '../../test/fixtures'
import { AccueilPage } from './AccueilPage'
import * as cal from '../calendar/api'

vi.mock('../calendar/api', () => ({ listUpcoming: vi.fn() }))
vi.mock('../convocations/ConvocationPanel', () => ({ ConvocationPanel: (p: { compact?: boolean }) => <div>PANEL {p.compact ? 'compact' : ''}</div> }))
vi.mock('../invites/InvitesPanel', () => ({ InvitesPanel: () => <div>INVITES</div> }))

test('prochain événement, réponse compacte et emplacement classement', async () => {
  vi.mocked(cal.listUpcoming).mockResolvedValue([makeEvent()])
  render(withSession(<AccueilPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('vs Labourse RC · Ext.')).toBeInTheDocument()
  expect(screen.getByText('PANEL compact')).toBeInTheDocument()
  expect(screen.getByText('Classement')).toBeInTheDocument()
})

test('aucun événement', async () => {
  vi.mocked(cal.listUpcoming).mockResolvedValue([])
  render(withSession(<AccueilPage />, { member: memberOf('coach') }))
  expect(await screen.findByText("Rien de prévu pour l'instant.")).toBeInTheDocument()
})
