import { useEffect, useState } from 'react'
import { useSession } from '../auth/AuthProvider'
import { can, ROLE_LABELS, type Role } from '../../lib/roles'
import { listMembers, setRole, removeMember, type Membre } from './api'
import { listFiches, listUrgences, type FichePublique } from '../fiche/api'

const ROLES: Role[] = ['coach', 'arbitre', 'joueuse', 'parent']
const MESSAGES: Record<string, string> = { dernier_coach: "Il faut au moins un coach ou dirigeant dans l'équipe." }

export function MembresPage() {
  const { member, refresh } = useSession()
  const [list, setList] = useState<Membre[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [fiches, setFiches] = useState<Map<string, FichePublique>>(new Map())
  const [urgences, setUrgences] = useState<Map<string, string>>(new Map())
  const isCoach = !!member && can(member.role, 'inviter')

  useEffect(() => {
    if (!member) return
    listMembers(member.team_id).then(setList)
    listFiches().then(setFiches).catch(() => {})
    if (member.role === 'coach') listUrgences().then(setUrgences).catch(() => {})
  }, [member])
  if (!member) return null

  async function changeRole(m: Membre, role: Role) {
    setError(null)
    setList((l) => l!.map((x) => (x.id === m.id ? { ...x, role } : x)))
    try {
      await setRole(m.id, role)
      if (m.id === member!.id) await refresh()
    } catch (e) {
      setList((l) => l!.map((x) => (x.id === m.id ? { ...x, role: m.role } : x)))
      setError(MESSAGES[(e as Error).message] ?? "Le changement n'est pas passé, réessaie.")
    }
  }

  async function remove(m: Membre) {
    if (!window.confirm(`Retirer ${m.display_name} de l'équipe ?`)) return
    setError(null)
    try { await removeMember(m.id); setList((l) => l!.filter((x) => x.id !== m.id)) } catch (e) {
      setError(MESSAGES[(e as Error).message] ?? "Le retrait n'est pas passé, réessaie.")
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold">Membres de l'équipe</h2>
      {error && <p role="alert" className="rounded-xl bg-rose/20 p-3 text-sm">{error}</p>}
      {list === null ? <p className="text-white/60">Chargement…</p> : (
        <ul className="divide-y divide-white/10 rounded-xl bg-navy-light">
          {list.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-2 px-4 py-3">
              <span>
                <span className="block font-medium">{fiches.get(m.id)?.numero ? `#${fiches.get(m.id)!.numero} ` : ''}{m.display_name}</span>
                {fiches.get(m.id)?.poste && <span className="block text-xs text-white/60">{fiches.get(m.id)!.poste}</span>}
                {urgences.get(m.id) && <span className="block text-xs text-white/60">🚑 {urgences.get(m.id)}</span>}
              </span>
              {isCoach ? (
                <span className="flex items-center gap-2">
                  <select aria-label={`Rôle de ${m.display_name}`} value={m.role}
                    onChange={(e) => changeRole(m, e.target.value as Role)}
                    className="rounded-lg bg-white px-2 py-2 text-sm text-navy">
                    {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                  </select>
                  {m.id !== member.id && (
                    <button aria-label={`Retirer ${m.display_name}`} onClick={() => remove(m)}
                      className="rounded-lg bg-white/10 px-2 py-2 text-sm">✕</button>
                  )}
                </span>
              ) : <span className="text-sm text-white/70">{ROLE_LABELS[m.role]}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
