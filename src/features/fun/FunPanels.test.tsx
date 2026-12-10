import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { PronoPanel } from './PronoPanel'
import { VideosPanel } from './VideosPanel'
import { LivreOrPage } from './LivreOrPage'
import * as api from './api'

vi.mock('./api', () => ({
  monProno: vi.fn(async () => null), nbPronos: vi.fn(async () => 4), pronostiquer: vi.fn(async () => {}),
  listVideos: vi.fn(async () => [{ id: 'v1', titre: 'Le but de Léa', url: 'https://youtu.be/abc', author_member_id: 'x' }]), addVideo: vi.fn(async () => {}), deleteVideo: vi.fn(async () => {}),
  listLivreOr: vi.fn(async () => [{ id: 'l1', pseudo: 'Mamie Jeanne', message: 'Allez les filles !', valide: false, created_at: '2026-12-09T10:00:00Z' }]), validerMessage: vi.fn(async () => {}), supprimerMessage: vi.fn(async () => {}),
}))

test('une joueuse pronostique le score', async () => {
  render(withSession(<PronoPanel eventId="e1" opponent="Barlin AS" startsAt="2099-01-01T10:00:00Z" />, { member: memberOf('joueuse') }))
  await userEvent.click(await screen.findByRole('button', { name: 'Simencourt +1' }))
  await userEvent.click(screen.getByRole('button', { name: 'Simencourt +1' }))
  await userEvent.click(screen.getByRole('button', { name: 'Barlin AS +1' }))
  await userEvent.click(screen.getByRole('button', { name: 'Valider mon prono' }))
  expect(api.pronostiquer).toHaveBeenCalledWith('e1', 2, 1)
})

test('les temps forts : lien et ajout', async () => {
  render(withSession(<VideosPanel eventId="e1" />, { member: memberOf('joueuse') }))
  expect(await screen.findByRole('link', { name: /Le but de Léa/ })).toHaveAttribute('href', 'https://youtu.be/abc')
  await userEvent.type(screen.getByLabelText('Titre de la vidéo'), 'Résumé')
  await userEvent.type(screen.getByLabelText('Lien (YouTube, TikTok, Instagram…)'), 'https://www.tiktok.com/@simencourt.feminin/video/1')
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter la vidéo' }))
  expect(api.addVideo).toHaveBeenCalledWith('e1', 'Résumé', 'https://www.tiktok.com/@simencourt.feminin/video/1')
})

test('le coach valide un message du livre d’or', async () => {
  render(withSession(<LivreOrPage />, { member: memberOf('coach') }))
  expect(await screen.findByText('Allez les filles !')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Publier le message de Mamie Jeanne' }))
  expect(api.validerMessage).toHaveBeenCalledWith('l1', true)
})
