import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { appliquerCouleur, COULEURS } from './couleur'
import { vibrer, vibrationsActives, activerVibrations } from './haptique'
import { Empty } from '../ui/PageHeader'
import { CouleurEquipe } from '../features/visuels/CouleurEquipe'
import { withSession, memberOf } from '../test/session'
import { VisuelsContext } from '../features/visuels/VisuelsProvider'

beforeEach(() => { localStorage.clear(); document.documentElement.removeAttribute('style') })

test('couleur d’équipe appliquée à tout le thème', () => {
  appliquerCouleur('#3B82F6')
  expect(document.documentElement.style.getPropertyValue('--color-rose')).toBe('#3B82F6')
  appliquerCouleur(null)
  expect(document.documentElement.style.getPropertyValue('--color-rose')).toBe('')
  appliquerCouleur('url(x)')
  expect(document.documentElement.style.getPropertyValue('--color-rose')).toBe('')
})

test('vibrations : courtes, et coupables', () => {
  const v = vi.fn(); Object.defineProperty(navigator, 'vibrate', { value: v, configurable: true })
  vibrer('succes'); expect(v).toHaveBeenLastCalledWith([12, 40, 18])
  activerVibrations(false); expect(vibrationsActives()).toBe(false)
  vibrer('succes'); expect(v).toHaveBeenCalledTimes(1)
})

test('les pages vides ont une illustration aux couleurs du club', () => {
  render(<Empty>Rien ici.</Empty>)
  expect(document.querySelector('svg[data-illustration]')).not.toBeNull()
  expect(screen.getByText('Rien ici.')).toBeInTheDocument()
})

test('le coach choisit la couleur de son équipe', async () => {
  const save = vi.fn(async () => {})
  render(withSession(<VisuelsContext.Provider value={{ visuel: () => null, photoEquipe: null, couleur: null, recharger: vi.fn() }}><CouleurEquipe enregistrer={save} /></VisuelsContext.Provider>, { member: memberOf('coach') }))
  await userEvent.click(screen.getByRole('radio', { name: 'Bleu' }))
  expect(save).toHaveBeenCalledWith('team-1', COULEURS.find((c) => c.nom === 'Bleu')!.hex)
})
