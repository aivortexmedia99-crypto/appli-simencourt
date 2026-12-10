import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { makeEvent } from '../../test/fixtures'
import { ConvocationPanel } from './ConvocationPanel'
import * as api from './api'

vi.mock('../sante/api', () => ({ blesseesActives: vi.fn(async () => new Map([['j2', 'Genou']])) }))
vi.mock('./api', () => ({
  listTeamMembers: vi.fn(), listConvocations: vi.fn(), convoquer: vi.fn(), subscribeConvocations: vi.fn(), respondMine: vi.fn(), relancerNonReponses: vi.fn(async () => 2),
}))

const members = [
  { id: 'j1', role: 'joueuse', display_name: 'Léa M.' },
  { id: 'j2', role: 'joueuse', display_name: 'Chloé D.' },
  { id: 'ar', role: 'arbitre', display_name: 'Marc A.' },
  { id: 'p1', role: 'parent', display_name: 'Parent X' },
]
const conv = (member_id: string, status: string) => ({ id: 'c-' + member_id + status, member_id, status })

let realtimeCb: () => void
beforeEach(() => {
  vi.mocked(api.listTeamMembers).mockResolvedValue(members as any)
  vi.mocked(api.listConvocations).mockResolvedValue([])
  vi.mocked(api.subscribeConvocations).mockImplementation((_id, cb) => { realtimeCb = cb; return () => {} })
})

test('le coach convoque les joueuses et arbitres cochés (jamais les parents)', async () => {
  render(withSession(<ConvocationPanel event={makeEvent()} />, { member: memberOf('coach') }))
  await userEvent.click(await screen.findByLabelText('Léa M.'))
  await userEvent.click(screen.getByLabelText('Marc A.'))
  expect(screen.queryByLabelText('Parent X')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Convoquer' }))
  expect(api.convoquer).toHaveBeenCalledWith('e1', ['j1', 'ar'])
})

test('compteur mis à jour en temps réel', async () => {
  const many = [
    ...Array.from({ length: 9 }, (_, i) => conv('p' + i, 'presente')),
    conv('a1', 'absente'), conv('a2', 'absente'), conv('i1', 'incertaine'),
    ...Array.from({ length: 4 }, (_, i) => conv('w' + i, 'en_attente')),
  ]
  vi.mocked(api.listConvocations).mockResolvedValueOnce(many as any)
  render(withSession(<ConvocationPanel event={makeEvent()} />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('9 présentes · 2 absentes · 1 incertaine · 4 sans réponse')).toBeInTheDocument()
  vi.mocked(api.listConvocations).mockResolvedValueOnce([...many.slice(0, 15), conv('w3', 'presente')] as any)
  await act(async () => realtimeCb())
  expect(await screen.findByText('10 présentes · 2 absentes · 1 incertaine · 3 sans réponse')).toBeInTheDocument()
})

test('une joueuse convoquée répond, un parent ne voit pas de boutons', async () => {
  vi.mocked(api.listConvocations).mockResolvedValue([conv('m-joueuse', 'en_attente')] as any)
  vi.mocked(api.respondMine).mockResolvedValue(undefined)
  const { unmount } = render(withSession(<ConvocationPanel event={makeEvent()} />, { member: memberOf('joueuse') }))
  const btn = await screen.findByRole('button', { name: 'Présente' })
  await userEvent.click(btn)
  expect(api.respondMine).toHaveBeenCalledWith('c-m-joueuseen_attente', 'presente')
  expect(screen.getByRole('button', { name: 'Présente' })).toHaveAttribute('aria-pressed', 'true')
  unmount()
  render(withSession(<ConvocationPanel event={makeEvent()} />, { member: memberOf('parent') }))
  await screen.findByText(/sans réponse/)
  expect(screen.queryByRole('button', { name: 'Présente' })).not.toBeInTheDocument()
})

test('le coach relance en un bouton celles qui n’ont pas répondu', async () => {
  vi.mocked(api.listConvocations).mockResolvedValue([conv('j1', 'en_attente'), conv('j2', 'en_attente'), conv('ar', 'presente')] as any)
  render(withSession(<ConvocationPanel event={makeEvent()} />, { member: memberOf('coach') }))
  await userEvent.click(await screen.findByRole('button', { name: 'Relancer les 2 sans réponse' }))
  expect(api.relancerNonReponses).toHaveBeenCalledWith('e1')
  expect(await screen.findByText('Relance envoyée à 2 personnes')).toBeInTheDocument()
})

test('pas de bouton de relance pour une joueuse', async () => {
  vi.mocked(api.listConvocations).mockResolvedValue([conv('j2', 'en_attente')] as any)
  render(withSession(<ConvocationPanel event={makeEvent()} />, { member: memberOf('joueuse', { id: 'j1' }) }))
  await screen.findByText(/sans réponse/)
  expect(screen.queryByRole('button', { name: /Relancer/ })).not.toBeInTheDocument()
})

test('les blessées sont signalées et « Toutes les joueuses » les laisse de côté', async () => {
  render(withSession(<ConvocationPanel event={makeEvent()} />, { member: memberOf('coach') }))
  expect(await screen.findByText('🩹 genou')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Toutes les joueuses' }))
  expect(screen.getByLabelText('Léa M.')).toBeChecked()
  expect(screen.getByLabelText('Chloé D.')).not.toBeChecked()
})
