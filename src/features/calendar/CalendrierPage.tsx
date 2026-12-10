import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ChevronRight, Dumbbell, MapPin, Plus, Repeat } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { can } from '../../lib/roles'
import { formatKickoff, formatTime } from '../../lib/dates'
import { listUpcoming, type Event } from './api'
import { eventTitle } from './format'
import { EvenementForm } from './EvenementForm'
import { SerieForm } from './SerieForm'
import { Empty, Loading, PageHeader } from '../../ui/PageHeader'

const COMPET: Record<string, string> = { championnat: 'Championnat', coupe: 'Coupe', amical: 'Amical' }
const TZ = 'Europe/Paris'
const mois = new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, month: 'long', year: 'numeric' })
const jourSem = new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, weekday: 'short' })
const jourNum = new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, day: 'numeric' })

function parMois(events: Event[]): [string, Event[]][] {
  const out = new Map<string, Event[]>()
  for (const e of events) {
    const k = mois.format(new Date(e.starts_at))
    out.set(k, [...(out.get(k) ?? []), e])
  }
  return [...out]
}

export function CalendrierPage() {
  const { member } = useSession()
  const [events, setEvents] = useState<Event[] | null>(null)
  const [params] = useSearchParams()
  const [adding, setAdding] = useState(params.get('nouveau') === '1')
  const [serie, setSerie] = useState(false)
  const [info, setInfo] = useState<string | null>(null)

  const load = useCallback(() => {
    if (member) listUpcoming(member.team_id).then((ev) => setEvents([...ev].sort((a, b) => a.starts_at.localeCompare(b.starts_at))))
  }, [member])
  useEffect(load, [load])

  if (!member) return null
  return (
    <section>
      <PageHeader title="Agenda" kicker="Matchs et entraînements" action={can(member.role, 'gerer_evenements') && !adding && !serie && (
        <span className="flex gap-2">
          <button className="btn-ghost btn-sm" onClick={() => setSerie(true)}><Repeat size={15} />Série</button>
          <button className="btn-primary btn-sm" onClick={() => setAdding(true)}><Plus size={16} strokeWidth={2.5} />Ajouter</button>
        </span>
      )} />
      {serie && <div className="card mb-6"><SerieForm teamId={member.team_id} onCancel={() => setSerie(false)} onDone={(n) => { setSerie(false); setInfo(`${n} entraînements ajoutés`); load() }} /></div>}
      {info && <p role="status" className="mb-4 rounded-2xl bg-win/15 p-3 text-sm text-win ring-1 ring-inset ring-win/30">{info}</p>}
      {adding && <div className="card mb-6"><EvenementForm teamId={member.team_id} onCancel={() => setAdding(false)} onSaved={() => { setAdding(false); load() }} /></div>}
      {events === null ? <Loading /> : events.length === 0 ? (
        <Empty>Rien de prévu pour l'instant.</Empty>
      ) : (
        <div className="space-y-7">
          {parMois(events).map(([m, evs]) => (
            <div key={m}>
              <h3 className="eyebrow mb-3 px-1">{m}</h3>
              <ul className="space-y-3">
                {evs.map((e) => {
                  const d = new Date(e.starts_at)
                  const match = e.kind === 'match'
                  return (
                    <li key={e.id}>
                      <Link to={`/evenement/${e.id}`} className="card flex items-center gap-4 !p-4">
                        <span className="sr-only">{formatKickoff(e.starts_at)}</span>
                        <span aria-hidden className={`flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-2xl ${match ? 'bg-rose text-white' : 'bg-white/[0.07] ring-1 ring-inset ring-line'}`}>
                          <span className="text-[11px] font-semibold uppercase opacity-80">{jourSem.format(d).replace('.', '')}</span>
                          <span className="num text-[1.7rem] font-bold leading-none">{jourNum.format(d)}</span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2 text-xs font-semibold text-mist">
                            <span aria-hidden>{formatTime(e.starts_at)}{e.ends_at ? ` – ${formatTime(e.ends_at)}` : ''}</span>
                            {e.competition && <span className="text-rose">· {COMPET[e.competition]}</span>}
                            {!match && <Dumbbell size={13} aria-hidden />}
                          </span>
                          <span className="mt-0.5 block truncate text-[17px] font-semibold">{eventTitle(e)}</span>
                          {e.location && <span className="mt-0.5 flex items-center gap-1 truncate text-sm text-mist"><MapPin size={13} aria-hidden />{e.location}</span>}
                        </span>
                        <ChevronRight size={18} className="shrink-0 text-mist" aria-hidden />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
