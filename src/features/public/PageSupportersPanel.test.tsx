import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { PageSupportersPanel } from './PageSupportersPanel'
import * as api from './api'

vi.mock('./api', () => ({ getPageState: vi.fn(), ouvrirPage: vi.fn(), fermerPage: vi.fn() }))
vi.mock('../../ui/QrCode', () => ({ QrCode: ({ label }: { label: string }) => <div>{label}</div> }))

test('le coach ouvre la page supporters et obtient le lien et le QR code', async () => {
  vi.mocked(api.getPageState).mockResolvedValue({ public_page: false, public_slug: null })
  render(withSession(<PageSupportersPanel />, { member: memberOf('coach') }))
  await userEvent.click(await screen.findByRole('button', { name: 'Ouvrir la page supporters' }))
  expect(api.ouvrirPage).toHaveBeenCalledWith('team-1', 'simencourt-feminin')
  expect(await screen.findByText(/\/club\/simencourt-feminin$/)).toBeInTheDocument()
  expect(screen.getByText('QR code de la page supporters')).toBeInTheDocument()
})

test('rien pour une joueuse', () => {
  const { container } = render(withSession(<PageSupportersPanel />, { member: memberOf('joueuse') }))
  expect(container).toBeEmptyDOMElement()
})
