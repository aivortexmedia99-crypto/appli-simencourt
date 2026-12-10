import { CarteBienvenue } from '../joueuses/CarteBienvenue'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { CalendarDays, ChevronRight, Clock, MapPin, Megaphone, Settings } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { listUpcoming, type Event } from '../calendar/api'
import { eventTitle } from '../calendar/format'
import { formatKickoff, formatTime } from '../../lib/dates'
import { ConvocationPanel } from '../convocations/ConvocationPanel'
import { getCompetition, getClassement, listMatches } from '../classement/api'
import { formeRecente, type Issue } from '../classement/forme'
import { listMessages, type Msg } from '../messages/api'
import { Initials } from '../../ui/PageHeader'
import { Reseaux } from '../club/Reseaux'
import { AnniversairesCard } from '../honneur/AnniversairesCard'
import { MeteoBadge } from '../meteo/MeteoBadge'
import { EnfantsCard } from '../parents/EnfantsCard'
import { BandeauInstallation } from '../installer/Installer'
import { FondEquipe } from '../visuels/FondEquipe'
import { CompteARebours } from '../nav/CompteARebours'

const ISSUE: Record<Issue, string> = { V: 'bg-win text-ink', N: 'bg-draw text-ink', D: 'bg-loss text-white' }

/** « dans 4 jours », « demain », « aujourd'hui ». */
function dansCombien(iso: string): string {
  const jour = (d: Date) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000)
  const n = jour(new Date(iso)) - jour(new Date())
  return n <= 0 ? "aujourd'hui" : n === 1 ? 'demain' : `dans ${n} jours`
}

export function AccueilPage() {
  const { member, equipes } = useSession()
  const [next, setNext] = useState<Event | null | undefined>(undefined)
  const [rang, setRang] = useState<{ rang: number; sur: number; pts: number } | null>(null)
  const [forme, setForme] = useState<Issue[]>([])
  const [annonce, setAnnonce] = useState<Msg | null>(null)

  useEffect(() => {
    if (!member) return
    listUpcoming(member.team_id).then((ev) => setNext(ev[0] ?? null))
    listMessages(member.team_id, 'annonces').then((m) => setAnnonce(m[m.length - 1] ?? null)).catch(() => {})
    getCompetition(member.team_id).then(async (c) => {
      if (!c) return
      const t = await getClassement(c.id)
      const us = t.find((l) => l.is_us)
      if (!us) return
      setRang({ rang: us.rang, sur: t.length, pts: us.pts })
      setForme(formeRecente(await listMatches(c.id), us.name))
    }).catch(() => {})
  }, [member])

  if (!member) return null
  const prenom = member.display_name.split(' ')[0]
  const isMatch = next?.kind === 'match'
  return (
    <div className="relative isolate space-y-5">
      <FondEquipe />
      <header className="flex items-center gap-3 pb-1">
        <img src="/icons/icon-192.png" alt="" className="h-12 w-12 rounded-full ring-2 ring-white/10" />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-mist">Salut {prenom} 👋</p>
          <h1 className="display truncate text-2xl">Simencourt Féminin FC</h1>
          {equipes.length > 1 && <p className="truncate text-xs font-semibold text-rose">{equipes.find((e) => e.team_id === member.team_id)?.name}</p>}
        </div>
        <Link to="/reglages" aria-label="Réglages" className="rounded-full p-2.5 text-mist ring-1 ring-inset ring-line hover:bg-white/[0.06] hover:text-white">
          <Settings size={20} />
        </Link>
      </header>
      <BandeauInstallation />
      <CarteBienvenue />

      <section className="pitch overflow-hidden rounded-[2rem] p-6 ring-1 ring-inset ring-line">
        {next === undefined ? <div className="h-40 animate-pulse" aria-label="Chargement…" /> : next === null ? (
          <div className="py-6 text-center">
            <p className="eyebrow">Prochain rendez-vous</p>
            <p className="mt-3 text-mist">Rien de prévu pour l'instant.</p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <p className="eyebrow">{isMatch ? 'Prochain match' : 'Prochain rendez-vous'}</p>
              <span className="chip bg-rose/15 text-rose ring-rose/30">{dansCombien(next.starts_at)}</span>
            </div>
            <Link to={`/evenement/${next.id}`} className="group block space-y-4">
              {isMatch && (
                <div className="flex items-center gap-3" aria-hidden>
                  <img src="/icons/icon-192.png" alt="" className="h-14 w-14 rounded-full ring-2 ring-white/15" />
                  <span className="display text-xl text-mist">vs</span>
                  <Initials name={next.opponent ?? '?'} size={56} />
                </div>
              )}
          <div>
            <h2 className="display text-[2.4rem]">{next.kind === 'match' ? next.opponent ?? 'Match' : eventTitle(next)}</h2>
            {next.kind === 'match' && <p className="mt-2 flex gap-2"><span className="chip">{next.is_home ? 'Domicile' : 'Extérieur'}</span></p>}
          </div>
              <ul className="space-y-1.5 text-sm text-white/80">
                <li className="flex items-center gap-2"><CalendarDays size={16} className="text-rose" />{formatKickoff(next.starts_at)}</li>
                {next.meet_at && <li className="flex items-center gap-2"><Clock size={16} className="text-rose" />Rendez-vous {formatTime(next.meet_at)}</li>}
                {next.location && <li className="flex items-center gap-2"><MapPin size={16} className="text-rose" />{next.location}</li>}
              </ul>
            </Link>
            <MeteoBadge lieu={next} startsAt={next.starts_at} />
            {isMatch && <CompteARebours startsAt={next.starts_at} />}
            <div className="border-t border-line pt-5"><ConvocationPanel event={next} compact /></div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Link to="/classement" className="card flex flex-col justify-between gap-3">
          <p className="text-sm font-medium text-mist">Classement</p>
          {rang ? (
            <div>
              <span className="sr-only">{`${rang.rang}${rang.rang === 1 ? 're' : 'e'} sur ${rang.sur} · ${rang.pts} pts`}</span>
              <p className="num text-5xl font-bold leading-none" aria-hidden>{rang.rang}<sup className="text-xl">{rang.rang === 1 ? 're' : 'e'}</sup></p>
              <p className="mt-1 text-sm text-mist" aria-hidden>sur {rang.sur} · <span className="text-white">{rang.pts} pts</span></p>
            </div>
          ) : <p className="num text-5xl font-bold text-white/30">–</p>}
        </Link>
        <Link to="/classement" className="card flex flex-col justify-between gap-3">
          <p className="text-sm font-medium text-mist">Forme</p>
          {forme.length ? (
            <div className="flex gap-1.5" aria-label={`Derniers résultats : ${forme.join(' ')}`}>
              {forme.map((r, i) => <span key={i} className={`num flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold ${ISSUE[r]}`}>{r}</span>)}
            </div>
          ) : <p className="text-sm text-mist">Pas encore de résultat.</p>}
          <p className="flex items-center text-xs font-semibold text-rose">Poule et résultats <ChevronRight size={14} /></p>
        </Link>
      </div>

      {annonce && (
        <Link to="/messages/annonces" className="card flex gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose/15 text-rose"><Megaphone size={20} /></span>
          <span className="min-w-0">
            <span className="eyebrow block">Dernière annonce</span>
            <span className="mt-1 line-clamp-3 block whitespace-pre-wrap text-[15px] leading-relaxed">{annonce.body}</span>
          </span>
        </Link>
      )}

      <EnfantsCard />
      <AnniversairesCard />
      <section>
        <h3 className="eyebrow mb-2 px-1">Suivre le club</h3>
        <Reseaux />
      </section>
    </div>
  )
}
