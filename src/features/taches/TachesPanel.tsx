import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSession } from '../auth/AuthProvider'
import * as api from './api'

const MODELES = ['Maillots', 'Lavage des maillots', 'Goûter', 'Buvette', 'Covoiturage', 'Arbitre de touche']

/** Tâches d'un match ou d'un entraînement : le coach les crée et les confie, chacun peut se porter volontaire. */
export function TachesPanel({ eventId }: { eventId: string }) {
  const { member } = useSession()
  const [tasks, setTasks] = useState<api.Task[]>([])
  const [people, setPeople] = useState<{ id: string; display_name: string }[]>([])
  const [counts, setCounts] = useState<Map<string, number>>(new Map())
  const [custom, setCustom] = useState('')
  const isCoach = member?.role === 'coach'

  const reload = useCallback(() => { api.listTasks(eventId).then(setTasks) }, [eventId])
  useEffect(() => {
    if (!member) return
    reload()
    api.listAssignables(member.team_id).then(setPeople)
    if (member.role === 'coach') api.taskCounts(member.team_id).then(setCounts)
  }, [member, reload])

  const name = useMemo(() => new Map(people.map((p) => [p.id, p.display_name])), [people])
  const sorted = [...people].sort((a, b) => (counts.get(a.id) ?? 0) - (counts.get(b.id) ?? 0) || a.display_name.localeCompare(b.display_name))
  if (!member || member.role === 'arbitre' && tasks.length === 0) return null

  async function act(fn: () => Promise<void>) {
    try { await fn() } finally { reload() }
  }

  return (
    <section className="space-y-3">
      <h3 className="display px-1 text-2xl">Tâches</h3>
      {tasks.length === 0 && !isCoach && <p className="text-sm text-mist">Aucune tâche pour ce rendez-vous.</p>}
      <ul className="list-group">
        {tasks.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
            <span className="font-medium">{t.label}</span>
            {isCoach ? (
              <span className="flex items-center gap-2">
                <select aria-label={`Confier ${t.label}`} value={t.member_id ?? ''} onChange={(e) => act(() => api.assignTask(t.id, e.target.value || null))}
                  className="input max-w-[10rem] !py-2 text-sm">
                  <option value="">À confier</option>
                  {sorted.map((p) => <option key={p.id} value={p.id}>{p.display_name} ({counts.get(p.id) ?? 0})</option>)}
                </select>
                <button aria-label={`Supprimer ${t.label}`} className="rounded-full p-1.5 text-mist hover:bg-white/10 hover:text-white" onClick={() => act(() => api.deleteTask(t.id))}>✕</button>
              </span>
            ) : t.member_id ? (
              t.member_id === member.id
                ? <button className="text-sm font-semibold text-rose hover:underline" onClick={() => act(() => api.takeTask(t.id))}>Je ne peux plus</button>
                : <span className="text-sm text-white/70">{name.get(t.member_id) ?? '…'}</span>
            ) : (
              <button aria-label={`Je m'en charge : ${t.label}`} className="btn-primary btn-sm" onClick={() => act(() => api.takeTask(t.id))}>Je m'en charge</button>
            )}
          </li>
        ))}
      </ul>
      {isCoach && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            {MODELES.filter((m) => !tasks.some((t) => t.label === m)).map((m) => (
              <button key={m} className="chip py-1.5 text-sm hover:bg-white/[0.12]" onClick={() => act(() => api.addTask(eventId, m))}>+ {m}</button>
            ))}
          </div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (custom.trim()) act(() => api.addTask(eventId, custom.trim())).then(() => setCustom('')) }}>
            <input aria-label="Autre tâche" maxLength={60} value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Autre tâche…" className="flex-1 input" />
            <button className="btn-ghost">Ajouter</button>
          </form>
          <p className="text-xs text-mist">Entre parenthèses : nombre de tâches déjà faites cette saison.</p>
        </div>
      )}
    </section>
  )
}
