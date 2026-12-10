import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabase'
import type { Role } from '../../lib/roles'
import type { Bureau } from '../../lib/bureau'

export type Member = { id: string; team_id: string; user_id: string; role: Role; display_name: string; bureau?: Bureau | null }
export type Equipe = { team_id: string; name: string; role: Role; creee_par_moi?: boolean }
export type SessionState = {
  session: Session | null; member: Member | null; loading: boolean; refresh: () => Promise<void>
  /** Toutes les équipes de la personne (une seule le plus souvent). */
  equipes: Equipe[]; changerEquipe: (teamId: string) => void
}

export const AuthContext = createContext<SessionState>({ session: null, member: null, loading: true, refresh: async () => {}, equipes: [], changerEquipe: () => {} })

export function useSession(): SessionState {
  return useContext(AuthContext)
}

type Copie = { membres: Member[]; noms: Record<string, string>; miennes?: string[] }
const lire = <T,>(k: string): T | null => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : null } catch { return null } }
const ecrire = (k: string, v: unknown) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)) } catch { /* stockage indisponible */ } }

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [copie, setCopie] = useState<Copie>({ membres: [], noms: {} })
  const [active, setActive] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const loadMember = useCallback(async (s: Session | null) => {
    if (!s) { setCopie({ membres: [], noms: {} }); return }
    const cle = 'membres-' + s.user.id
    setActive(lire<string>('equipe-active-' + s.user.id))
    const { data, error } = await supabase.from('members_public').select('id, team_id, user_id, role, display_name, bureau')
      .eq('user_id', s.user.id).order('created_at')
    if (error) {
      // Pas de réseau (au stade…) : on garde le dernier profil connu pour que l'appli reste utilisable.
      setCopie(lire<Copie>(cle) ?? { membres: [], noms: {} })
      return
    }
    const membres = (data as Member[]) ?? []
    let noms: Record<string, string> = {}
    let miennes: string[] = []
    if (membres.length > 1) {
      const { data: t } = await supabase.from('teams').select('id, name, creee_par').in('id', membres.map((m) => m.team_id))
      const l = (t ?? []) as { id: string; name: string; creee_par?: string | null }[]
      noms = Object.fromEntries(l.map((x) => [x.id, x.name]))
      miennes = l.filter((x) => x.creee_par === s.user.id).map((x) => x.id)
    }
    const c = { membres, noms, miennes }
    ecrire(cle, membres.length ? c : null)
    setCopie(c)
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
  const changerEquipe = useCallback((teamId: string) => {
    setActive(teamId)
    if (session) ecrire('equipe-active-' + session.user.id, teamId)
  }, [session])

  const member = copie.membres.find((m) => m.team_id === active) ?? copie.membres[0] ?? null
  const equipes = copie.membres.map((m) => ({ team_id: m.team_id, name: copie.noms[m.team_id] ?? 'Mon équipe', role: m.role, creee_par_moi: copie.miennes?.includes(m.team_id) ?? false }))
  return <AuthContext.Provider value={{ session, member, loading, refresh, equipes, changerEquipe }}>{children}</AuthContext.Provider>
}
