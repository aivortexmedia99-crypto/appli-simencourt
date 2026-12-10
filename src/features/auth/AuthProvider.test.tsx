import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthProvider, useSession } from './AuthProvider'

const s = { user: { id: 'u1' } }
const seniors = { id: 'm1', team_id: 't1', user_id: 'u1', role: 'coach', display_name: 'David', bureau: null }
const u15 = { id: 'm2', team_id: 't2', user_id: 'u1', role: 'coach', display_name: 'David', bureau: null }
let membres: { data: unknown; error: unknown } = { data: [seniors], error: null }
vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: s } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) },
    from: (t: string) => t === 'teams'
      ? { select: () => ({ in: async () => ({ data: [{ id: 't1', name: 'Seniors F' }, { id: 't2', name: 'U15 F' }], error: null }) }) }
      : { select: () => ({ eq: () => ({ order: async () => membres }) }) },
  },
}))

function Qui() {
  const { member, loading, equipes, changerEquipe } = useSession()
  return <>
    <p>{loading ? '…' : member ? `${member.display_name} @ ${member.team_id}` : 'personne'}</p>
    {equipes.map((e) => <button key={e.team_id} onClick={() => changerEquipe(e.team_id)}>{e.name}</button>)}
  </>
}

beforeEach(() => localStorage.clear())

test('sans réseau, on reste connecté avec le dernier profil connu', async () => {
  membres = { data: [seniors], error: null }
  const { unmount } = render(<AuthProvider><Qui /></AuthProvider>)
  expect(await screen.findByText('David @ t1')).toBeInTheDocument()
  unmount()
  membres = { data: null, error: { message: 'TypeError: Failed to fetch' } }
  render(<AuthProvider><Qui /></AuthProvider>)
  expect(await screen.findByText('David @ t1')).toBeInTheDocument()
})

test('un vrai « pas membre » n’utilise pas la copie', async () => {
  membres = { data: [], error: null }
  render(<AuthProvider><Qui /></AuthProvider>)
  expect(await screen.findByText('personne')).toBeInTheDocument()
})

test('plusieurs équipes : on passe de l’une à l’autre et le choix est gardé', async () => {
  membres = { data: [seniors, u15], error: null }
  const { unmount } = render(<AuthProvider><Qui /></AuthProvider>)
  expect(await screen.findByText('David @ t1')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'U15 F' }))
  expect(await screen.findByText('David @ t2')).toBeInTheDocument()
  unmount()
  render(<AuthProvider><Qui /></AuthProvider>)
  expect(await screen.findByText('David @ t2')).toBeInTheDocument()
})
