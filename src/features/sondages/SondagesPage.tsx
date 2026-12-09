import { useCallback, useEffect, useState } from 'react'
import { useSession } from '../auth/AuthProvider'
import * as api from './api'

function NewPoll({ teamId, onDone }: { teamId: string; onDone: () => void }) {
  const [q, setQ] = useState('')
  const [opts, setOpts] = useState(['', ''])
  const [multiple, setMultiple] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const input = 'mt-1 w-full rounded-lg bg-white px-3 py-2 text-navy'
  return (
    <div className="space-y-2 rounded-xl bg-navy-light p-3">
      <label className="block text-sm">Question<input className={input} maxLength={200} value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {opts.map((o, i) => (
        <label key={i} className="block text-sm">Choix {i + 1}
          <input className={input} maxLength={60} value={o} onChange={(e) => setOpts((a) => a.map((x, j) => (j === i ? e.target.value : x)))} />
        </label>
      ))}
      {opts.length < 8 && <button className="text-sm text-rose" onClick={() => setOpts((a) => [...a, ''])}>+ Ajouter un choix</button>}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={multiple} onChange={(e) => setMultiple(e.target.checked)} className="h-5 w-5 accent-rose" /> Plusieurs réponses possibles</label>
      {err && <p role="alert" className="text-sm text-rose">{err}</p>}
      <button className="w-full rounded-lg bg-rose py-2 font-semibold" onClick={async () => {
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
  const [creating, setCreating] = useState(false)
  const reload = useCallback(() => { if (member) api.listPolls(member.team_id).then(setPolls) }, [member])
  useEffect(reload, [reload])
  if (!member) return null
  const isCoach = member.role === 'coach'

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Sondages</h2>
        {isCoach && !creating && <button className="rounded-xl bg-rose px-3 py-2 text-sm font-semibold" onClick={() => setCreating(true)}>Nouveau sondage</button>}
      </div>
      {creating && <NewPoll teamId={member.team_id} onDone={() => { setCreating(false); reload() }} />}
      {polls === null ? <p className="text-white/60">Chargement…</p> : polls.length === 0 ? <p className="text-white/60">Aucun sondage pour l'instant.</p> : polls.map((p) => {
        const total = p.results.reduce((n, r) => n + r.n, 0)
        const clos = !!p.closes_at && new Date(p.closes_at) < new Date()
        return (
          <article key={p.id} className="space-y-2 rounded-2xl bg-navy-light p-4">
            <h3 className="font-semibold">{p.question}</h3>
            {p.multiple && <p className="text-xs text-white/50">Plusieurs réponses possibles</p>}
            {p.results.map((r) => {
              const chosen = p.mine.includes(r.idx)
              const pct = total ? Math.round((100 * r.n) / total) : 0
              return (
                <button key={r.idx} disabled={clos} className={`relative w-full overflow-hidden rounded-lg px-3 py-2 text-left ${chosen ? 'ring-2 ring-rose' : ''} bg-white/5`}
                  onClick={async () => {
                    const next = p.multiple ? (chosen ? p.mine.filter((x) => x !== r.idx) : [...p.mine, r.idx]) : [r.idx]
                    await api.votePoll(p.id, next); reload()
                  }}>
                  <span className="absolute inset-y-0 left-0 bg-rose/30" style={{ width: `${pct}%` }} />
                  <span className="relative flex justify-between"><span>{chosen ? '✓ ' : ''}{r.label}</span><span className="text-sm text-white/70">{r.n} ({pct} %)</span></span>
                </button>
              )
            })}
            <div className="flex justify-between text-xs text-white/50">
              <span>{total} réponse{total > 1 ? 's' : ''}</span>
              {isCoach && <button className="underline" onClick={async () => { if (window.confirm('Supprimer ce sondage ?')) { await api.deletePoll(p.id); reload() } }}>Supprimer</button>}
            </div>
          </article>
        )
      })}
    </section>
  )
}
