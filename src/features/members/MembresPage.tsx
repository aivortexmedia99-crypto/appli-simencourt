import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { InvitesPanel } from '../invites/InvitesPanel'
import { listAbsencesEquipe, type Absence } from '../absences/api'
import { absenceLabel } from '../absences/format'
import { Initials, Loading, PageHeader } from '../../ui/PageHeader'
import { can, ROLE_LABELS, type Role } from '../../lib/roles'
import { listMembers, setRole, setBureau, removeMember, listLiens, lier, delier, type Lien, type Membre } from './api'
import { BUREAUX, BUREAU_LABELS, type Bureau } from '../../lib/bureau'
import { listFiches, listUrgences, type FichePublique } from '../fiche/api'
import { blesseesActives } from '../sante/api'

const ROLES: Role[] = ['coach', 'arbitre', 'joueuse', 'parent']
const SELECT = 'max-w-full rounded-lg bg-white/[0.07] py-1 pl-2 pr-1 text-xs font-semibold text-white/90 ring-1 ring-inset ring-line outline-none focus:ring-rose'
const MESSAGES: Record<string, string> = {
  dernier_coach: "Il faut au moins un coach ou dirigeant dans l'équipe.",
  bureau_pris: 'Cette fonction est déjà attribuée : retire-la d’abord à l’autre personne.',
}

