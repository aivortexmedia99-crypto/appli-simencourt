import { useEffect, useState } from 'react'
import { findStade } from '../../lib/stades'
import { libelleMeteo, meteoAHeure, meteoUrl, type Meteo } from '../../lib/meteo'

type Lieu = { is_home: boolean | null; opponent: string | null; kind: 'match' | 'entrainement' }

/** Météo prévue à l'heure du rendez-vous (jusqu'à 10 jours avant), au stade du match. */
export function MeteoBadge({ lieu, startsAt }: { lieu: Lieu; startsAt: string }) {
  const [m, setM] = useState<Meteo | null>(null)
  const dans = (new Date(startsAt).getTime() - Date.now()) / 86400000
  const proche = dans > -0.2 && dans < 10
  const stade = findStade(lieu.kind === 'match' && lieu.is_home === false ? lieu.opponent : 'SIMENCOURT')
  useEffect(() => {
    if (!proche || !stade) return
    fetch(meteoUrl(stade.lat, stade.lon, startsAt)).then((r) => r.json()).then((d) => setM(meteoAHeure(d, startsAt))).catch(() => {})
  }, [proche, stade, startsAt])
  if (!m) return null
  const l = libelleMeteo(m.code)
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-ink/40 px-4 py-3 ring-1 ring-inset ring-line">
      <div className="min-w-0">
        <p className="font-semibold">{`${l.emoji} ${l.label} · ${m.temp} °C`}</p>
        <p className="text-xs text-mist">{`Pluie ${m.pluie} % · vent ${m.vent} km/h`}</p>
      </div>
    </div>
  )
}
