import { MapPin, Navigation } from 'lucide-react'
import { STADES, mapsLink, stadeLieu } from '../../lib/stades'
import { Initials, PageHeader } from '../../ui/PageHeader'

/** Les stades de la poule, avec l'itinéraire en un clic. */
export function StadesPage() {
  return (
    <section className="space-y-4">
      <PageHeader title="Stades" kicker="Poule C · District Artois" back="/equipe" />
      <ul className="space-y-3">
        {STADES.map((s) => (
          <li key={s.club} className={`card flex items-center gap-4 !p-4 ${s.nous ? 'ring-rose/40' : ''}`}>
            <Initials name={s.club} size={44} us={s.nous} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{s.club}{s.nous && <span className="chip ml-2 bg-rose/15 text-rose ring-rose/30">Chez nous</span>}</p>
              <p className="text-sm text-white/85">{s.stade}</p>
              <p className="flex items-start gap-1 text-xs text-mist"><MapPin size={13} className="mt-0.5 shrink-0" aria-hidden />{s.adresse} {s.ville}</p>
            </div>
            <a href={mapsLink(stadeLieu(s))} target="_blank" rel="noreferrer" aria-label={`Itinéraire vers ${s.club}`}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose text-white transition-all duration-200 hover:bg-rose-strong active:scale-95">
              <Navigation size={18} />
            </a>
          </li>
        ))}
      </ul>
      <p className="px-1 text-xs leading-relaxed text-mist">Adresses reprises du recensement officiel des équipements sportifs. Un club peut jouer sur un autre terrain : vérifie la convocation.</p>
    </section>
  )
}
