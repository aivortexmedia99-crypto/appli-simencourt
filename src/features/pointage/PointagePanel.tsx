import { vibrer } from '../../lib/haptique'
import { useEffect, useState } from 'react'
import { UserCheck } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { listPointage, pointer, type Pointage } from './api'

/** Pointage des présences réelles (coach), pré-rempli avec les réponses « présente ». */
export function PointagePanel({ eventId }: { eventId: string }) {
  const { member } = useSession()
  const [p, setP] = useState<Pointage | null>(null)
  const [etat, setEtat] = useState<Map<string, boolean>>(new Map())
  const [err, setErr] = useState<string | null>(null)
  const coach = member?.role === 'coach'
  useEffect(() => {
    if (!coach) return
    listPointage(member!.team_id, eventId).then((x) => {
      setP(x)
      setEtat(new Map(x.joueuses.map((j) => [j.id, x.presences.get(j.id) ?? x.prevues.has(j.id)])))
    }).catch(() => {})
  }, [coach, member, eventId])
  if (!coach || !p || p.joueuses.length === 0) return null
  const n = [...etat.values()].filter(Boolean).length
  const enregistrer = async (m: Map<string, boolean>) => {
    vibrer('tap')
    setEtat(m); setErr(null)
    try { await pointer(eventId, p.joueuses.map((j) => ({ member_id: j.id, present: !!m.get(j.id) }))) } catch { setErr("Le pointage n'est pas passé, réessaie.") }
  }
  return (
    <section className="card space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="display flex items-center gap-2 text-xl"><UserCheck size={20} className="text-rose" />Pointage</p>
        <span className="num text-lg font-bold">{`${n} / ${p.joueuses.length} présentes`}</span>
      </div>
      <ul className="divide-y divide-line">
        {p.joueuses.map((j) => (
          <li key={j.id}>
            <label className="flex items-center justify-between gap-3 py-2.5">
              <span className="truncate">{j.display_name}</span>
              <input type="checkbox" className="switch" aria-label={`${j.display_name} présente`} checked={!!etat.get(j.id)}
                onChange={(e) => enregistrer(new Map(etat).set(j.id, e.target.checked))} />
            </label>
          </li>
        ))}
      </ul>
      {err && <p role="alert" className="text-sm text-rose">{err}</p>}
      <p className="text-xs text-mist">Pré-coché d'après les réponses. Sert à calculer l'assiduité dans Stats.</p>
    </section>
  )
}
