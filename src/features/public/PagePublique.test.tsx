import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router'
import { PagePublique } from './PagePublique'
import * as api from './api'

vi.mock('./api', () => ({ getPagePublique: vi.fn() }))

const page = {
  equipe: 'Simencourt Féminin FC', poule: 'FEMININES SENIORS A 8 · Poule C',
  prochain: { opponent: 'Haillicourt ES', is_home: false, starts_at: '2026-12-13T09:00:00Z', location: 'Stade municipal, rue Léon Blum, 62940 Haillicourt', competition: 'championnat' },
  a_venir: [{ opponent: 'Haillicourt ES', is_home: false, starts_at: '2026-12-13T09:00:00Z', location: 'x' }, { opponent: 'Barlin AS', is_home: true, starts_at: '2027-01-17T09:00:00Z', location: 'y' }],
  resultats: [{ starts_at: '2026-10-11T08:00:00Z', home: 'VERDREL AEP', away: 'SFFC', home_score: 1, away_score: 1 }],
  classement: [{ rang: 1, name: 'BONNIERES HOUVIN AS', is_us: false, pts: 13, j: 5, diff: 13 }, { rang: 6, name: 'SFFC', is_us: true, pts: 2, j: 4, diff: -5 }],
}
const show = () => render(<MemoryRouter initialEntries={['/club/simencourt']}><Routes><Route path="/club/:slug" element={<PagePublique />} /></Routes></MemoryRouter>)

test('page supporters : prochain match, résultats et classement sans compte', async () => {
  vi.mocked(api.getPagePublique).mockResolvedValue(page as any)
  show()
  expect(await screen.findByRole('heading', { name: 'Haillicourt ES' })).toBeInTheDocument()
  expect(api.getPagePublique).toHaveBeenCalledWith('simencourt')
  expect(screen.getByText('1 - 1')).toBeInTheDocument()
  expect(screen.getByText('BONNIERES HOUVIN AS')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Instagram/ })).toBeInTheDocument()
})

test('page fermée ou inconnue', async () => {
  vi.mocked(api.getPagePublique).mockResolvedValue(null)
  show()
  expect(await screen.findByText("Cette page n'est pas disponible.")).toBeInTheDocument()
})
