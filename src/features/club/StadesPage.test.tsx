import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { StadesPage } from './StadesPage'
import { STADES } from '../../lib/stades'

test('tous les stades de la poule avec un lien d’itinéraire', () => {
  render(<MemoryRouter><StadesPage /></MemoryRouter>)
  expect(screen.getAllByRole('link', { name: /Itinéraire/ })).toHaveLength(STADES.length)
  expect(screen.getByText('Stade Raymond Derancy')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Itinéraire vers Barlin AS/ }).getAttribute('href')).toContain('Barlin')
})
