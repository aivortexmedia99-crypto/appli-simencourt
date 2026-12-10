import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Apparence } from './Apparence'

test('passer en mode clair', async () => {
  localStorage.clear()
  render(<Apparence />)
  expect(screen.getByRole('radio', { name: /Sombre/ })).toHaveAttribute('aria-checked', 'true')
  await userEvent.click(screen.getByRole('radio', { name: /Clair/ }))
  expect(document.documentElement.classList.contains('clair')).toBe(true)
  expect(screen.getByRole('radio', { name: /Clair/ })).toHaveAttribute('aria-checked', 'true')
})
