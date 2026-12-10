import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { cle, urlVisuel } from '../../lib/visuels'
import { useSession } from '../auth/AuthProvider'
import { appliquerCouleur } from '../../lib/couleur'

type Visuel = { url: string; logo: boolean }
type Etat = { visuel: (nom: string) => Visuel | null; photoEquipe: string | null; couleur: string | null; recharger: () => void }
export const VisuelsContext = createContext<Etat>({ visuel: () => null, photoEquipe: null, couleur: null, recharger: () => {} })
export const useVisuels = () => useContext(VisuelsContext)

/** Photos des membres, logos des clubs adverses et photo d'équipe, chargés une fois par équipe. */
export function VisuelsProvider({ children }: { children: React.ReactNode }) {
  const { member } = useSession()
  const [carte, setCarte] = useState<Map<string, Visuel>>(new Map())
  const [photo, setPhoto] = useState<string | null>(null)
  const [couleur, setCouleur] = useState<string | null>(null)
  const recharger = useCallback(() => {
    if (!member) return
    Promise.all([
      supabase.from('members_public').select('display_name, avatar_path').eq('team_id', member.team_id).not('avatar_path', 'is', null),
      supabase.from('logos_adversaires').select('adversaire, path').eq('team_id', member.team_id),
      supabase.from('teams').select('photo_path, couleur').eq('id', member.team_id).maybeSingle(),
    ]).then(([m, l, t]) => {
      const c = new Map<string, Visuel>()
      for (const x of (l.data ?? []) as { adversaire: string; path: string }[]) c.set(cle(x.adversaire), { url: urlVisuel(x.path), logo: true })
      for (const x of (m.data ?? []) as { display_name: string; avatar_path: string }[]) c.set(cle(x.display_name), { url: urlVisuel(x.avatar_path), logo: false })
      setCarte(c)
      const td = t.data as { photo_path?: string | null; couleur?: string | null } | null
      setPhoto(td?.photo_path ? urlVisuel(td.photo_path) : null)
      setCouleur(td?.couleur ?? null)
      appliquerCouleur(td?.couleur ?? null)
    }).catch(() => {})
  }, [member])
  useEffect(recharger, [recharger])
  const visuel = useCallback((nom: string) => carte.get(cle(nom)) ?? null, [carte])
  return <VisuelsContext.Provider value={{ visuel, photoEquipe: photo, couleur, recharger }}>{children}</VisuelsContext.Provider>
}
