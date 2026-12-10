import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { Initials } from '../../ui/PageHeader'
import { VisuelsContext } from './VisuelsProvider'
import { MaPhoto } from './MaPhoto'
import * as lib from '../../lib/visuels'

vi.mock('../../lib/visuels', async (orig) => ({ ...(await orig<typeof import('../../lib/visuels')>()),
  preparerImage: vi.fn(async () => new Blob(['x'], { type: 'image/jpeg' })), envoyerVisuel: vi.fn(async () => {}), enregistrerMaPhoto: vi.fn(async () => {}) }))

const ctx = (m: Record<string, { url: string; logo: boolean }>) => ({ visuel: (n: string) => m[lib.cle(n)] ?? null, photoEquipe: null as string | null, couleur: null, recharger: vi.fn() })

test('la photo remplace les initiales, et le logo du club adverse aussi', () => {
  render(<VisuelsContext.Provider value={ctx({ [lib.cle('Léa Martin')]: { url: 'https://cdn/lea.jpg', logo: false }, [lib.cle('BARLIN AS')]: { url: 'https://cdn/barlin.png', logo: true } })}>
    <Initials name="Léa Martin" /><Initials name="Barlin AS" /><Initials name="Inès D." />
  </VisuelsContext.Provider>)
  const imgs = document.querySelectorAll('img')
  expect(imgs[0]).toHaveAttribute('src', 'https://cdn/lea.jpg')
  expect(imgs[1]).toHaveAttribute('src', 'https://cdn/barlin.png')
  expect(screen.getByText('ID')).toBeInTheDocument()
})

test('ajouter sa photo de profil', async () => {
  const v = ctx({})
  render(withSession(<VisuelsContext.Provider value={v}><MaPhoto /></VisuelsContext.Provider>, { member: memberOf('joueuse') }))
  await userEvent.upload(screen.getByLabelText('Choisir une photo'), new File(['x'], 'moi.jpg', { type: 'image/jpeg' }))
  expect(lib.envoyerVisuel).toHaveBeenCalledWith(expect.stringMatching(/^avatars\/team-1\/m-joueuse\/.+\.jpg$/), expect.any(Blob))
  expect(lib.enregistrerMaPhoto).toHaveBeenCalledWith('team-1', expect.stringMatching(/^avatars\/team-1\/m-joueuse\//))
  expect(v.recharger).toHaveBeenCalled()
})

test('la photo d’équipe s’affiche en fond de l’accueil', async () => {
  const { FondEquipe } = await import('./FondEquipe')
  const { container, rerender } = render(<VisuelsContext.Provider value={{ ...ctx({}), photoEquipe: null }}><FondEquipe /></VisuelsContext.Provider>)
  expect(container).toBeEmptyDOMElement()
  rerender(<VisuelsContext.Provider value={{ ...ctx({}), photoEquipe: 'https://cdn/equipe.jpg' }}><FondEquipe /></VisuelsContext.Provider>)
  expect(container.querySelector('img')).toHaveAttribute('src', 'https://cdn/equipe.jpg')
})
