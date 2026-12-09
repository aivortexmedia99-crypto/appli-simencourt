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
      <section className="rounded-2xl bg-amber-500/20 p-4 text-center">
        <p className="text-lg font-bold">🏅 Joueuse du match : {res[0].display_name}</p>
        <p className="text-sm text-white/70">{res[0].votes} votes sur {state.votantes}</p>
      </section>
    )
  }
  return (
    <section className="space-y-2 rounded-2xl bg-navy-light p-4">
      <div className="flex items-baseline justify-between">
        <h3 className="font-semibold">🏅 Vote de la joueuse du match</h3>
        <span className="text-xs text-white/60">{state.votantes} vote{state.votantes > 1 ? 's' : ''}</span>
      </div>
      <p className="text-xs text-white/60">Clôture {formatKickoff(state.ferme_le!)}. Résultat publié à la clôture.</p>
      <div className="grid grid-cols-2 gap-2">
        {lineup.filter((p) => p.id !== member.id).map((p) => (
          <button key={p.id} aria-label={`Voter pour ${p.name}`} aria-pressed={state.voted_member_id === p.id}
            className={`rounded-xl py-2 text-sm ${state.voted_member_id === p.id ? 'bg-rose font-semibold' : 'bg-white/10'}`}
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
