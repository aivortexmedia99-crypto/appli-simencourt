import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { InstallerPage, BandeauInstallation } from './Installer'
import { plateforme, capturerInstallation } from '../../lib/install'

const ua = (s: string) => Object.defineProperty(window.navigator, 'userAgent', { value: s, configurable: true })
const standalone = (v: boolean) => { window.matchMedia = vi.fn((q: string) => ({ matches: q.includes('standalone') ? v : false, media: q, addEventListener() {}, removeEventListener() {} })) as any }
beforeEach(() => { localStorage.clear(); standalone(false) })

test('détection de la plateforme', () => {
  ua('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit Safari'); expect(plateforme()).toBe('ios')
  ua('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120 Mobile'); expect(plateforme()).toBe('android')
  ua('Mozilla/5.0 (Windows NT 10.0) Chrome/120'); expect(plateforme()).toBe('ordinateur')
})

test('iPhone : les étapes Safari, et pourquoi c’est utile', () => {
  ua('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit Safari')
  render(<MemoryRouter><InstallerPage /></MemoryRouter>)
  expect(screen.getByText(/Sur l’écran d’accueil/)).toBeInTheDocument()
  expect(screen.getByText(/les notifications ne marchent qu’une fois l’appli installée/)).toBeInTheDocument()
})

test('Android : le bouton installe directement', async () => {
  ua('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120 Mobile')
  const prompt = vi.fn(async () => {})
  capturerInstallation()
  window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'), { prompt, userChoice: Promise.resolve({ outcome: 'accepted' }) }))
  render(<MemoryRouter><InstallerPage /></MemoryRouter>)
  await userEvent.click(screen.getByRole('button', { name: 'Installer l’appli' }))
  expect(prompt).toHaveBeenCalled()
})

test('le bandeau disparaît une fois l’appli installée ou masquée', async () => {
  ua('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit Safari')
  const { unmount } = render(<MemoryRouter><BandeauInstallation /></MemoryRouter>)
  await userEvent.click(screen.getByRole('button', { name: 'Masquer' }))
  expect(screen.queryByText(/Installe l’appli/)).not.toBeInTheDocument()
  unmount()
  render(<MemoryRouter><BandeauInstallation /></MemoryRouter>)
  expect(screen.queryByText(/Installe l’appli/)).not.toBeInTheDocument()
  standalone(true); localStorage.clear()
  render(<MemoryRouter><BandeauInstallation /></MemoryRouter>)
  expect(screen.queryByText(/Installe l’appli/)).not.toBeInTheDocument()
})
