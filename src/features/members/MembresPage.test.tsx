import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { MembresPage } from './MembresPage'
import * as api from './api'

vi.mock('../absences/api', () => ({ listAbsencesEquipe: vi.fn(async () => [{ id: 'x', member_id: 'j1', starts_on: '2026-12-01', ends_on: '2026-12-20', motif: 'blessure', note: null }]) }))
vi.mock('../sante/api', () => ({ blesseesActives: vi.fn(async () => new Map([['j1', 'Cheville']])) }))
vi.mock('../invites/InvitesPanel', () => ({ InvitesPanel: () => null }))
vi.mock('../fiche/api', () => ({
  listFiches: vi.fn(async () => new Map([['j1', { member_id: 'j1', poste: 'Gardienne', numero: 1 }]])),
  listUrgences: vi.fn(async () => new Map([['j1', 'Maman · 0600000000']])),
}))
vi.mock('./api', () => ({ listMembers: vi.fn(), setRole: vi.fn(), setBureau: vi.fn(), removeMember: vi.fn(), listLiens: vi.fn(async () => []), lier: vi.fn(async () => {}), delier: vi.fn(async () => {}) }))

beforeEach(() => {
  vi.mocked(api.listMembers).mockResolvedValue([
    { id: 'm-coach', role: 'coach', display_name: 'Le Coach' },
    { id: 'j1', role: 'joueuse', display_name: 'Léa M.', bureau: null },
    { id: 'p1', role: 'parent', display_name: 'Marie P.', bureau: 'president' },
  ] as any)
})

test('le coach change le rôle d\'un membre', async () => {
  render(withSession(<MembresPage />, { member: memberOf('coach') }))
  await userEvent.selectOptions(await screen.findByLabelText('Rôle de Léa M.'), 'arbitre')
  expect(api.setRole).toHaveBeenCalledWith('j1', 'arbitre')
})

test('message si on retire le dernier coach', async () => {
  vi.mocked(api.setRole).mockRejectedValueOnce(new Error('dernier_coach'))
  render(withSession(<MembresPage />, { member: memberOf('coach') }))
  await userEvent.selectOptions(await screen.findByLabelText('Rôle de Le Coach'), 'joueuse')
  expect(await screen.findByText("Il faut au moins un coach ou dirigeant dans l'équipe.")).toBeInTheDocument()
  expect(screen.getByLabelText('Rôle de Le Coach')).toHaveValue('coach')
})

test('le coach retire un membre après confirmation', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  render(withSession(<MembresPage />, { member: memberOf('coach') }))
  await userEvent.click(await screen.findByRole('button', { name: 'Retirer Léa M.' }))
  expect(api.removeMember).toHaveBeenCalledWith('j1')
  expect(screen.queryByText('Léa M.')).not.toBeInTheDocument()
})

test('une joueuse voit la liste sans pouvoir modifier', async () => {
  render(withSession(<MembresPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('Léa M.')).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Numéro 1' })).toBeInTheDocument()
  expect(screen.getByText('Coach / Dirigeant')).toBeInTheDocument()
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
})

test('fiche : numéro et poste pour tous, contact d\'urgence pour le coach', async () => {
  render(withSession(<MembresPage />, { member: memberOf('coach') }))
  expect(await screen.findByText('Léa M.', { selector: 'span' })).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Numéro 1' })).toBeInTheDocument()
  expect(screen.getByText('Gardienne')).toBeInTheDocument()
  expect(screen.getByText('🚑 Maman · 0600000000')).toBeInTheDocument()
})

test('le coach voit les absences longues des joueuses', async () => {
  render(withSession(<MembresPage />, { member: memberOf('coach') }))
  expect(await screen.findByText('Blessure · du 01/12 au 20/12')).toBeInTheDocument()
})

test('le coach nomme la trésorière du club', async () => {
  render(withSession(<MembresPage />, { member: memberOf('coach') }))
  await userEvent.selectOptions(await screen.findByLabelText('Fonction au club de Léa M.'), 'tresoriere')
  expect(api.setBureau).toHaveBeenCalledWith('j1', 'tresoriere')
})

test('les autres voient la fonction au club', async () => {
  render(withSession(<MembresPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('Président')).toBeInTheDocument()
  expect(screen.queryByLabelText('Fonction au club de Léa M.')).not.toBeInTheDocument()
})

test('le coach rattache un parent à sa fille', async () => {
  render(withSession(<MembresPage />, { member: memberOf('coach') }))
  await userEvent.selectOptions(await screen.findByLabelText('Rattacher Marie P. à une joueuse'), 'j1')
  expect(api.lier).toHaveBeenCalledWith('p1', 'j1')
})

test('le rattachement est visible et se retire', async () => {
  vi.mocked(api.listLiens).mockResolvedValue([{ parent_id: 'p1', joueuse_id: 'j1' }])
  render(withSession(<MembresPage />, { member: memberOf('coach') }))
  await userEvent.click(await screen.findByRole('button', { name: 'Retirer le lien Marie P. – Léa M.' }))
  expect(api.delier).toHaveBeenCalledWith('p1', 'j1')
})

test('le staff voit qui est blessée', async () => {
  render(withSession(<MembresPage />, { member: memberOf('coach') }))
  expect(await screen.findByText('🩹 Blessée (cheville)')).toBeInTheDocument()
})
