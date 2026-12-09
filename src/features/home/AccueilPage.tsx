import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../auth/AuthProvider'
import { listUpcoming, type Event } from '../calendar/api'
import { eventTitle } from '../calendar/format'
import { formatKickoff, formatTime } from '../../lib/dates'
import { ConvocationPanel } from '../convocations/ConvocationPanel'
import { InvitesPanel } from '../invites/InvitesPanel'
import { getCompetition, getClassement } from '../classement/api'
import { listMessages, type Msg } from '../messages/api'

export function AccueilPage() {
  const { member } = useSession()
  const [next, setNext] = useState<Event | null | undefined>(undefined)
  const [rang, setRang] = useState<string | null>(null)
  const [annonce, setAnnonce] = useState<Msg | null>(null)

  useEffect(() => {
    if (!member) return
    listUpcoming(member.team_id).then((ev) => setNext(ev[0] ?? null))
    listMessages(member.team_id, 'annonces').then((m) => setAnnonce(m[m.length - 1] ?? null)).catch(() => {})
    getCompetition(member.team_id).then(async (c) => {
      if (!c) return
      const t = await getClassement(c.id)
      const us = t.find((l) => l.is_us)
      if (us) setRang(`${us.rang}${us.rang === 1 ? 're' : 'e'} sur ${t.length} · ${us.pts} pts`)
    }).catch(() => {})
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

      {annonce && (
        <Link to="/messages/annonces" className="block rounded-2xl bg-navy-light p-4">
          <p className="text-sm uppercase tracking-wide text-rose">📢 Dernière annonce</p>
          <p className="mt-1 line-clamp-3 whitespace-pre-wrap">{annonce.body}</p>
        </Link>
      )}

      <Link to="/classement" className="block rounded-2xl bg-navy-light p-4">
        <p className="font-semibold">Classement</p>
        <p className="text-lg font-bold text-rose">{rang ?? '…'}</p>
        <p className="text-sm text-white/60">Voir la poule et les résultats</p>
      </Link>

      <div className="grid grid-cols-3 gap-3">
        <Link to="/calendrier" className="rounded-2xl bg-white/10 p-4 text-center font-semibold">Calendrier</Link>
        <Link to="/stats" className="rounded-2xl bg-white/10 p-4 text-center font-semibold">Stats</Link>
        <Link to="/membres" className="rounded-2xl bg-white/10 p-4 text-center font-semibold">Membres</Link>
      </div>
      <InvitesPanel />
    </div>
  )
}
