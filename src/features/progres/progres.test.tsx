import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { QuizPage, QUESTIONS } from './QuizPage'
import { ObjectifsPage } from './ObjectifsPage'
import { PostesPage } from './PostesPage'
import * as api from './api'

vi.mock('./api', () => ({
  listObjectifs: vi.fn(async () => [{ id: 'o1', member_id: 'm-joueuse', texte: 'Réussir 20 jongles', echeance: null, atteint: false, commentaire_coach: 'Bravo, continue', created_at: '2026-12-01T10:00:00Z' }]),
  ajouterObjectif: vi.fn(async () => {}), majObjectif: vi.fn(async () => {}), supprimerObjectif: vi.fn(async () => {}),
}))
vi.mock('../members/api', () => ({ listMembers: vi.fn(async () => [{ id: 'j2', role: 'joueuse', display_name: 'Inès D.' }]) }))
beforeEach(() => localStorage.clear())

test('chaque question a une seule bonne réponse parmi ses choix, et une explication', () => {
  expect(QUESTIONS.length).toBeGreaterThanOrEqual(15)
  for (const q of QUESTIONS) { expect(q.choix).toContain(q.bonne); expect(new Set(q.choix).size).toBe(q.choix.length); expect(q.pourquoi.length).toBeGreaterThan(10) }
})

test('quiz : 10 questions, correction et score', async () => {
  render(withSession(<QuizPage />, { member: memberOf('joueuse') }))
  await userEvent.click(screen.getByRole('button', { name: 'Commencer' }))
  for (let i = 0; i < 10; i++) {
    expect(screen.getByText(`Question ${i + 1}/10`)).toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: /^Réponse : / })[0])
    expect(screen.getByText(/Bonne réponse|Raté/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: i < 9 ? 'Question suivante' : 'Voir mon score' }))
  }
  expect(screen.getByText(/\/10$/)).toBeInTheDocument()
  expect(localStorage.getItem('quiz-record-m-joueuse')).not.toBeNull()
})

test('objectifs : la joueuse ajoute, coche, et lit le mot du coach', async () => {
  render(withSession(<ObjectifsPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('Réussir 20 jongles')).toBeInTheDocument()
  expect(screen.getByText(/Bravo, continue/)).toBeInTheDocument()
  await userEvent.click(screen.getByLabelText('Atteint : Réussir 20 jongles'))
  expect(api.majObjectif).toHaveBeenCalledWith('o1', { atteint: true })
  await userEvent.type(screen.getByLabelText('Nouvel objectif'), 'Marquer de la tête')
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }))
  expect(api.ajouterObjectif).toHaveBeenCalledWith('m-joueuse', 'Marquer de la tête', null)
})

test('objectifs : le coach choisit une joueuse et commente', async () => {
  render(withSession(<ObjectifsPage />, { member: memberOf('coach') }))
  await userEvent.selectOptions(await screen.findByLabelText('Joueuse'), 'j2')
  expect(api.listObjectifs).toHaveBeenLastCalledWith('j2')
  await userEvent.type(await screen.findByLabelText('Mot du coach — Réussir 20 jongles'), ' !')
  await userEvent.tab()
  expect(api.majObjectif).toHaveBeenCalledWith('o1', { commentaire_coach: 'Bravo, continue !' })
})

test('fiches par poste', async () => {
  render(withSession(<PostesPage />, { member: memberOf('joueuse') }))
  for (const p of ['Gardienne', 'Défenseuse', 'Milieu', 'Attaquante']) expect(screen.getByRole('tab', { name: p })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('tab', { name: 'Gardienne' }))
  expect(screen.getByRole('heading', { name: 'Gardienne' })).toBeInTheDocument()
  expect(screen.getByText(/À travailler seule/)).toBeInTheDocument()
})
