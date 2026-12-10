import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { MaFiche } from './MaFiche'
import * as api from './api'

vi.mock('./api', () => ({ getFiche: vi.fn(), saveFiche: vi.fn() }))

test('la joueuse remplit poste et numéro (le contact d’urgence a sa propre carte)', async () => {
  vi.mocked(api.getFiche).mockResolvedValue({ poste: null, numero: null, birth_day: null, birth_month: null })
  vi.mocked(api.saveFiche).mockResolvedValue(undefined)
  render(withSession(<MaFiche />, { member: memberOf('joueuse') }))
  await userEvent.selectOptions(await screen.findByLabelText('Poste'), 'Gardienne')
  await userEvent.type(screen.getByLabelText('Numéro de maillot'), '1')
  expect(screen.queryByLabelText('Contact d\'urgence (nom)')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer ma fiche' }))
  expect(api.saveFiche).toHaveBeenCalledWith('m-joueuse', { poste: 'Gardienne', numero: 1, birth_day: null, birth_month: null })
})

test('rien pour un parent', () => {
  const { container } = render(withSession(<MaFiche />, { member: memberOf('parent') }))
  expect(container).toBeEmptyDOMElement()
})

test('anniversaire : jour et mois', async () => {
  vi.mocked(api.getFiche).mockResolvedValue({ poste: null, numero: null, birth_day: null, birth_month: null })
  render(withSession(<MaFiche />, { member: memberOf('joueuse') }))
  await userEvent.selectOptions(await screen.findByLabelText('Jour de naissance'), '14')
  await userEvent.selectOptions(screen.getByLabelText('Mois de naissance'), '2')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer ma fiche' }))
  expect(api.saveFiche).toHaveBeenLastCalledWith('m-joueuse', expect.objectContaining({ birth_day: 14, birth_month: 2 }))
})
