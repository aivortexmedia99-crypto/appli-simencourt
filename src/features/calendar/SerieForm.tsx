import { useState } from 'react'
import { toUtcIso } from '../../lib/dates'
import { findStade, mapsLink, stadeLieu } from '../../lib/stades'
import { saveEvents } from './api'
import { datesSerie } from './serie'

const JOURS: [number, string][] = [[1, 'Lundi'], [2, 'Mardi'], [3, 'Mercredi'], [4, 'Jeudi'], [5, 'Vendredi'], [6, 'Samedi'], [0, 'Dimanche']]
const notreStade = stadeLieu(findStade('SIMENCOURT')!)

/** Création d'une série d'entraînements (mêmes jours et heures, sur une période). */
export function SerieForm({ teamId, onDone, onCancel }: { teamId: string; onDone: (n: number) => void; onCancel: () => void }) {
  const [jours, setJours] = useState<number[]>([])
  const [du, setDu] = useState('')
  const [au, setAu] = useState('')
  const [debut, setDebut] = useState('19:00')
  const [fin, setFin] = useState('20:30')
  const [lieu, setLieu] = useState(notreStade)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const dates = du && au ? datesSerie(du, au, jours) : []

  async function creer() {
    if (dates.length === 0) { setError('Choisis les jours et la période'); return }
    if (!debut || (fin && fin <= debut)) { setError("L'heure de fin doit être après le début"); return }
    setBusy(true); setError(null)
    try {
      const n = await saveEvents(dates.map((d) => ({
        team_id: teamId, kind: 'entrainement' as const, competition: null, opponent: null, is_home: null, format: 'a8' as const,
        starts_at: toUtcIso(d, debut), ends_at: fin ? toUtcIso(d, fin) : null, meet_at: null,
        location: lieu.trim() || null, maps_url: lieu.trim() ? mapsLink(lieu.trim()) : null,
      })))
      onDone(n)
    } catch { setError("La création a échoué, réessaie.") } finally { setBusy(false) }
  }

  const input = 'input mt-1.5'
  return (
    <div className="space-y-4">
      <p className="display text-xl">Série d'entraînements</p>
      <fieldset>
        <legend className="label mb-2">Jours</legend>
        <div className="flex flex-wrap gap-2">
          {JOURS.map(([n, l]) => (
            <label key={n} className={`chip cursor-pointer py-2 text-sm ${jours.includes(n) ? 'bg-rose text-white ring-rose' : 'hover:bg-white/[0.12]'}`}>
              <input type="checkbox" className="sr-only" aria-label={l} checked={jours.includes(n)}
                onChange={(e) => setJours((j) => (e.target.checked ? [...j, n] : j.filter((x) => x !== n)))} />{l.slice(0, 3)}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <label className="label">Du<input type="date" className={input} value={du} onChange={(e) => setDu(e.target.value)} /></label>
        <label className="label">Au<input type="date" className={input} value={au} onChange={(e) => setAu(e.target.value)} /></label>
        <label className="label">Début<input type="time" className={input} value={debut} onChange={(e) => setDebut(e.target.value)} /></label>
        <label className="label">Fin<input type="time" className={input} value={fin} onChange={(e) => setFin(e.target.value)} /></label>
      </div>
      <label className="label">Lieu<input className={input} value={lieu} onChange={(e) => setLieu(e.target.value)} /></label>
      <p className="text-sm text-mist">{dates.length} séance{dates.length > 1 ? 's' : ''}</p>
      {error && <p role="alert" className="text-sm text-rose">{error}</p>}
      <div className="flex gap-2">
        <button type="button" className="btn-ghost flex-1" onClick={onCancel}>Annuler</button>
        <button type="button" disabled={busy || dates.length === 0} className="btn-primary flex-1" onClick={creer}>Créer les {dates.length} séances</button>
      </div>
    </div>
  )
}
