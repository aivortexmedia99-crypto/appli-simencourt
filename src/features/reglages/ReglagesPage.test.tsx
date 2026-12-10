import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { ReglagesPage } from './ReglagesPage'
import * as push from '../../lib/push'
import * as api from './api'

vi.mock('../../lib/push', () => ({ currentPushSupport: vi.fn(), isSubscribed: vi.fn(), enablePush: vi.fn(), disablePush: vi.fn() }))
vi.mock('../fiche/MaFiche', () => ({ MaFiche: () => null }))
vi.mock('../licences/MaLicence', () => ({ MaLicence: () => null }))
vi.mock('../visuels/MaPhoto', () => ({ MaPhoto: () => null }))
vi.mock('./Apparence', () => ({ Apparence: () => null }))
vi.mock('./AgendaTelephone', () => ({ AgendaTelephone: () => null }))
vi.mock('../absences/AbsencesPanel', () => ({ AbsencesPanel: () => null }))
vi.mock('./api', async (orig) => ({ ...(await orig<typeof import('./api')>()), getPrefs: vi.fn(), savePrefs: vi.fn() }))

beforeEach(() => {
  vi.mocked(api.getPrefs).mockResolvedValue({ muted_channels: [], notif_buts: true, muted_kinds: [] })
  vi.mocked(push.isSubscribed).mockResolvedValue(false)
  vi.mocked(api.savePrefs).mockResolvedValue(undefined)
})

test('active les notifications', async () => {
  vi.mocked(push.currentPushSupport).mockReturnValue('ok')
  vi.mocked(push.enablePush).mockResolvedValue('ok')
  render(withSession(<ReglagesPage />, { member: memberOf('joueuse') }))
  await userEvent.click(await screen.findByRole('button', { name: 'Activer les notifications' }))
  expect(await screen.findByText('Notifications activées sur ce téléphone ✅')).toBeInTheDocument()
})

test('iPhone non installé : explique comment faire', async () => {
  vi.mocked(push.currentPushSupport).mockReturnValue('ios_installer')
  render(withSession(<ReglagesPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText(/Sur l'écran d'accueil/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Activer les notifications' })).not.toBeInTheDocument()
})

test('couper un salon et les buts en direct', async () => {
  vi.mocked(push.currentPushSupport).mockReturnValue('ok')
  render(withSession(<ReglagesPage />, { member: memberOf('joueuse') }))
  await userEvent.click(await screen.findByLabelText('Salon Équipe'))
  expect(api.savePrefs).toHaveBeenLastCalledWith('m-joueuse', { muted_channels: ['equipe'], notif_buts: true, muted_kinds: [] })
  await userEvent.click(screen.getByLabelText('Buts en direct'))
  expect(api.savePrefs).toHaveBeenLastCalledWith('m-joueuse', { muted_channels: ['equipe'], notif_buts: false, muted_kinds: [] })
})

test('chacune coupe les notifications qu’elle ne veut pas', async () => {
  render(withSession(<ReglagesPage />, { member: memberOf('joueuse') }))
  await userEvent.click(await screen.findByLabelText('Nouveaux sondages'))
  expect(api.savePrefs).toHaveBeenLastCalledWith('m-joueuse', { muted_channels: [], notif_buts: true, muted_kinds: ['sondages'] })
  for (const l of ['Rappel la veille du match', 'Anniversaires', 'Coup d’envoi des matchs', 'Ressenti après match', 'Tâches confiées']) expect(screen.getByLabelText(l)).toBeChecked()
})
