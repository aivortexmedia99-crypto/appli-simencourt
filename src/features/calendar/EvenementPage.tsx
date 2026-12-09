import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { CalendarDays, ClipboardList, Clock, MapPin, Pencil, Radio } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { can } from '../../lib/roles'
import { formatKickoff, formatTime } from '../../lib/dates'
import { getEvent, type Event } from './api'
import { eventTitle } from './format'
import { EvenementForm } from './EvenementForm'
import { ConvocationPanel } from '../convocations/ConvocationPanel'
import { TachesPanel } from '../taches/TachesPanel'
import { CovoitPanel } from '../covoit/CovoitPanel'
import { Loading, PageHeader, Empty, Initials } from '../../ui/PageHeader'

const COMPET: Record<string, string> = { championnat: 'Championnat', coupe: 'Coupe', amical: 'Amical' }

export function EvenementPage() {
  const { id = '' } = useParams()
  const { member } = useSession()
  const [event, setEvent] = useState<Event | null | undefined>(undefined)
  const [editing, setEditing] = useState(false)

  useEffect(() => { getEvent(id).then(setEvent) }, [id])

  if (event === undefined) return <Loading />
  if (event === null) return <Empty>Cet événement n'existe plus.</Empty>
  if (editing && member) {
    return (
      <>
        <PageHeader title="Modifier" back="/calendrier" />
        <EvenementForm teamId={member.team_id} initial={event} onCancel={() => setEditing(false)} onSaved={(e) => { setEvent(e); setEditing(false) }} />
      </>
    )
  }
  const isMatch = event.kind === 'match'
  return (
    <div className="space-y-7">
      <section>
        <PageHeader back="/calendrier" kicker={isMatch ? (event.competition ? COMPET[event.competition] : 'Match') : 'Entraînement'}
          title="" action={member && can(member.role, 'gerer_evenements') && (
            <button className="btn-ghost btn-sm" onClick={() => setEditing(true)}><Pencil size={15} />Modifier</button>
          )} />
        <div className="pitch -mt-4 space-y-5 rounded-[2rem] p-6 ring-1 ring-inset ring-line">
          {isMatch && (
            <div className="flex items-center gap-3" aria-hidden>
              <img src="/icons/icon-192.png" alt="" className="h-14 w-14 rounded-full ring-2 ring-white/15" />
              <span className="display text-xl text-mist">vs</span>
              <Initials name={event.opponent ?? '?'} size={56} />
            </div>
          )}
          <div>
            <h2 className="display text-[2.4rem]">{event.kind === 'match' ? event.opponent ?? 'Match' : eventTitle(event)}</h2>
            {event.kind === 'match' && <p className="mt-2 flex gap-2"><span className="chip">{event.is_home ? 'Domicile' : 'Extérieur'}</span><span className="chip">Football {event.format === 'a8' ? 'à 8' : 'à 11'}</span></p>}
          </div>
          <ul className="space-y-2 text-[15px] text-white/85">
            <li className="flex items-center gap-2.5"><CalendarDays size={17} className="text-rose" />{formatKickoff(event.starts_at)}</li>
            {event.meet_at && <li className="flex items-center gap-2.5"><Clock size={17} className="text-rose" />RDV {formatTime(event.meet_at)}</li>}
            {event.location && (
              <li className="flex items-center gap-2.5"><MapPin size={17} className="text-rose" />
                {event.maps_url ? <a href={event.maps_url} target="_blank" rel="noreferrer" className="underline decoration-rose/60 underline-offset-4 hover:decoration-rose">{event.location}</a> : event.location}
              </li>
            )}
          </ul>
        </div>
      </section>

      {isMatch && (
        <div className="grid grid-cols-2 gap-3">
          <Link to={`/compo/${event.id}`} className="card flex flex-col gap-3">
            <ClipboardList size={24} className="text-rose" /><span className="display text-xl">Compo</span>
          </Link>
          <Link to={`/match/${event.id}`} className="flex flex-col gap-3 rounded-3xl bg-rose p-5 shadow-[0_14px_40px_-14px_var(--color-rose)] transition-all duration-200 hover:bg-rose-strong active:scale-[0.99]">
            <Radio size={24} /><span className="display text-xl">Feuille de match</span>
          </Link>
        </div>
      )}

      <section>
        <h3 className="display mb-4 px-1 text-2xl">Présences</h3>
        <ConvocationPanel event={event} />
      </section>
      <TachesPanel eventId={event.id} />
      {isMatch && !event.is_home && <CovoitPanel eventId={event.id} />}
    </div>
  )
}
