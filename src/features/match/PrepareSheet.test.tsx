import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PrepareSheet } from './PrepareSheet'
import * as api from './api'
import * as conv from '../convocations/api'
import * as compo from '../compo/api'

vi.mock('./api', () => ({ listPlayers: vi.fn(), listOurCompMatches: vi.fn(), createSheet: vi.fn() }))
vi.mock('../convocations/api', () => ({ listConvocations: vi.fn() }))
vi.mock('../compo/api', () => ({ getCompo: vi.fn(async () => null) }))

test('prépare la feuille : présentes titulaires, durée 70 à 8 (2 × 35 min, règlement du District Artois), match de poule deviné', async () => {
  vi.mocked(api.listPlayers).mockResolvedValue([{ id: 'lea', display_name: 'Léa' }, { id: 'zoe', display_name: 'Zoé' }, { id: 'ines', display_name: 'Inès' }])
  vi.mocked(conv.listConvocations).mockResolvedValue([{ id: 'c1', member_id: 'lea', status: 'presente' }, { id: 'c2', member_id: 'ines', status: 'presente' }] as any)
  vi.mocked(api.listOurCompMatches).mockResolvedValue([{ id: 'cm1', label: 'HAILLICOURT ES - SFFC · 13/12/2026' }])
  const onCreated = vi.fn()
  render(<PrepareSheet ev={{ id: 'e1', team_id: 't', opponent: 'Haillicourt ES', is_home: false, format: 'a8', starts_at: '' }} teamId="t" onCreated={onCreated} />)
  expect(await screen.findByDisplayValue('70')).toBeInTheDocument()
  await userEvent.click(await screen.findByRole('button', { name: /Inès/ }))  // titulaire → remplaçante
  await userEvent.click(screen.getByRole('button', { name: 'Créer la feuille' }))
  expect(api.createSheet).toHaveBeenCalledWith('e1', 70, 'cm1', [{ member_id: 'lea', titulaire: true }, { member_id: 'ines', titulaire: false }])
  expect(onCreated).toHaveBeenCalled()
})

test('si une compo existe : ses joueuses sont titulaires, les autres présentes remplaçantes', async () => {
  vi.mocked(api.listPlayers).mockResolvedValue([{ id: 'lea', display_name: 'Léa' }, { id: 'zoe', display_name: 'Zoé' }, { id: 'ines', display_name: 'Inès' }])
  vi.mocked(conv.listConvocations).mockResolvedValue([{ id: 'c1', member_id: 'lea', status: 'presente' }, { id: 'c2', member_id: 'ines', status: 'presente' }] as any)
  vi.mocked(api.listOurCompMatches).mockResolvedValue([])
  vi.mocked(compo.getCompo).mockResolvedValue({ formation: '1-3-3-1', placements: { 'L0-0': 'zoe' } })
  render(<PrepareSheet ev={{ id: 'e2', team_id: 't', opponent: 'X', is_home: true, format: 'a8', starts_at: '' }} teamId="t" onCreated={vi.fn()} />)
  await screen.findByText('Zoé')
  await userEvent.click(screen.getByRole('button', { name: 'Créer la feuille' }))
  expect(api.createSheet).toHaveBeenLastCalledWith('e2', 70, null, [{ member_id: 'lea', titulaire: false }, { member_id: 'zoe', titulaire: true }, { member_id: 'ines', titulaire: false }])
})
