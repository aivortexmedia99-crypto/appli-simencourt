import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { CalendarDays, MapPin } from 'lucide-react'
import { formatKickoff } from '../../lib/dates'
import { Empty, Initials, Loading } from '../../ui/PageHeader'
import { Reseaux } from '../club/Reseaux'
import { getPagePublique, type Direct, type PagePublic } from './api'
import { currentMinute } from '../match/logic'

/** Page des supporters, sans compte : prochain match, résultats, classement. */
export function PagePublique() {
  const { slug = '' } = useParams()
  const [p, setP] = useState<PagePublic | null | undefined>(undefined)
  useEffect(() => { getPagePublique(slug).then(setP).catch(() => setP(null)) }, [slug])
  const enDirect = !!p?.direct
  // Pendant un match, la page se met à jour toute seule toutes les 30 secondes.
  useEffect(() => {
    if (!enDirect) return
    const t = setInterval(() => { getPagePublique(slug).then((x) => { if (x) setP(x) }).catch(() => {}) }, 30000)
    return () => clearInterval(t)
  }, [enDirect, slug])
  if (p === undefined) return <Loading />
  if (p === null) return <Empty>Cette page n'est pas disponible.</Empty>
  const us = p.classement.find((l) => l.is_us)?.name
  return (
    <div className="space-y-8 text-left">
      {p.direct && <ScoreDirect d={p.direct} />}
      {p.prochain && !p.direct && (
        <section className="pitch space-y-4 rounded-[2rem] p-6 ring-1 ring-inset ring-line">
          <p className="eyebrow">Prochain match</p>
          <h2 className="display text-[2.4rem]">{p.prochain.opponent}</h2>
          <p className="chip w-fit">{p.prochain.is_home ? 'À domicile' : 'À l’extérieur'}</p>
          <ul className="space-y-1.5 text-sm text-white/85">
            <li className="flex items-center gap-2"><CalendarDays size={16} className="text-rose" />{formatKickoff(p.prochain.starts_at)}</li>
            {p.prochain.location && <li className="flex items-start gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-rose" />{p.prochain.location}</li>}
          </ul>
        </section>
      )}

      {p.a_venir.length > 1 && (
        <section>
          <h3 className="display mb-3 px-1 text-2xl">À venir</h3>
          <ul className="list-group">
            {p.a_venir.slice(1).map((m) => (
              <li key={m.starts_at} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <span className="font-medium">{m.is_home ? 'vs' : '@'} {m.opponent}</span><span className="text-mist">{formatKickoff(m.starts_at)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {p.resultats.length > 0 && (
        <section>
          <h3 className="display mb-3 px-1 text-2xl">Derniers résultats</h3>
          <ul className="list-group">
            {p.resultats.map((r, i) => (
              <li key={i} className="flex items-center gap-2 px-4 py-3 text-[13px]">
                <span className={`flex-1 truncate ${r.home === us ? 'font-bold' : 'text-white/80'}`}>{r.home}</span>
                <span className="num shrink-0 rounded-xl bg-white/[0.08] px-3 py-1 text-lg font-bold">{r.home_score} - {r.away_score}</span>
                <span className={`flex-1 truncate text-right ${r.away === us ? 'font-bold' : 'text-white/80'}`}>{r.away}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {p.classement.length > 0 && (
        <section>
          <h3 className="display mb-1 px-1 text-2xl">Classement</h3>
          {p.poule && <p className="mb-3 px-1 text-xs text-mist">{p.poule}</p>}
          <ul className="list-group">
            {p.classement.map((l) => (
              <li key={l.rang} className={`flex items-center gap-3 px-4 py-2.5 text-sm ${l.is_us ? 'bg-rose/15 font-bold' : ''}`}>
                <span className="num w-6 text-center text-base text-mist">{l.rang}</span>
                <Initials name={l.name} size={28} us={l.is_us} />
                <span className="flex-1 truncate">{l.name}</span>
                <span className="num text-xl font-bold">{l.pts}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <p className="eyebrow mb-3 px-1">Suivez le club</p>
        <Reseaux />
      </section>
    </div>
  )
}

function ScoreDirect({ d }: { d: Direct }) {
  const fini = d.statut === 'termine'
  const minute = currentMinute({ event_id: '', status: d.statut, period_started_at: d.period_started_at, duree: d.duree, comp_match_id: null }, new Date())
  const adv = d.opponent ?? 'Adversaire'
  const [g, dr] = d.is_home === false ? [{ n: adv, s: d.adverse }, { n: 'Simencourt', s: d.nous }] : [{ n: 'Simencourt', s: d.nous }, { n: adv, s: d.adverse }]
  return (
    <section className="pitch space-y-5 rounded-[2rem] p-6 text-center ring-1 ring-inset ring-rose/40" aria-live="polite">
      <div className="flex items-center justify-center gap-2">
        {!fini && <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose" /></span>}
        <p className="eyebrow">{fini ? 'Score final' : 'En direct'}</p>
        {!fini && <p className="num text-lg font-bold text-rose">{d.statut === 'mi_temps' ? 'Mi-temps' : `${minute}'`}</p>}
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <span className="line-clamp-2 text-sm font-semibold">{g.n}</span>
        <span className="num text-6xl font-bold leading-none" aria-label={`Score : Simencourt ${d.nous}, ${adv} ${d.adverse}`}>{g.s} - {dr.s}</span>
        <span className="line-clamp-2 text-sm font-semibold">{dr.n}</span>
      </div>
      {d.buts.some((b) => b.nous) && (
        <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-white/85">
          {d.buts.filter((b) => b.nous).map((b, i) => <li key={i}>{`⚽ ${b.nom ?? 'But'} ${b.minute}'`}</li>)}
        </ul>
      )}
    </section>
  )
}
