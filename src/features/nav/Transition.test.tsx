import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Link, RouterProvider, useNavigate } from 'react-router'
import { Transition } from './Transition'

function Retour() { const n = useNavigate(); return <button onClick={() => n(-1)}>retour</button> }
test('glisse vers la gauche en avançant, vers la droite en revenant', async () => {
  const r = createMemoryRouter([
    { path: '/', element: <Transition><Link to="/b">aller</Link></Transition> },
    { path: '/b', element: <Transition><Retour /></Transition> },
  ])
  render(<RouterProvider router={r} />)
  await userEvent.click(screen.getByText('aller'))
  expect(screen.getByText('retour').closest('[data-transition]')).toHaveAttribute('data-transition', 'avance')
  await userEvent.click(screen.getByText('retour'))
  expect(screen.getByText('aller').closest('[data-transition]')).toHaveAttribute('data-transition', 'retour')
})
