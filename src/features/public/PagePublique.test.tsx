import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router'
import { PagePublique } from './PagePublique'
import * as api from './api'

vi.mock('./api', () => ({ getPagePublique: vi.fn(), postuler: vi.fn(async () => {}), pronostiquerPublic: vi.fn(async () => {}), laisserMessage: vi.fn(async () => {}), sAbonner: vi.fn(async () => {}), logoUrl: (p: string) => 'https://cdn/' + p }))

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

test('score en direct avec les buteuses, rafraîchi tout seul', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const direct = { opponent: 'Barlin AS', is_home: true, statut: 'premiere', period_started_at: new Date(Date.now() - 19 * 60000).toISOString(), duree: 80,
    nous: 1, adverse: 0, buts: [{ minute: 12, nous: true, nom: 'Léa' }] }
  vi.mocked(api.getPagePublique).mockResolvedValue({ ...page, direct } as any)
  show()
  expect(await screen.findByText('En direct')).toBeInTheDocument()
  expect(screen.getByText('20\'')).toBeInTheDocument()
  expect(screen.getByLabelText('Score : Simencourt 1, Barlin AS 0')).toBeInTheDocument()
  expect(screen.getByText('⚽ Léa 12\'')).toBeInTheDocument()
  vi.mocked(api.getPagePublique).mockResolvedValue({ ...page, direct: { ...direct, nous: 2, buts: [...direct.buts, { minute: 21, nous: true, nom: 'Inès' }] } } as any)
  await vi.advanceTimersByTimeAsync(31000)
  expect(await screen.findByLabelText('Score : Simencourt 2, Barlin AS 0')).toBeInTheDocument()
  vi.useRealTimers()
})

test('calendrier complet par mois, sponsors et formulaire « Viens essayer »', async () => {
  vi.mocked(api.getPagePublique).mockResolvedValue({ ...page,
    a_venir: [...page.a_venir, { opponent: 'Hersin FC', is_home: false, starts_at: '2027-02-07T09:00:00Z', location: 'z', competition: 'coupe' }],
    sponsors: [{ nom: 'Boulangerie Dupont', url: 'https://dupont.fr', logo_path: 't/dupont.png' }] } as any)
  show()
  expect(await screen.findByRole('heading', { name: 'Janvier 2027' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Février 2027' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Boulangerie Dupont' })).toHaveAttribute('href', 'https://dupont.fr')
  await userEvent.type(screen.getByLabelText('Prénom'), 'Camille')
  await userEvent.type(screen.getByLabelText('Téléphone ou e-mail'), '06 12 34 56 78')
  await userEvent.selectOptions(screen.getByLabelText('Poste'), 'Milieu')
  await userEvent.click(screen.getByLabelText(/J’accepte que le club me recontacte/))
  await userEvent.click(screen.getByRole('button', { name: 'Envoyer ma demande' }))
  expect(api.postuler).toHaveBeenCalledWith('simencourt', { prenom: 'Camille', nom: '', contact: '06 12 34 56 78', poste: 'Milieu', message: '', consentement: true }, null)
  expect(await screen.findByText(/Merci Camille/)).toBeInTheDocument()
})

test('supporters : prono, temps forts et livre d’or', async () => {
  vi.mocked(api.getPagePublique).mockResolvedValue({ ...page,
    pronos: [{ nom: 'Papa de Léa', points: 4, exacts: 1 }],
    videos: [{ titre: 'Le but de Léa', url: 'https://youtu.be/abc', opponent: 'Barlin AS', starts_at: '2026-12-13T09:00:00Z' }],
    livre_or: [{ pseudo: 'Mamie Jeanne', message: 'On est fiers de vous !', created_at: '2026-12-09T10:00:00Z' }] } as any)
  show()
  expect(await screen.findByText('On est fiers de vous !')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Le but de Léa/ })).toHaveAttribute('href', 'https://youtu.be/abc')
  expect(screen.getByText('Papa de Léa')).toBeInTheDocument()
  await userEvent.type(screen.getByLabelText('Ton pseudo'), 'Tonton Marc')
  await userEvent.click(screen.getByRole('button', { name: 'Simencourt +1' }))
  await userEvent.click(screen.getByRole('button', { name: 'Envoyer mon prono' }))
  expect(api.pronostiquerPublic).toHaveBeenCalledWith('simencourt', 'Tonton Marc', 1, 0)
  await userEvent.type(screen.getByLabelText('Ton prénom ou pseudo'), 'Mamie')
  await userEvent.type(screen.getByLabelText('Ton message'), 'Bravo les filles')
  await userEvent.click(screen.getByRole('button', { name: 'Laisser mon message' }))
  expect(api.laisserMessage).toHaveBeenCalledWith('simencourt', 'Mamie', 'Bravo les filles')
  expect(await screen.findByText(/Merci ! Ton message apparaîtra/)).toBeInTheDocument()
})

test('« Viens essayer » via le lien d’une marraine', async () => {
  vi.mocked(api.getPagePublique).mockResolvedValue(page as any)
  render(<MemoryRouter initialEntries={['/club/simencourt?marraine=11111111-2222-3333-4444-555555555555']}><Routes><Route path="/club/:slug" element={<PagePublique />} /></Routes></MemoryRouter>)
  expect(await screen.findByText(/Une joueuse de l’équipe t’a invitée/)).toBeInTheDocument()
  await userEvent.type(screen.getByLabelText('Prénom'), 'Jade')
  await userEvent.type(screen.getByLabelText('Téléphone ou e-mail'), '06 12 34 56 70')
  await userEvent.click(screen.getByLabelText(/J’accepte que le club me recontacte/))
  await userEvent.click(screen.getByRole('button', { name: 'Envoyer ma demande' }))
  expect(api.postuler).toHaveBeenLastCalledWith('simencourt', expect.objectContaining({ prenom: 'Jade' }), '11111111-2222-3333-4444-555555555555')
})

test('actus du club et inscription à la lettre', async () => {
  vi.mocked(api.getPagePublique).mockResolvedValue({ ...page, actus: [{ titre: 'Tournoi de Noël', texte: 'Venez nombreux', created_at: '2026-12-01T10:00:00Z' }] } as any)
  show()
  expect(await screen.findByRole('heading', { name: 'Tournoi de Noël' })).toBeInTheDocument()
  await userEvent.type(screen.getByLabelText('Ton e-mail'), 'fan@mail.fr')
  await userEvent.click(screen.getByLabelText(/recevoir la lettre du club/))
  await userEvent.click(screen.getByRole('button', { name: 'Je m’inscris' }))
  expect(api.sAbonner).toHaveBeenCalledWith('simencourt', 'fan@mail.fr', true)
  expect(await screen.findByText(/Inscription faite/)).toBeInTheDocument()
})
