import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { AppRoutes } from './App'

test('renders club name on /connexion', () => {
  render(<MemoryRouter initialEntries={['/connexion']}><AppRoutes /></MemoryRouter>)
  expect(screen.getByText('Simencourt Féminin FC')).toBeInTheDocument()
})
