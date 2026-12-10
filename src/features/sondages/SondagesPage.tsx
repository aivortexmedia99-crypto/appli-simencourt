import { Link, useNavigate, useSearchParams } from 'react-router'
import { useCallback, useEffect, useState } from 'react'
import { Plus, CalendarPlus, X } from 'lucide-react'
import { Empty, Loading, PageHeader } from '../../ui/PageHeader'
import { useSession } from '../auth/AuthProvider'
import * as api from './api'

function NewPoll({ teamId, onDone }: { teamId: string; onDone: () => void }) {
  const [q, setQ] = useState('')
  const [opts, setOpts] = useState(['', ''])
  const [multiple, setMultiple] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const input = 'mt-1 w-full input'
  return (
    <div className="card space-y-3">
      <label className="label">Question<input className={input} maxLength={200} value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {opts.map((o, i) => (
        <label key={i} className="label">Choix {i + 1}
          <input className={input} maxLength={60} value={o} onChange={(e) => setOpts((a) => a.map((x, j) => (j === i ? e.target.value : x)))} />
        </label>
      ))}
      {opts.length < 8 && <button className="text-sm font-semibold text-rose hover:underline" onClick={() => setOpts((a) => [...a, ''])}>+ Ajouter un choix</button>}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={multiple} onChange={(e) => setMultiple(e.target.checked)} className="h-5 w-5 accent-rose" /> Plusieurs réponses possibles</label>
      {err && <p role="alert" className="text-sm text-rose">{err}</p>}
      <button className="btn-primary w-full" onClick={async () => {
        const choix = opts.map((o) => o.trim()).filter(Boolean)
        if (!q.trim() || choix.length < 2) { setErr('Une question et au moins 2 choix'); return }
        try { await api.createPoll(teamId, q.trim(), choix, multiple); onDone() } catch { setErr("Le sondage n'a pas été publié, réessaie.") }
      }}>Publier</button>
    </div>
  )
}

export function SondagesPage() {
  const { member } = useSession()
  const [polls, setPolls] = useState<api.Poll[] | null>(null)
  const [params] = useSearchParams()
  const [creating, setCreating] = useState(params.get('nouveau') === '1')
  const [dates, setDates] = useState(params.get('match') === '1')
  const navigate = useNavigate()
  const reload = useCallback(() => { if (member) api.listPolls(member.team_id).then(setPolls) }, [member])
  useEffect(reload, [reload])
  if (!member) return null
  const isCoach = member.role === 'coach'

  return (
    <section className="space-y-4">
      <PageHeader title="Sondages" back="/equipe" action={isCoach && !creating && (
        <button aria-label="Nouveau sondage" className="btn-primary btn-sm" onClick={() => setCreating(true)}><Plus size={16} strokeWidth={2.5} />Nouveau</button>
      )} />
      {isCoach && !creating && !dates && (
        <button className="btn-ghost w-full" onClick={() => setDates(true)}><CalendarPlus size={18} />Match à fixer</button>
      )}
      {dates && <NewDatePoll teamId={member.team_id} onDone={() => { setDates(false); reload() }} />}
      {creating && <NewPoll teamId={member.team_id} onDone={() => { setCreating(false); reload() }} />}
      {polls === null ? <Loading /> : polls.length === 0 ? <Empty>Aucun sondage pour l'instant.</Empty> : polls.map((p) => {
        const total = p.results.reduce((n, r) => n + r.n, 0)
        const clos = !!p.closes_at && new Date(p.closes_at) < new Date()
        return (
          <article key={p.id} className="card space-y-3">
            <h3 className="text-lg font-semibold leading-snug">{p.question}</h3>
            {p.multiple && <p className="text-xs text-mist">Plusieurs réponses possibles</p>}
            {p.results.map((r) => {
              const chosen = p.mine.includes(r.idx)
              const pct = total ? Math.round((100 * r.n) / total) : 0
              return (
                <button key={r.idx} disabled={clos} className={`relative w-full overflow-hidden rounded-2xl bg-white/[0.04] px-4 py-3 text-left ring-1 ring-inset transition-all duration-200 active:scale-[0.99] ${chosen ? 'ring-2 ring-rose' : 'ring-line hover:bg-white/[0.07]'}`}
                  onClick={async () => {
                    const next = p.multiple ? (chosen ? p.mine.filter((x) => x !== r.idx) : [...p.mine, r.idx]) : [r.idx]
                    await api.votePoll(p.id, next); reload()
                  }}>
                  <span className={`absolute inset-y-0 left-0 transition-all duration-500 ${chosen ? 'bg-rose/35' : 'bg-white/[0.08]'}`} style={{ width: `${pct}%` }} />
                  <span className="relative flex items-center justify-between gap-3"><span className="font-medium">{chosen ? '✓ ' : ''}{r.label}</span><span className="num text-base text-white/80">{r.n} ({pct} %)</span></span>
                </button>
              )
            })}
            {p.dates && isCoach && !p.fixe_event && total > 0 && (() => {
              const best = [...p.results].sort((a, b) => b.n - a.n)
              return (
                <div className="flex flex-wrap gap-2">
                  {best.filter((r) => r.n > 0).slice(0, 2).map((r) => (
                    <button key={r.idx} className="btn-primary btn-sm" aria-label={`Fixer le ${r.label}`} onClick={async () => {
                      if (!window.confirm(`Créer le match le ${r.label} ?`)) return
                      try { const ev = await api.fixerMatch(p.id, r.idx); navigate(`/evenement/${ev}`) } catch { reload() }
                    }}>Fixer : {r.label}</button>
                  ))}
                </div>
              )
            })()}
            {p.fixe_event && <Link to={`/evenement/${p.fixe_event}`} className="block text-sm font-semibold text-win">✅ Match fixé : voir l’événement</Link>}
            <div className="flex justify-between px-1 text-xs text-mist">
              <span>{total} réponse{total > 1 ? 's' : ''}</span>
              {isCoach && <button className="hover:text-rose hover:underline" onClick={async () => { if (window.confirm('Supprimer ce sondage ?')) { await api.deletePoll(p.id); reload() } }}>Supprimer</button>}
            </div>
          </article>
        )
      })}
    </section>
  )
}

