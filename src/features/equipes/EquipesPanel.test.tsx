import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthContext, type SessionState } from '../auth/AuthProvider'
import { memberOf } from '../../test/session'
import { EquipesPanel } from './EquipesPanel'
import * as api from './api'

vi.mock('./api', () => ({ creerEquipe: vi.fn(async () => 't2'), supprimerEquipe: vi.fn(async () => {}) }))

const ctx = (over: Partial<SessionState>): SessionState => ({ session: null, member: memberOf('coach'), loading: false, refresh: vi.fn(async () => {}), equipes: [], changerEquipe: vi.fn(), ...over })

test('changer d’équipe quand on en a plusieurs', async () => {
  const v = ctx({ equipes: [{ team_id: 'team-1', name: 'Seniors F', role: 'coach' }, { team_id: 't2', name: 'U15 F', role: 'coach' }] })
  render(<AuthContext.Provider value={v}><EquipesPanel /></AuthContext.Provider>)
  await userEvent.selectOptions(screen.getByLabelText('Équipe affichée'), 't2')
  expect(v.changerEquipe).toHaveBeenCalledWith('t2')
})

test('le coach crée une autre équipe du club et y bascule', async () => {
  const v = ctx({ equipes: [{ team_id: 'team-1', name: 'Seniors F', role: 'coach' }] })
  render(<AuthContext.Provider value={v}><EquipesPanel /></AuthContext.Provider>)
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter une équipe du club' }))
  await userEvent.type(screen.getByLabelText('Nom de l’équipe'), 'U15 F')
  await userEvent.click(screen.getByRole('button', { name: 'Créer l’équipe' }))
  expect(api.creerEquipe).toHaveBeenCalledWith('U15 F')
  expect(v.refresh).toHaveBeenCalled()
  expect(v.changerEquipe).toHaveBeenCalledWith('t2')
})

test('rien pour une joueuse d’une seule équipe', () => {
  const { container } = render(<AuthContext.Provider value={ctx({ member: memberOf('joueuse'), equipes: [{ team_id: 'team-1', name: 'x', role: 'joueuse' }] })}><EquipesPanel /></AuthContext.Provider>)
  expect(container).toBeEmptyDOMElement()
})

test('supprimer une équipe qu’on a créée, après avoir retapé son nom', async () => {
  const v = ctx({ equipes: [{ team_id: 'team-1', name: 'Simencourt Féminin FC', role: 'coach' }, { team_id: 't2', name: 'Sénior', role: 'coach', creee_par_moi: true }] })
  render(<AuthContext.Provider value={v}><EquipesPanel /></AuthContext.Provider>)
  expect(screen.queryByRole('button', { name: 'Supprimer l’équipe Simencourt Féminin FC' })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Supprimer l’équipe Sénior' }))
  const ok = screen.getByRole('button', { name: 'Supprimer définitivement' })
  expect(ok).toBeDisabled()
  await userEvent.type(screen.getByLabelText('Retape « Sénior » pour confirmer'), 'Sénior')
  await userEvent.click(ok)
  expect(api.supprimerEquipe).toHaveBeenCalledWith('t2')
  expect(v.refresh).toHaveBeenCalled()
  expect(v.changerEquipe).toHaveBeenCalledWith('team-1')
})
