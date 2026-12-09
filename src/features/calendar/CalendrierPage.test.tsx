import { render, screen, within } from '@testing-library/react'
import { withSession, memberOf } from '../../test/session'
import { makeEvent } from '../../test/fixtures'
import { CalendrierPage } from './CalendrierPage'
import * as api from './api'

vi.mock('./api', () => ({ listUpcoming: vi.fn(), saveEvent: vi.fn() }))

beforeEach(() => {
  vi.mocked(api.listUpcoming).mockResolvedValue([
    makeEvent({ id: 'b', kind: 'entrainement', opponent: null, is_home: null, competition: null, starts_at: '2026-12-16T18:30:00Z' }),
    makeEvent({ id: 'a' }),
  ])
})

test('liste triée par date, carte de match lisible', async () => {
  render(withSession(<CalendrierPage />, { member: memberOf('joueuse') }))
  const cards = await screen.findAllByRole('listitem')
  expect(within(cards[0]).getByText('vs Labourse RC · Ext.')).toBeInTheDocument()
  expect(within(cards[0]).getByText('dim. 13 déc. · 11:00')).toBeInTheDocument()
  expect(within(cards[1]).getByText('Entraînement')).toBeInTheDocument()
  expect(api.listUpcoming).toHaveBeenCalledWith('team-1')
})

test('bouton Ajouter pour le coach seulement', async () => {
  const { unmount } = render(withSession(<CalendrierPage />, { member: memberOf('coach') }))
  expect(await screen.findByRole('button', { name: '+ Ajouter' })).toBeInTheDocument()
  unmount()
  render(withSession(<CalendrierPage />, { member: memberOf('joueuse') }))
  await screen.findAllByRole('listitem')
  expect(screen.queryByRole('button', { name: '+ Ajouter' })).not.toBeInTheDocument()
})
