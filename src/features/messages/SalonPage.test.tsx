import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { SalonPage } from './SalonPage'
import * as api from './api'
import * as prog from './programmes'

vi.mock('./Lectures', () => ({ Lectures: () => null }))
vi.mock('./programmes', () => ({ listProgrammes: vi.fn(async () => []), programmer: vi.fn(async () => {}), annulerProgramme: vi.fn(async () => {}) }))
vi.mock('./api', () => ({
  listMessages: vi.fn(), sendMessage: vi.fn(), deleteMessage: vi.fn(), toggleReaction: vi.fn(),
  markRead: vi.fn(), subscribeMessages: vi.fn(() => () => {}), listNames: vi.fn(),
}))

const msg = (id: string, author: string, body: string, reactions: { emoji: string; member_id: string }[] = []) =>
  ({ id, channel: 'equipe' as const, author_member_id: author, body, created_at: '2026-12-09T17:00:00Z', deleted_at: null, reactions })

beforeEach(() => {
  vi.mocked(api.listNames).mockResolvedValue(new Map([['m-joueuse', 'Léa'], ['m-coach', 'Coach']]))
  vi.mocked(api.listMessages).mockResolvedValue([msg('1', 'm-coach', 'Bravo les filles', [{ emoji: '👍', member_id: 'm-coach' }])])
  vi.mocked(api.sendMessage).mockResolvedValue(undefined)
})

const page = (role: 'joueuse' | 'coach' | 'parent', ch = 'equipe') =>
  withSession(<SalonPage />, { member: memberOf(role), path: `/messages/${ch}`, route: '/messages/:channel' })

test('affiche les messages et marque le salon comme lu', async () => {
  render(page('joueuse'))
  expect(await screen.findByText('Bravo les filles')).toBeInTheDocument()
  expect(screen.getByText('Coach')).toBeInTheDocument()
  expect(api.markRead).toHaveBeenCalledWith('team-1', 'equipe')
})

test('envoie un message', async () => {
  render(page('joueuse'))
  await userEvent.type(await screen.findByLabelText('Ton message'), 'Je serai là')
  await userEvent.click(screen.getByRole('button', { name: 'Envoyer' }))
  expect(api.sendMessage).toHaveBeenCalledWith('team-1', 'equipe', 'Je serai là')
})

test('réaction : ajoute ou retire la sienne', async () => {
  render(page('joueuse'))
  await userEvent.click(await screen.findByRole('button', { name: 'Ajouter une réaction' }))
  await userEvent.click(screen.getByRole('button', { name: 'Réagir ❤️ à Bravo les filles' }))
  expect(api.toggleReaction).toHaveBeenCalledWith('1', '❤️', false)
})

test('annonces : seul le coach peut écrire', async () => {
  vi.mocked(api.listMessages).mockResolvedValue([])
  const { unmount } = render(page('joueuse', 'annonces'))
  expect(await screen.findByText('Seuls les coachs et dirigeants publient ici.')).toBeInTheDocument()
  expect(screen.queryByLabelText('Ton message')).not.toBeInTheDocument()
  unmount()
  render(page('coach', 'annonces'))
  expect(await screen.findByLabelText('Ton message')).toBeInTheDocument()
})

test('le coach peut retirer un message', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  vi.mocked(api.listMessages).mockResolvedValue([msg('2', 'm-joueuse', 'Message à retirer')])
  render(page('coach'))
  await userEvent.click(await screen.findByRole('button', { name: 'Retirer le message' }))
  expect(api.deleteMessage).toHaveBeenCalledWith('2')
})

test('le coach programme une annonce pour plus tard', async () => {
  render(page('coach', 'annonces'))
  await userEvent.type(await screen.findByLabelText('Ton message'), 'RDV 9h au stade')
  await userEvent.click(screen.getByRole('button', { name: 'Programmer l’envoi' }))
  await userEvent.type(screen.getByLabelText('Envoyer le'), '2099-12-13T08:00')
  await userEvent.click(screen.getByRole('button', { name: 'Programmer' }))
  expect(prog.programmer).toHaveBeenCalledWith('team-1', 'annonces', 'RDV 9h au stade', new Date('2099-12-13T08:00').toISOString())
  expect(api.sendMessage).not.toHaveBeenCalled()
})

test('les messages programmés s’affichent et s’annulent', async () => {
  vi.mocked(prog.listProgrammes).mockResolvedValue([{ id: 'p1', body: 'Bonne chance demain !', envoyer_a: '2099-12-12T18:00:00Z' }])
  render(page('coach'))
  expect(await screen.findByText('Bonne chance demain !')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Annuler l’envoi programmé' }))
  expect(prog.annulerProgramme).toHaveBeenCalledWith('p1')
})
