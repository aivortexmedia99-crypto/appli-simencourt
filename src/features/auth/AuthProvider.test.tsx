import { render, screen } from '@testing-library/react'
import { AuthProvider, useSession } from './AuthProvider'

const s = { user: { id: 'u1' } }
let membre: { data: unknown; error: unknown } = { data: { id: 'm1', team_id: 't1', user_id: 'u1', role: 'coach', display_name: 'David', bureau: null }, error: null }
vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: s } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) },
    from: () => ({ select: () => ({ eq: () => ({ limit: () => ({ maybeSingle: async () => membre }) }) }) }),
  },
}))

function Qui() { const { member, loading } = useSession(); return <p>{loading ? '…' : member?.display_name ?? 'personne'}</p> }

test('sans réseau, on reste connecté avec le dernier profil connu', async () => {
  localStorage.clear()
  const { unmount } = render(<AuthProvider><Qui /></AuthProvider>)
  expect(await screen.findByText('David')).toBeInTheDocument()
  unmount()
  membre = { data: null, error: { message: 'TypeError: Failed to fetch' } }
  render(<AuthProvider><Qui /></AuthProvider>)
  expect(await screen.findByText('David')).toBeInTheDocument()
})

test('un vrai « pas membre » n’utilise pas la copie', async () => {
  membre = { data: null, error: null }
  render(<AuthProvider><Qui /></AuthProvider>)
  expect(await screen.findByText('personne')).toBeInTheDocument()
})
