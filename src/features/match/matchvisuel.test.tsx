import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Frise, positionsFrise } from './Frise'
import { Celebration, nouveauxButs } from './Celebration'
import { ScoreGeant } from './ScoreGeant'
import type { Action } from './logic'

const a = (id: string, minute: number, side: 'nous' | 'adverse', kind: Action['kind'], member_id: string | null = null): Action =>
  ({ id, event_id: 'e', side, kind, minute, member_id, assist_member_id: null, member_out_id: null, opp_number: null, opp_name: null, created_at: '' })

test('positions sur la frise, de 0 à la durée du match', () => {
  expect(positionsFrise([a('1', 20, 'nous', 'but'), a('2', 80, 'adverse', 'jaune'), a('3', 95, 'nous', 'but')], 80).map((p) => p.pct)).toEqual([25, 100, 100])
})

test('frise du match lisible', () => {
  render(<Frise actions={[a('1', 20, 'nous', 'but', 'lea'), a('2', 40, 'adverse', 'but')]} duree={80} nom={(id) => (id === 'lea' ? 'Léa' : '?')} adversaire="Barlin AS" />)
  expect(screen.getByRole('img', { name: 'Frise du match : 20e but de Léa, 40e but de Barlin AS' })).toBeInTheDocument()
})

test('détecte seulement les nouveaux buts de Simencourt', () => {
  const avant = [a('1', 10, 'nous', 'but')]
  expect(nouveauxButs(avant, [...avant, a('2', 30, 'adverse', 'but'), a('3', 35, 'nous', 'but', 'lea')]).map((x) => x.id)).toEqual(['3'])
})

test('célébration : bannière et vibration quand Simencourt marque', () => {
  vi.useFakeTimers()
  const vibrate = vi.fn(); Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
  const { rerender } = render(<Celebration actions={[]} nom={() => 'Léa'} />)
  rerender(<Celebration actions={[a('9', 12, 'nous', 'but', 'lea')]} nom={() => 'Léa'} />)
  expect(screen.getByText('BUT !')).toBeInTheDocument()
  expect(screen.getByText('Léa · 12e')).toBeInTheDocument()
  expect(vibrate).toHaveBeenCalled()
  act(() => { vi.advanceTimersByTime(4000) })
  expect(screen.queryByText('BUT !')).not.toBeInTheDocument()
  vi.useRealTimers()
})

test('pas de célébration au premier affichage (buts déjà là)', () => {
  render(<Celebration actions={[a('9', 12, 'nous', 'but', 'lea')]} nom={() => 'Léa'} />)
  expect(screen.queryByText('BUT !')).not.toBeInTheDocument()
})

test('écran plein écran : gros score lisible et fermeture', async () => {
  const fermer = vi.fn()
  render(<ScoreGeant nous={2} adverse={1} adversaire="Barlin AS" statut="2e mi-temps · 63'" onFermer={fermer} />)
  expect(screen.getByRole('dialog', { name: 'Score en grand' })).toBeInTheDocument()
  expect(screen.getByLabelText('Simencourt 2, Barlin AS 1')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Quitter le plein écran' }))
  expect(fermer).toHaveBeenCalled()
})
