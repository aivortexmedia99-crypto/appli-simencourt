import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { withSession, memberOf } from '../../test/session'
import { decompte, CompteARebours } from './CompteARebours'
import { ActionsRapides } from './ActionsRapides'
import { TirerPourActualiser } from './TirerPourActualiser'

test('décompte jusqu’au coup d’envoi', () => {
  expect(decompte(3 * 86400000 + 5 * 3600000 + 7 * 60000 + 30000)).toEqual({ j: 3, h: 5, m: 7, s: 30 })
  expect(decompte(-1000)).toEqual({ j: 0, h: 0, m: 0, s: 0 })
})

test('compte à rebours affiché, à la seconde le jour du match', () => {
  vi.useFakeTimers({ now: new Date('2026-12-13T08:00:00Z') })
  render(<CompteARebours startsAt="2026-12-13T09:30:00Z" />)
  expect(screen.getByLabelText('Coup d’envoi dans 0 jour 1 h 30 min')).toBeInTheDocument()
  expect(screen.getByText('00')).toBeInTheDocument()
  act(() => { vi.advanceTimersByTime(1000) })
  expect(screen.getByText('59')).toBeInTheDocument()
  vi.useRealTimers()
})

test('le coach a un bouton + avec les créations rapides', async () => {
  render(withSession(<ActionsRapides />, { member: memberOf('coach') }))
  await userEvent.click(screen.getByRole('button', { name: 'Créer' }))
  expect(screen.getByRole('link', { name: /Événement/ })).toHaveAttribute('href', '/calendrier?nouveau=1')
  expect(screen.getByRole('link', { name: /Annonce/ })).toHaveAttribute('href', '/messages/annonces')
  expect(screen.getByRole('link', { name: /Sondage/ })).toHaveAttribute('href', '/sondages?nouveau=1')
  expect(screen.getByRole('link', { name: /Match à fixer/ })).toHaveAttribute('href', '/sondages?match=1')
})

test('pas de bouton + pour une joueuse', () => {
  render(withSession(<ActionsRapides />, { member: memberOf('joueuse') }))
  expect(screen.queryByRole('button', { name: 'Créer' })).not.toBeInTheDocument()
})

test('tirer vers le bas recharge la page', () => {
  let montages = 0
  function Page() { montages++; return <p>contenu</p> }
  render(<MemoryRouter><TirerPourActualiser><Page /></TirerPourActualiser></MemoryRouter>)
  const avant = montages
  const zone = screen.getByText('contenu').parentElement!.parentElement!
  fireEvent.touchStart(zone, { touches: [{ clientY: 100 }] })
  fireEvent.touchMove(zone, { touches: [{ clientY: 260 }] })
  expect(screen.getByText('Relâche pour actualiser')).toBeInTheDocument()
  fireEvent.touchEnd(zone)
  expect(montages).toBeGreaterThan(avant)
})
