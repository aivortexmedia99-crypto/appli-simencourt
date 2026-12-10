import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { TenuesPage } from './TenuesPage'
import * as api from './api'

const futur = '2099-01-01'
vi.mock('../members/api', () => ({ listMembers: vi.fn(async () => [{ id: 'm-joueuse', role: 'joueuse', display_name: 'Léa M.' }]) }))
vi.mock('./api', () => ({
  listCampagnes: vi.fn(async () => [{ id: 'k1', titre: 'Survêtements 2027', date_limite: '2099-01-01', articles: [{ id: 'a1', nom: 'Survêtement', prix_cents: 4500 }] }]),
  listCommandes: vi.fn(async () => []),
  commander: vi.fn(async () => {}), annulerCommande: vi.fn(async () => {}),
  creerCampagne: vi.fn(async () => {}), supprimerCampagne: vi.fn(async () => {}),
}))

test('une joueuse commande sa taille', async () => {
  render(withSession(<TenuesPage />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('Survêtements 2027')).toBeInTheDocument()
  await userEvent.selectOptions(screen.getByLabelText('Taille — Survêtement'), 'M')
  await userEvent.type(screen.getByLabelText('Flocage — Survêtement'), 'LÉA 9')
  await userEvent.click(screen.getByRole('button', { name: 'Commander Survêtement' }))
  expect(api.commander).toHaveBeenCalledWith({ article_id: 'a1', member_id: 'm-joueuse', taille: 'M', quantite: 1, flocage: 'LÉA 9' })
  void futur
})

test('le coach lance une commande groupée', async () => {
  render(withSession(<TenuesPage />, { member: memberOf('coach') }))
  await userEvent.click(await screen.findByRole('button', { name: 'Nouvelle commande' }))
  await userEvent.type(screen.getByLabelText('Titre'), 'Sweats du club')
  await userEvent.type(screen.getByLabelText('Date limite'), '2027-01-15')
  await userEvent.type(screen.getByLabelText('Article 1'), 'Sweat')
  await userEvent.type(screen.getByLabelText('Prix 1 (€)'), '30')
  await userEvent.click(screen.getByRole('button', { name: 'Lancer la commande' }))
  expect(api.creerCampagne).toHaveBeenCalledWith('team-1', { titre: 'Sweats du club', date_limite: '2027-01-15', articles: [{ nom: 'Sweat', prix_cents: 3000 }] })
})
