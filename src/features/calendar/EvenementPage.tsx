import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useSession } from '../auth/AuthProvider'
import { can } from '../../lib/roles'
import { formatKickoff, formatTime } from '../../lib/dates'
import { getEvent, type Event } from './api'
import { eventTitle } from './format'
import { EvenementForm } from './EvenementForm'
import { ConvocationPanel } from '../convocations/ConvocationPanel'
import { TachesPanel } from '../taches/TachesPanel'
import { CovoitPanel } from '../covoit/CovoitPanel'

export function EvenementPage() {
  const { id = '' } = useParams()
  const { member } = useSession()
  const [event, setEvent] = useState<Event | null | undefined>(undefined)
  const [editing, setEditing] = useState(false)

  useEffect(() => { getEvent(id).then(setEvent) }, [id])

  if (event === undefined) return <p className="text-white/60">Chargement…</p>
  if (event === null) return <p>Cet événement n'existe plus.</p>
  if (editing && member) {
    return <EvenementForm teamId={member.team_id} initial={event} onCancel={() => setEditing(false)} onSaved={(e) => { setEvent(e); setEditing(false) }} />
  }
  return (
    <div className="space-y-5">
      <section className="space-y-1">
        <h2 className="text-xl font-bold">{eventTitle(event)}</h2>
        <p className="text-white/70">{formatKickoff(event.starts_at)}{event.meet_at && ` · RDV ${formatTime(event.meet_at)}`}</p>
        {event.location && (event.maps_url
          ? <a href={event.maps_url} target="_blank" rel="noreferrer" className="text-rose underline">{event.location}</a>
          : <p>{event.location}</p>)}
        {event.kind === 'match' && <p className="text-sm text-white/60">Football {event.format === 'a8' ? 'à 8' : 'à 11'}</p>}
      </section>
      {event.kind === 'match' && (
        <div className="grid grid-cols-2 gap-2">
          <Link to={`/compo/${event.id}`} className="rounded-xl bg-white/10 py-3 text-center font-semibold">📋 Compo</Link>
          <Link to={`/match/${event.id}`} className="rounded-xl bg-rose py-3 text-center font-semibold">⚽ Feuille de match</Link>
        </div>
      )}
      {member && can(member.role, 'gerer_evenements') && (
        <button className="rounded-xl bg-white/10 px-4 py-2 text-sm" onClick={() => setEditing(true)}>Modifier</button>
      )}
      <ConvocationPanel event={event} />
      <TachesPanel eventId={event.id} />
      {event.kind === 'match' && !event.is_home && <CovoitPanel eventId={event.id} />}
    </div>
  )
}
