import { useCallback, useEffect, useState } from 'react'
import { useSession } from '../auth/AuthProvider'
import { formatKickoff } from '../../lib/dates'
import * as api from './api'

const MESSAGES: Record<string, string> = {
  pas_votante: 'Seules les joueuses de la feuille de match et les coachs votent.',
  vote_ferme: 'Le vote est clos.',
}

/** Vote de la joueuse du match : 48 h après le coup de sifflet final, puis résultat publié. */
export function VotePanel({ eventId, lineup }: { eventId: string; lineup: { id: string; name: string }[] }) {
  const { member } = useSession()
  const [state, setState] = useState<api.MonVote | null>(null)
  const [res, setRes] = useState<api.Resultat[]>([])
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(() => {
    api.monVote(eventId).then(setState)
    api.resultats(eventId).then(setRes)
  }, [eventId])
  useEffect(reload, [reload])
  if (!member || !state) return null

  const clos = !state.ferme_le || new Date(state.ferme_le).getTime() <= Date.now()
  if (clos) {
    if (res.length === 0) return null
    return (
      <section className="rounded-[2rem] bg-draw/15 p-6 text-center ring-1 ring-inset ring-draw/40">
        <p className="display text-2xl">🏅 Joueuse du match : {res[0].display_name}</p>
        <p className="mt-1 text-sm text-mist">{res[0].votes} votes sur {state.votantes}</p>
      </section>
    )
  }
  return (
    <section className="card space-y-3">
      <div className="flex items-baseline justify-between">
        <h3 className="display text-xl">🏅 Joueuse du match</h3>
        <span className="text-xs text-mist">{state.votantes} vote{state.votantes > 1 ? 's' : ''}</span>
      </div>
      <p className="text-xs text-mist">Clôture {formatKickoff(state.ferme_le!)}. Résultat publié à la clôture.</p>
      <div className="grid grid-cols-2 gap-2">
        {lineup.filter((p) => p.id !== member.id).map((p) => (
          <button key={p.id} aria-label={`Voter pour ${p.name}`} aria-pressed={state.voted_member_id === p.id}
            className={`rounded-xl px-2 py-2.5 text-sm font-medium ring-1 ring-inset transition-all duration-200 active:scale-[0.98] ${state.voted_member_id === p.id ? 'bg-rose font-semibold ring-rose' : 'bg-white/[0.07] ring-line hover:bg-white/[0.12]'}`}
            onClick={async () => {
              setError(null)
              try { await api.voter(eventId, p.id); reload() } catch (e) { setError(MESSAGES[(e as Error).message] ?? "Le vote n'est pas passé, réessaie.") }
            }}>{p.name}</button>
        ))}
      </div>
      {error && <p role="alert" className="text-sm text-rose">{error}</p>}
    </section>
  )
}
