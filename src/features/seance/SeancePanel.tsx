import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Dumbbell, X } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { ajouterASeance, catLabel, getSeance, listExercices, retirerDeSeance, type Exercice } from './api'

/** Séance d'entraînement : le coach l'assemble, les joueuses la consultent. */
export function SeancePanel({ eventId }: { eventId: string }) {
  const { member } = useSession()
  const [seance, setSeance] = useState<Exercice[] | null>(null)
  const [biblio, setBiblio] = useState<Exercice[]>([])
  const coach = member?.role === 'coach'
  const load = useCallback(() => { getSeance(eventId).then(setSeance).catch(() => setSeance([])) }, [eventId])
  useEffect(() => { load(); if (coach && member) listExercices(member.team_id).then(setBiblio).catch(() => {}) }, [load, coach, member])
  if (!seance || (!coach && seance.length === 0)) return null
  const total = seance.reduce((n, e) => n + e.duree_min, 0)
  const dispo = biblio.filter((b) => !seance.some((s) => s.id === b.id))
  return (
    <section className="card space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="display flex items-center gap-2 text-xl"><Dumbbell size={20} className="text-rose" />Séance</p>
        {total > 0 && <span className="text-sm text-mist">{`${total} min au total`}</span>}
      </div>
      {seance.length === 0 && <p className="text-sm text-mist">Pas encore d'exercice prévu.</p>}
      <ol className="space-y-2">
        {seance.map((e, i) => (
          <li key={e.id} className="flex gap-3 rounded-2xl bg-ink/40 p-3 ring-1 ring-inset ring-line">
            <span className="num w-6 shrink-0 text-lg font-bold text-rose">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{e.titre}</span>
              <span className="block text-xs text-mist">{catLabel(e.categorie)} · {e.duree_min} min{e.materiel ? ` · ${e.materiel}` : ''}</span>
              {e.description && <span className="mt-1 block text-sm text-white/85">{e.description}</span>}
            </span>
            {coach && <button aria-label={`Retirer ${e.titre}`} className="h-fit shrink-0 rounded-full p-1 text-mist hover:bg-white/10 hover:text-white"
              onClick={async () => { await retirerDeSeance(eventId, e.id); load() }}><X size={16} /></button>}
          </li>
        ))}
      </ol>
      {coach && (dispo.length > 0 ? (
        <select aria-label="Ajouter un exercice" value="" className="input"
          onChange={async (ev) => { if (!ev.target.value) return; await ajouterASeance(eventId, ev.target.value, seance.length + 1); load() }}>
          <option value="">+ Ajouter un exercice…</option>
          {dispo.map((b) => <option key={b.id} value={b.id}>{catLabel(b.categorie)} · {b.titre} ({b.duree_min} min)</option>)}
        </select>
      ) : <Link to="/exercices" className="text-sm text-rose underline underline-offset-4">Créer des exercices dans la bibliothèque</Link>)}
    </section>
  )
}
