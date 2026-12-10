import { MemoryRouter, Routes, Route } from 'react-router'
import { AuthContext, type SessionState } from '../features/auth/AuthProvider'
import type { Role } from '../lib/roles'

export function memberOf(role: Role, extra: Partial<NonNullable<SessionState['member']>> = {}) {
  return { id: 'm-' + role, team_id: 'team-1', user_id: 'u-' + role, role, display_name: 'Test ' + role, ...extra }
}

/** Rendu avec une session factice et un routeur en mémoire. */
export function withSession(ui: React.ReactNode, opts: { session?: boolean; member?: SessionState['member']; path?: string; route?: string } = {}) {
  const value: SessionState = {
    session: opts.session === false ? null : ({ user: { id: 'u-1', email: 'a@b.fr', user_metadata: {} } } as any),
    member: opts.member ?? null,
    loading: false,
    refresh: async () => {},
    equipes: [], changerEquipe: () => {},
  }
  return (
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[opts.path ?? '/test']}>
        <Routes>
          <Route path={opts.route ?? '*'} element={ui} />
          <Route path="/" element={<div>ACCUEIL</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  )
}
