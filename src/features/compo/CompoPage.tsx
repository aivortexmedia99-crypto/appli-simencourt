import { ImageDown } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { PageHeader } from '../../ui/PageHeader'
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

  if (!ev || !formation) return <p className="text-mist">Chargement…</p>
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
      <PageHeader title="Compo" kicker={`${title.replace(/^Compo · /, '')} · ${formatKickoff(ev.starts_at)}`} back />
      {isCoach && (
        <label className="label">Formation
          <select value={formation} onChange={(e) => changeFormation(e.target.value)} className="input mt-1.5">
            {FORMATIONS[ev.format].map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </label>
      )}

      <div className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-[2rem] shadow-[0_30px_60px_-30px_rgb(0_0_0/0.8)] ring-1 ring-inset ring-white/15"
        style={{ background: 'repeating-linear-gradient(180deg, #1f6b4a 0 10%, #1b5f42 10% 20%)' }}>
        <div className="absolute inset-3 rounded-[1.4rem] border-2 border-white/35" />
        <div className="absolute inset-x-3 top-1/2 border-t-2 border-white/35" />
        <div className="absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/35" />
        <div className="absolute bottom-3 left-1/2 h-[14%] w-[44%] -translate-x-1/2 rounded-t-lg border-2 border-b-0 border-white/35" />
        <div className="absolute left-1/2 top-3 h-[14%] w-[44%] -translate-x-1/2 rounded-b-lg border-2 border-t-0 border-white/35" />
        {slots.map((s) => {
          const who = placements[s.id]
          return (
            <button key={s.id} type="button" aria-label={`Poste ${s.label}${s.label === 'G' ? '' : ' ' + s.id}`} disabled={!isCoach}
              onClick={() => setSlot(s.id)} style={{ left: `${s.x}%`, top: `${s.y}%` }}
              className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center ${slot === s.id ? 'scale-110' : ''}`}>
              <span className={`num flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold shadow-lg transition-all duration-200 ${who ? 'bg-rose text-white' : 'bg-ink/50 text-white/80 ring-2 ring-white/40'} ${slot === s.id ? 'ring-4 ring-white' : ''}`}>{s.label}</span>
              <span className="mt-1 max-w-[5.5rem] truncate rounded-md bg-ink/80 px-1.5 py-0.5 text-[11px] font-semibold">{who ? names.get(who) ?? '?' : isCoach ? '+' : '—'}</span>
            </button>
          )
        })}
      </div>

      {isCoach && slot && (
        <div className="card space-y-3">
          <p className="display text-xl">Qui joue à ce poste ?</p>
          <div className="grid grid-cols-2 gap-2">
            {joueuses.map((j) => (
              <button key={j.id} type="button" onClick={() => place(j.id)}
                className={`rounded-xl px-2 py-2.5 text-sm font-medium ring-1 ring-inset transition-all duration-200 active:scale-[0.98] ${placed.has(j.id) ? 'bg-white/[0.03] text-white/45 ring-line' : 'bg-white/[0.08] ring-line hover:bg-white/[0.14]'}`}>
                {j.display_name}{j.presente ? ' ✓' : ''}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button className="btn-ghost btn-sm flex-1" onClick={() => place(null)}>Vider le poste</button>
            <button className="btn-ghost btn-sm flex-1" onClick={() => setSlot(null)}>Annuler</button>
          </div>
          <p className="text-xs text-mist">✓ = a répondu présente</p>
        </div>
      )}

      {isCoach && joueuses.some((j) => !placed.has(j.id) && j.presente) && (
        <p className="card text-sm text-white/80"><span className="eyebrow mb-1 block">Remplaçantes</span> {joueuses.filter((j) => !placed.has(j.id) && j.presente).map((j) => j.display_name).join(', ')}</p>
      )}

      {msg && <p role="status" className="text-sm text-win">{msg}</p>}
      <div className="flex flex-col gap-2">
        {isCoach && (
          <button className="btn-primary w-full" onClick={async () => {
            try { await api.saveCompo(id, formation, placements); setMsg('Compo enregistrée ✅') } catch { setMsg("L'enregistrement a échoué, réessaie.") }
          }}>Enregistrer la compo</button>
        )}
        <button className="btn-ghost w-full"
          onClick={() => shareCompoImage({
            formation, placements, names, title, opponent: ev.opponent, is_home: ev.is_home, starts_at: ev.starts_at, teamId: ev.team_id,
            remplacantes: joueuses.filter((j) => !placed.has(j.id) && j.presente).map((j) => j.display_name),
          }).catch(() => {})}><ImageDown size={18} />Affiche de la compo</button>
      </div>
    </section>
  )
}
