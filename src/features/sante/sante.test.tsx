import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { UrgenceCard } from './UrgenceCard'
import { BlessuresPage } from './BlessuresPage'
import { SignalerPage } from './SignalerPage'
import { EchauffementPage } from './EchauffementPage'
import * as api from './api'

vi.mock('./api', async (orig) => ({ ...(await orig<typeof import('./api')>()),
  getUrgence: vi.fn(async () => null), saveUrgence: vi.fn(async () => {}),
  listBlessures: vi.fn(async () => [{ id: 'b1', member_id: 'j2', zone: 'cheville', description: 'Entorse', debut: '2026-12-01', etape: 'soins', retour_prevu: null }]),
  declarerBlessure: vi.fn(async () => {}), majBlessure: vi.fn(async () => {}),
  signaler: vi.fn(async () => {}), getReferente: vi.fn(async () => 'Marie (référente)'),
}))
vi.mock('../members/api', () => ({ listMembers: vi.fn(async () => [{ id: 'j2', role: 'joueuse', display_name: 'Inès D.' }, { id: 'm-joueuse', role: 'joueuse', display_name: 'Léa M.' }]) }))

test('contact d’urgence et infos utiles', async () => {
  render(withSession(<UrgenceCard />, { member: memberOf('joueuse') }))
  await userEvent.type(await screen.findByLabelText('Personne à prévenir'), 'Paul Martin')
  await userEvent.type(screen.getByLabelText('Son téléphone'), '06 11 22 33 44')
  await userEvent.type(screen.getByLabelText('Lien'), 'Conjoint')
  await userEvent.type(screen.getByLabelText('Infos utiles en cas de pépin (facultatif)'), 'Asthme')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(api.saveUrgence).toHaveBeenCalledWith('m-joueuse', { contact_nom: 'Paul Martin', contact_tel: '06 11 22 33 44', lien: 'Conjoint', infos: 'Asthme' })
})

test('le coach fait avancer la reprise d’une blessée', async () => {
  render(withSession(<BlessuresPage />, { member: memberOf('coach') }))
  expect(await screen.findByText('Inès D.')).toBeInTheDocument()
  await userEvent.selectOptions(screen.getByLabelText('Étape — Inès D.'), 'reprise_individuelle')
  expect(api.majBlessure).toHaveBeenCalledWith('b1', { etape: 'reprise_individuelle' })
})

test('une joueuse déclare sa blessure', async () => {
  render(withSession(<BlessuresPage />, { member: memberOf('joueuse') }))
  await userEvent.selectOptions(await screen.findByLabelText('Zone'), 'genou')
  await userEvent.type(screen.getByLabelText('Que s’est-il passé ? (facultatif)'), 'Choc en match')
  await userEvent.click(screen.getByRole('button', { name: 'Déclarer ma blessure' }))
  expect(api.declarerBlessure).toHaveBeenCalledWith('m-joueuse', 'genou', 'Choc en match')
})

test('signalement anonyme, avec les recours officiels', async () => {
  render(withSession(<SignalerPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText(/Marie \(référente\)/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /signal-sports@sports.gouv.fr/ })).toHaveAttribute('href', 'mailto:signal-sports@sports.gouv.fr')
  await userEvent.selectOptions(screen.getByLabelText('De quoi s’agit-il ?'), 'propos')
  await userEvent.type(screen.getByLabelText('Ton message'), 'Remarques déplacées')
  await userEvent.click(screen.getByLabelText('Rester anonyme'))
  await userEvent.click(screen.getByRole('button', { name: 'Envoyer à la référente' }))
  expect(api.signaler).toHaveBeenCalledWith('team-1', 'propos', 'Remarques déplacées', true)
  expect(await screen.findByText(/bien été transmis/)).toBeInTheDocument()
})

test('échauffement guidé, exercice par exercice', async () => {
  render(withSession(<EchauffementPage />, { member: memberOf('joueuse') }))
  expect(screen.getByText('Partie 1 · Courses')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Commencer' }))
  const premier = screen.getByRole('heading', { level: 2 }).textContent
  await userEvent.click(screen.getByRole('button', { name: 'Exercice suivant' }))
  expect(screen.getByRole('heading', { level: 2 }).textContent).not.toBe(premier)
})

test('contact incomplet refusé', async () => {
  render(withSession(<UrgenceCard />, { member: memberOf('joueuse') }))
  await userEvent.type(await screen.findByLabelText('Personne à prévenir'), 'Paul')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(await screen.findByText(/nom et le téléphone/)).toBeInTheDocument()
})
