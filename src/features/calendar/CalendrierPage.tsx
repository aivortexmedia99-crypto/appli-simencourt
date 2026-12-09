import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../auth/AuthProvider'
import { can } from '../../lib/roles'
import { formatKickoff } from '../../lib/dates'
import { listUpcoming, type Event } from './api'
import { eventTitle } from './format'
import { EvenementForm } from './EvenementForm'

const COMPET: Record<string, string> = { championnat: 'Championnat', coupe: 'Coupe', amical: 'Amical' }

export function CalendrierPage() {
  const { member } = useSession()
  const [events, setEvents] = useState<Event[] | null>(null)
  const [adding, setAdding] = useState(false)

  const load = useCallback(() => {
    if (member) listUpcoming(member.team_id).then((ev) => setEvents([...ev].sort((a, b) => a.starts_at.localeCompare(b.starts_at))))
  }, [member])
  useEffect(load, [load])

  if (!member) return null
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Calendrier</h2>
        {can(member.role, 'gerer_evenements') && !adding && (
          <button className="rounded-xl bg-rose px-4 py-2 font-semibold" onClick={() => setAdding(true)}>+ Ajouter</button>
        )}
      </div>
      {adding && <EvenementForm teamId={member.team_id} onCancel={() => setAdding(false)} onSaved={() => { setAdding(false); load() }} />}
      {events === null ? <p className="text-white/60">Chargement…</p> : events.length === 0 ? (
        <p className="text-white/60">Rien de prévu pour l'instant.</p>
      ) : (
        <ul className="space-y-2">
          {events.map((e) => (
            <li key={e.id}>
              <Link to={`/evenement/${e.id}`} className="block rounded-xl bg-navy-light p-4">
                <div className="flex justify-between text-sm text-white/70">
                  <span>{formatKickoff(e.starts_at)}</span>
                  {e.competition && <span className="text-rose">{COMPET[e.competition]}</span>}
                </div>
                <div className="mt-1 font-semibold">{eventTitle(e)}</div>
                {e.location && <div className="text-sm text-white/60">{e.location}</div>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
