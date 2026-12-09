import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { MaFiche } from './MaFiche'
import * as api from './api'

vi.mock('./api', () => ({ getFiche: vi.fn(), saveFiche: vi.fn() }))

test('la joueuse remplit poste, numéro et contact d\'urgence', async () => {
  vi.mocked(api.getFiche).mockResolvedValue({ poste: null, numero: null, urgence_nom: '', urgence_tel: '' })
  vi.mocked(api.saveFiche).mockResolvedValue(undefined)
  render(withSession(<MaFiche />, { member: memberOf('joueuse') }))
  await userEvent.selectOptions(await screen.findByLabelText('Poste'), 'Gardienne')
  await userEvent.type(screen.getByLabelText('Numéro de maillot'), '1')
  await userEvent.type(screen.getByLabelText('Contact d\'urgence (nom)'), 'Maman')
  await userEvent.type(screen.getByLabelText('Téléphone d\'urgence'), '06 12 34 56 78')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer ma fiche' }))
  expect(api.saveFiche).toHaveBeenCalledWith('m-joueuse', { poste: 'Gardienne', numero: 1, urgence_nom: 'Maman', urgence_tel: '06 12 34 56 78' })
})

test('rien pour un parent', () => {
  const { container } = render(withSession(<MaFiche />, { member: memberOf('parent') }))
  expect(container).toBeEmptyDOMElement()
})
