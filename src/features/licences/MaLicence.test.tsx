import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { MaLicence } from './MaLicence'
import * as api from './api'

vi.mock('./api', () => ({ getMaLicence: vi.fn(async () => null), saveMaLicence: vi.fn(async () => {}) }))

test('la joueuse renseigne sa licence et son certificat', async () => {
  render(withSession(<MaLicence />, { member: memberOf('joueuse') }))
  await userEvent.type(await screen.findByLabelText('Numéro de licence'), '2547896321')
  await userEvent.type(screen.getByLabelText('Certificat médical valable jusqu’au'), '2027-09-01')
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(api.saveMaLicence).toHaveBeenCalledWith('m-joueuse', { numero: '2547896321', certificat_jusquau: '2027-09-01' })
})

test('rien pour un parent', () => {
  const { container } = render(withSession(<MaLicence />, { member: memberOf('parent') }))
  expect(container).toBeEmptyDOMElement()
})