export function MembresPage() {
  const { member, refresh } = useSession()
  const [list, setList] = useState<Membre[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [fiches, setFiches] = useState<Map<string, FichePublique>>(new Map())
  const [urgences, setUrgences] = useState<Map<string, string>>(new Map())
  const [blessees, setBlessees] = useState<Map<string, string>>(new Map())
  const [absences, setAbsences] = useState<Absence[]>([])
  const [liens, setLiens] = useState<Lien[]>([])
  const isCoach = !!member && can(member.role, 'inviter')

  useEffect(() => {
    if (!member) return
    listMembers(member.team_id).then(setList)
    listFiches().then(setFiches).catch(() => {})
    listLiens().then(setLiens).catch(() => {})
    if (member.role === 'coach') {
      listUrgences().then(setUrgences).catch(() => {})
      blesseesActives(member.team_id).then(setBlessees).catch(() => {})
      listAbsencesEquipe(member.team_id).then(setAbsences).catch(() => {})
    }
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

  async function changeBureau(m: Membre, bureau: Bureau | null) {
    setError(null)
    setList((l) => l!.map((x) => (x.id === m.id ? { ...x, bureau } : x)))
    try {
      await setBureau(m.id, bureau)
      if (m.id === member!.id) await refresh()
    } catch (e) {
      setList((l) => l!.map((x) => (x.id === m.id ? { ...x, bureau: m.bureau } : x)))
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

  const groupes: [string, Role[]][] = [['Staff', ['coach']], ['Joueuses', ['joueuse']], ['Arbitres', ['arbitre']], ['Parents', ['parent']]]
  return (
    <section className="space-y-6">
      <PageHeader title="Effectif" kicker={list ? `${list.length} membres` : undefined} back="/equipe" />
      {error && <p role="alert" className="rounded-2xl bg-rose/15 p-4 text-sm ring-1 ring-inset ring-rose/30">{error}</p>}
      {list === null ? <Loading /> : groupes.map(([titre, roles]) => {
        const gens = list.filter((m) => roles.includes(m.role))
        if (gens.length === 0) return null
        return (
          <div key={titre}>
            <h3 className="eyebrow mb-2 px-1">{titre} · {gens.length}</h3>
            <ul className="list-group">
              {gens.map((m) => {
                const f = fiches.get(m.id)
                return (
                  <li key={m.id} className="flex items-center gap-3 px-4 py-3">
                    {f?.numero
                      ? <span role="img" aria-label={`Numéro ${f.numero}`} className="num flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose/15 text-lg font-bold text-rose ring-1 ring-inset ring-rose/30">{f.numero}</span>
                      : <Initials name={m.display_name} />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{m.display_name}</span>
                      {f?.poste && <span className="block truncate text-xs text-mist">{f.poste}</span>}
                      {blessees.get(m.id) && <span className="block truncate text-xs font-semibold text-rose">🩹 Blessée ({blessees.get(m.id)!.toLowerCase()})</span>}
                      {urgences.get(m.id) && <span className="block truncate text-xs text-mist">🚑 {urgences.get(m.id)}</span>}
                      {m.role === 'parent' && (() => {
                        const filles = liens.filter((l) => l.parent_id === m.id).map((l) => list.find((x) => x.id === l.joueuse_id)).filter((x): x is Membre => !!x)
                        const libres = list.filter((x) => x.role === 'joueuse' && !filles.some((f) => f.id === x.id))
                        return (
                          <span className="mt-1 flex flex-wrap items-center gap-1.5">
                            {filles.map((f) => (
                              <span key={f.id} className="inline-flex items-center gap-1 rounded-full bg-white/10 py-0.5 pl-2 pr-1 text-[11px] font-semibold">
                                Parent de {f.display_name}
                                {isCoach && <button aria-label={`Retirer le lien ${m.display_name} – ${f.display_name}`} className="rounded-full p-0.5 text-mist hover:text-white"
                                  onClick={async () => { await delier(m.id, f.id); setLiens((x) => x.filter((l) => !(l.parent_id === m.id && l.joueuse_id === f.id))) }}><X size={12} /></button>}
                              </span>
                            ))}
                            {isCoach && libres.length > 0 && (
                              <select aria-label={`Rattacher ${m.display_name} à une joueuse`} value="" className={SELECT}
                                onChange={async (e) => {
                                  const j = e.target.value; if (!j) return
                                  try { await lier(m.id, j); setLiens((x) => [...x, { parent_id: m.id, joueuse_id: j }]) } catch { setError("Le rattachement n'est pas passé, réessaie.") }
                                }}>
                                <option value="">+ Parent de…</option>
                                {libres.map((j) => <option key={j.id} value={j.id}>{j.display_name}</option>)}
                              </select>
                            )}
                          </span>
                        )
                      })()}
                      {absences.filter((a) => a.member_id === m.id).map((a) => (
                        <span key={a.id} className="mt-1 mr-1 inline-block rounded-full bg-draw/15 px-2 py-0.5 text-[11px] font-semibold text-draw ring-1 ring-inset ring-draw/30">{absenceLabel(a)}</span>
                      ))}
                      {!isCoach && m.bureau && <span className="mt-1 inline-block rounded-full bg-rose/15 px-2 py-0.5 text-[11px] font-semibold text-rose ring-1 ring-inset ring-rose/30">{BUREAU_LABELS[m.bureau]}</span>}
                      {isCoach && (
                        <span className="mt-1.5 flex flex-wrap gap-1.5">
                          <select aria-label={`Rôle de ${m.display_name}`} value={m.role}
                            onChange={(e) => changeRole(m, e.target.value as Role)} className={SELECT}>
                            {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                          </select>
                          <select aria-label={`Fonction au club de ${m.display_name}`} value={m.bureau ?? ''}
                            onChange={(e) => changeBureau(m, (e.target.value || null) as Bureau | null)} className={SELECT}>
                            <option value="">Pas au bureau</option>
                            {BUREAUX.map((b) => <option key={b} value={b}>{BUREAU_LABELS[b]}</option>)}
                          </select>
                        </span>
                      )}
                    </span>
                    {!isCoach && <span className="chip shrink-0">{ROLE_LABELS[m.role]}</span>}
                    {isCoach && m.id !== member.id && (
                      <button aria-label={`Retirer ${m.display_name}`} onClick={() => remove(m)}
                        className="shrink-0 rounded-full p-2 text-mist hover:bg-white/10 hover:text-white"><X size={17} /></button>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
      <InvitesPanel />
    </section>
  )
}
