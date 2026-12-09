import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { useSession } from '../auth/AuthProvider'
import { formatKickoff } from '../../lib/dates'
import { FORMATIONS, slotsFor } from './formations'
import * as api from './api'
import type { EventLite } from '../match/api'
import { shareCompoImage } from './shareImage'

export function CompoPage() {
  const { id = '' } = useParams()
  const { member } = useSession()
  const [ev, setEv] = useState<EventLite | null>(null)
  const [joueuses, setJoueuses] = useState<api.JoueuseChoix[]>([])
  const [formation, setFormation] = useState('')
  const [placements, setPlacements] = useState<Record<string, string>>({})
  const [slot, setSlot] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const isCoach = member?.role === 'coach'

  useEffect(() => {
    if (!member) return
    Promise.all([api.getEventLite(id), api.getCompo(id), api.listJoueuses(member.team_id, id)]).then(([e, c, j]) => {
      setEv(e); setJoueuses(j)
      setFormation(c?.formation ?? FORMATIONS[e?.format ?? 'a11'][0])
      setPlacements(c?.placements ?? {})
    })
  }, [id, member])

  const names = useMemo(() => new Map(joueuses.map((j) => [j.id, j.display_name])), [joueuses])
  const slots = formation ? slotsFor(formation) : []
  const placed = new Set(Object.values(placements))

  if (!ev || !formation) return <p className="text-white/60">Chargement…</p>
  const title = `Compo · ${ev.opponent ? 'vs ' + ev.opponent : 'Match'}`

  function changeFormation(f: string) {
    const ids = new Set(slotsFor(f).map((s) => s.id))
    setFormation(f)
    setPlacements((p) => Object.fromEntries(Object.entries(p).filter(([k]) => ids.has(k))))
  }
  function place(memberId: string | null) {
    if (!slot) return
    setPlacements((p) => {
      const next = Object.fromEntries(Object.entries(p).filter(([k, v]) => k !== slot && v !== memberId))
      if (memberId) next[slot] = memberId
      return next
    })
    setSlot(null)
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="text-sm text-white/60">{formatKickoff(ev.starts_at)} · {ev.format === 'a8' ? 'à 8' : 'à 11'}</p>
      </div>
      {isCoach && (
        <label className="block text-sm">Formation
          <select value={formation} onChange={(e) => changeFormation(e.target.value)} className="mt-1 w-full rounded-xl bg-white px-3 py-3 text-navy">
            {FORMATIONS[ev.format].map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </label>
      )}

      <div className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-xl border-2 border-white/70 bg-emerald-700">
        <div className="absolute inset-x-0 top-1/2 border-t-2 border-white/60" />
        <div className="absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/60" />
        {slots.map((s) => {
          const who = placements[s.id]
          return (
            <button key={s.id} type="button" aria-label={`Poste ${s.label}${s.label === 'G' ? '' : ' ' + s.id}`} disabled={!isCoach}
              onClick={() => setSlot(s.id)} style={{ left: `${s.x}%`, top: `${s.y}%` }}
              className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center ${slot === s.id ? 'scale-110' : ''}`}>
              <span className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold ${who ? 'bg-rose' : 'bg-white/30'} ${slot === s.id ? 'ring-4 ring-white' : ''}`}>{s.label}</span>
              <span className="mt-1 max-w-[5.5rem] truncate rounded bg-navy/80 px-1 text-xs">{who ? names.get(who) ?? '?' : isCoach ? '+' : '—'}</span>
            </button>
          )
        })}
      </div>

      {isCoach && slot && (
        <div className="space-y-2 rounded-xl bg-navy-light p-3">
          <p className="font-semibold">Qui joue à ce poste ?</p>
          <div className="grid grid-cols-2 gap-2">
            {joueuses.map((j) => (
              <button key={j.id} type="button" onClick={() => place(j.id)}
                className={`rounded-xl py-2 text-sm ${placed.has(j.id) ? 'bg-white/5 text-white/50' : 'bg-white/10'}`}>
                {j.display_name}{j.presente ? ' ✓' : ''}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button className="flex-1 py-2 text-sm text-white/60" onClick={() => place(null)}>Vider le poste</button>
            <button className="flex-1 py-2 text-sm text-white/60" onClick={() => setSlot(null)}>Annuler</button>
          </div>
          <p className="text-xs text-white/50">✓ = a répondu présente</p>
        </div>
      )}

      {isCoach && joueuses.some((j) => !placed.has(j.id) && j.presente) && (
        <p className="text-sm text-white/70">Remplaçantes : {joueuses.filter((j) => !placed.has(j.id) && j.presente).map((j) => j.display_name).join(', ')}</p>
      )}

      {msg && <p role="status" className="text-sm text-emerald-400">{msg}</p>}
      <div className="flex gap-2">
        {isCoach && (
          <button className="flex-1 rounded-xl bg-rose py-3 font-semibold" onClick={async () => {
            try { await api.saveCompo(id, formation, placements); setMsg('Compo enregistrée ✅') } catch { setMsg("L'enregistrement a échoué, réessaie.") }
          }}>Enregistrer la compo</button>
        )}
        <button className="flex-1 rounded-xl bg-white/10 py-3 font-semibold"
          onClick={() => shareCompoImage({ formation, placements, names, title }).catch(() => {})}>Partager en image</button>
      </div>
    </section>
  )
}
