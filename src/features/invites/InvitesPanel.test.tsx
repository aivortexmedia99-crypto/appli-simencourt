import { render, screen } from '@testing-library/react'
import { withSession, memberOf } from '../../test/session'
import { InvitesPanel } from './InvitesPanel'

vi.mock('./api', () => ({
  getOrCreateInvite: vi.fn(async (_team: string, role: string) => 'tok-' + role),
}))

test('un lien par rôle avec partage WhatsApp', async () => {
  render(withSession(<InvitesPanel />, { member: memberOf('coach') }))
  for (const label of ['Joueuse', 'Parent', 'Arbitre']) {
    expect(await screen.findByText(label)).toBeInTheDocument()
  }
  const links = await screen.findAllByRole('link', { name: /WhatsApp/ })
  expect(links).toHaveLength(3)
  for (const l of links) expect(l.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/\?text=/)
  expect(decodeURIComponent(links[0].getAttribute('href')!)).toContain('/rejoindre/tok-joueuse')
})

test('rien pour une joueuse', () => {
  const { container } = render(withSession(<InvitesPanel />, { member: memberOf('joueuse') }))
  expect(container).toBeEmptyDOMElement()
})

test('QR code du lien d’invitation à scanner', async () => {
  const userEvent = (await import('@testing-library/user-event')).default
  render(withSession(<InvitesPanel />, { member: memberOf('coach') }))
  await userEvent.click((await screen.findAllByRole('button', { name: /QR code/ }))[0])
  expect(await screen.findByRole('img', { name: 'QR code d’invitation Joueuse' })).toBeInTheDocument()
})
