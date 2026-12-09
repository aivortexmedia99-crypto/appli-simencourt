import { useState } from 'react'
import { toParisParts, toUtcIso } from '../../lib/dates'
import { saveEvent, type Event } from './api'
import { findStade, mapsLink, stadeLieu } from '../../lib/stades'

type Props = { teamId: string; initial?: Event; onSaved: (e: Event) => void; onCancel: () => void }

const input = 'mt-1 w-full input'

function Toggle<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-1 rounded-2xl bg-ink/60 p-1 ring-1 ring-inset ring-line">
      {options.map(([v, label]) => (
        <button type="button" key={v} aria-pressed={value === v} onClick={() => onChange(v)}
          className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition-all duration-200 ${value === v ? 'bg-rose text-white shadow-[0_8px_20px_-10px_var(--color-rose)]' : 'text-mist hover:text-white'}`}>{label}</button>
      ))}
    </div>
  )
}

export function EvenementForm({ teamId, initial, onSaved, onCancel }: Props) {
  const start = initial ? toParisParts(initial.starts_at) : { date: '', time: '' }
  const [kind, setKind] = useState<Event['kind']>(initial?.kind ?? 'match')
  const [opponent, setOpponent] = useState(initial?.opponent ?? '')
  const [home, setHome] = useState<'dom' | 'ext'>(initial?.is_home === false ? 'ext' : 'dom')
  const [competition, setCompetition] = useState<NonNullable<Event['competition']>>(initial?.competition ?? 'championnat')
  const [format, setFormat] = useState<Event['format']>(initial?.format ?? 'a11')
  const [date, setDate] = useState(start.date)
  const [time, setTime] = useState(start.time)
  const [meet, setMeet] = useState(initial?.meet_at ? toParisParts(initial.meet_at).time : '')
  const [end, setEnd] = useState(initial?.ends_at ? toParisParts(initial.ends_at).time : '')
  const [typed, setTyped] = useState(initial?.location ?? '')
  const [touched, setTouched] = useState(!!initial?.location)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const isMatch = kind === 'match'
  // Tant que le lieu n'a pas été saisi à la main, on propose le stade (le nôtre à domicile, celui de l'adversaire à l'extérieur).
  const stade = isMatch ? findStade(home === 'dom' ? 'SIMENCOURT' : opponent) : null
  const location = touched ? typed : stade ? stadeLieu(stade) : typed

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!date || !time) { setError("Indique la date et l'heure"); return }
    if (isMatch && !opponent.trim()) { setError("Indique l'adversaire"); return }
    if (end && end <= time) { setError("L'heure de fin doit être après le début"); return }
    setBusy(true); setError(null)
    try {
      const saved = await saveEvent({
        ...(initial ? { id: initial.id } : {}),
        team_id: teamId,
        kind,
        competition: isMatch ? competition : null,
        opponent: isMatch ? opponent.trim() : null,
        is_home: isMatch ? home === 'dom' : null,
        format: isMatch ? format : 'a11',
        starts_at: toUtcIso(date, time),
        meet_at: isMatch && meet ? toUtcIso(date, meet) : null,
        ends_at: end ? toUtcIso(date, end) : null,
        location: location.trim() || null,
        maps_url: location.trim() ? mapsLink(location.trim()) : null,
      })
      onSaved(saved)
    } catch {
      setError("L'enregistrement a échoué, réessaie.")
    } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Toggle value={kind} onChange={setKind} options={[['match', 'Match'], ['entrainement', 'Entraînement']]} />
      {isMatch && (
        <>
          <label className="label">Adversaire<input className={input} value={opponent} onChange={(e) => setOpponent(e.target.value)} /></label>
          <Toggle value={home} onChange={setHome} options={[['dom', 'Domicile'], ['ext', 'Extérieur']]} />
          <label className="label">Compétition
            <select className={input} value={competition} onChange={(e) => setCompetition(e.target.value as typeof competition)}>
              <option value="championnat">Championnat</option><option value="coupe">Coupe</option><option value="amical">Amical</option>
            </select>
          </label>
          <Toggle value={format} onChange={setFormat} options={[['a11', 'À 11'], ['a8', 'À 8']]} />
        </>
      )}
      <label className="label">Date<input type="date" className={input} value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="label">{isMatch ? "Heure du coup d'envoi" : 'Heure'}<input type="time" className={input} value={time} onChange={(e) => setTime(e.target.value)} /></label>
        <label className="label">Heure de fin<input type="time" className={input} value={end} onChange={(e) => setEnd(e.target.value)} /></label>
      </div>
      {isMatch && <label className="label">Heure de rendez-vous<input type="time" className={input} value={meet} onChange={(e) => setMeet(e.target.value)} /></label>}
      <label className="label">Lieu<input className={input} value={location} onChange={(e) => { setTouched(true); setTyped(e.target.value) }} placeholder="Adresse ou nom du stade" /></label>
      {error && <p role="alert" className="text-sm text-rose">{error}</p>}
      <div className="flex gap-1 rounded-2xl bg-ink/60 p-1 ring-1 ring-inset ring-line">
        <button type="button" onClick={onCancel} className="btn-ghost flex-1">Annuler</button>
        <button disabled={busy} className="btn-primary flex-1">Enregistrer</button>
      </div>
    </form>
  )
}