function NewDatePoll({ teamId, onDone }: { teamId: string; onDone: () => void }) {
  const [adv, setAdv] = useState('')
  const [dom, setDom] = useState(true)
  const [comp, setComp] = useState('amical')
  const [ds, setDs] = useState(['', ''])
  const [err, setErr] = useState<string | null>(null)
  return (
    <div className="card space-y-3">
      <p className="display text-xl">Match à fixer</p>
      <p className="text-sm text-mist">Propose des dates : chacune coche celles où elle est dispo, puis tu fixes la meilleure en un clic.</p>
      <label className="label">Adversaire<input className="input mt-1.5" maxLength={80} value={adv} onChange={(e) => setAdv(e.target.value)} /></label>
      <div className="grid grid-cols-2 gap-2">
        <label className="label">Lieu<select className="input mt-1.5" value={dom ? 'd' : 'e'} onChange={(e) => setDom(e.target.value === 'd')}><option value="d">Domicile</option><option value="e">Extérieur</option></select></label>
        <label className="label">Type<select className="input mt-1.5" value={comp} onChange={(e) => setComp(e.target.value)}><option value="amical">Amical</option><option value="championnat">Championnat (report)</option><option value="coupe">Coupe</option></select></label>
      </div>
      {ds.map((d, i) => (
        <div key={i} className="flex items-end gap-2">
          <label className="label flex-1">{`Date ${i + 1}`}<input type="datetime-local" className="input mt-1.5" value={d} onChange={(e) => setDs(ds.map((x, j) => (j === i ? e.target.value : x)))} /></label>
          {ds.length > 2 && <button aria-label={`Retirer la date ${i + 1}`} className="mb-2 rounded-full p-1.5 text-mist hover:text-white" onClick={() => setDs(ds.filter((_, j) => j !== i))}><X size={16} /></button>}
        </div>
      ))}
      {ds.length < 8 && <button className="btn-ghost btn-sm" onClick={() => setDs([...ds, ''])}><Plus size={15} />Autre date</button>}
      {err && <p role="alert" className="text-sm text-rose">{err}</p>}
      <div className="flex gap-2">
        <button className="btn-ghost flex-1" onClick={onDone}>Annuler</button>
        <button className="btn-primary flex-1" onClick={async () => {
          const iso = ds.filter(Boolean).map((d) => new Date(d)).filter((d) => !Number.isNaN(d.getTime())).map((d) => d.toISOString())
          if (!adv.trim() || iso.length < 2) { setErr('Indique l’adversaire et au moins deux dates'); return }
          try { await api.createDatePoll(teamId, { opponent: adv.trim(), is_home: dom, competition: comp, dates: iso }); onDone() } catch { setErr("Le sondage n'a pas été publié, réessaie.") }
        }}>Envoyer le sondage</button>
      </div>
    </div>
  )
}
