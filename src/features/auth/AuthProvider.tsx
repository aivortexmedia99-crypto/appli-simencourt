import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabase'
import type { Role } from '../../lib/roles'
import type { Bureau } from '../../lib/bureau'

export type Member = { id: string; team_id: string; user_id: string; role: Role; display_name: string; bureau?: Bureau | null }
export type SessionState = { session: Session | null; member: Member | null; loading: boolean; refresh: () => Promise<void> }

export const AuthContext = createContext<SessionState>({ session: null, member: null, loading: true, refresh: async () => {} })

export function useSession(): SessionState {
  return useContext(AuthContext)
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [member, setMember] = useState<Member | null>(null)
  const [loading, setLoading] = useState(true)

  const loadMember = useCallback(async (s: Session | null) => {
    if (!s) { setMember(null); return }
    const { data } = await supabase.from('members_public').select('id, team_id, user_id, role, display_name, bureau')
      .eq('user_id', s.user.id).limit(1).maybeSingle()
    setMember((data as Member) ?? null)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      await loadMember(data.session)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, s) => {
      setSession(s)
      loadMember(s)
    })
    return () => sub.subscription.unsubscribe()
  }, [loadMember])

  const refresh = useCallback(() => loadMember(session), [loadMember, session])

  return <AuthContext.Provider value={{ session, member, loading, refresh }}>{children}</AuthContext.Provider>
}
