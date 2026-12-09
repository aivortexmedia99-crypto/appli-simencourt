import { render, screen } from '@testing-library/react'
import { EvolutionChart } from './EvolutionChart'

test('courbe du rang avec résumé lisible', () => {
  render(<EvolutionChart points={[{ date: '2026-09-13', rang: 4, pts: 1 }, { date: '2026-10-11', rang: 6, pts: 2 }]} equipes={9} />)
  expect(screen.getByRole('img', { name: 'Évolution du classement : 4e le 13/09, 6e le 11/10' })).toBeInTheDocument()
})

test('rien à tracer avec moins de 2 journées', () => {
  const { container } = render(<EvolutionChart points={[{ date: '2026-09-13', rang: 4, pts: 1 }]} equipes={9} />)
  expect(container).toBeEmptyDOMElement()
})
