import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../auth/AuthProvider'
import { listUpcoming, type Event } from '../calendar/api'
import { eventTitle } from '../calendar/format'
import { formatKickoff, formatTime } from '../../lib/dates'
import { ConvocationPanel } from '../convocations/ConvocationPanel'
import { InvitesPanel } from '../invites/InvitesPanel'

export function AccueilPage() {
  const { member } = useSession()
  const [next, setNext] = useState<Event | null | undefined>(undefined)

  useEffect(() => {
    if (member) listUpcoming(member.team_id).then((ev) => setNext(ev[0] ?? null))
  }, [member])

  if (!member) return null
  return (
    <div className="space-y-6">
      <section className="space-y-3 rounded-2xl bg-navy-light p-4">
        <p className="text-sm uppercase tracking-wide text-rose">Prochain rendez-vous</p>
        {next === undefined ? <p className="text-white/60">Chargement…</p> : next === null ? (
          <p className="text-white/60">Rien de prévu pour l'instant.</p>
        ) : (
          <>
            <Link to={`/evenement/${next.id}`} className="block">
              <p className="text-lg font-bold">{eventTitle(next)}</p>
              <p className="text-white/70">{formatKickoff(next.starts_at)}{next.meet_at && ` · RDV ${formatTime(next.meet_at)}`}</p>
              {next.location && <p className="text-sm text-white/60">{next.location}</p>}
            </Link>
            <ConvocationPanel event={next} compact />
          </>
        )}
      </section>

      <section className="rounded-2xl bg-navy-light p-4">
        <p className="font-semibold">Classement</p>
        <p className="text-sm text-white/60">Le classement de la poule du District Artois arrive bientôt.</p>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Link to="/calendrier" className="rounded-2xl bg-white/10 p-4 text-center font-semibold">Calendrier</Link>
        <Link to="/membres" className="rounded-2xl bg-white/10 p-4 text-center font-semibold">Membres</Link>
      </div>
      <InvitesPanel />
    </div>
  )
}
