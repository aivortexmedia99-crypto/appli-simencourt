import { useState } from 'react'
import { toParisParts, toUtcIso } from '../../lib/dates'
import { saveEvent, type Event } from './api'

type Props = { teamId: string; initial?: Event; onSaved: (e: Event) => void; onCancel: () => void }

const input = 'mt-1 w-full rounded-xl bg-white px-3 py-3 text-navy'

function Toggle<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-2">
      {options.map(([v, label]) => (
        <button type="button" key={v} aria-pressed={value === v} onClick={() => onChange(v)}
          className={`flex-1 rounded-xl py-2 font-semibold ${value === v ? 'bg-rose' : 'bg-white/10'}`}>{label}</button>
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
  const [location, setLocation] = useState(initial?.location ?? '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const isMatch = kind === 'match'

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!date || !time) { setError("Indique la date et l'heure"); return }
    if (isMatch && !opponent.trim()) { setError("Indique l'adversaire"); return }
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
        location: location.trim() || null,
        maps_url: location.trim() ? 'https://maps.google.com/?q=' + encodeURIComponent(location.trim()) : null,
      })
      onSaved(saved)
    } catch {
      setError("L'enregistrement a échoué, réessaie.")
    } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl bg-navy-light p-4">
      <Toggle value={kind} onChange={setKind} options={[['match', 'Match'], ['entrainement', 'Entraînement']]} />
      {isMatch && (
        <>
          <label className="block text-sm">Adversaire<input className={input} value={opponent} onChange={(e) => setOpponent(e.target.value)} /></label>
          <Toggle value={home} onChange={setHome} options={[['dom', 'Domicile'], ['ext', 'Extérieur']]} />
          <label className="block text-sm">Compétition
            <select className={input} value={competition} onChange={(e) => setCompetition(e.target.value as typeof competition)}>
              <option value="championnat">Championnat</option><option value="coupe">Coupe</option><option value="amical">Amical</option>
            </select>
          </label>
          <Toggle value={format} onChange={setFormat} options={[['a11', 'À 11'], ['a8', 'À 8']]} />
        </>
      )}
      <label className="block text-sm">Date<input type="date" className={input} value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <label className="block text-sm">{isMatch ? "Heure du coup d'envoi" : 'Heure'}<input type="time" className={input} value={time} onChange={(e) => setTime(e.target.value)} /></label>
      {isMatch && <label className="block text-sm">Heure de rendez-vous<input type="time" className={input} value={meet} onChange={(e) => setMeet(e.target.value)} /></label>}
      <label className="block text-sm">Lieu<input className={input} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Adresse ou nom du stade" /></label>
      {error && <p role="alert" className="text-sm text-rose">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className="flex-1 rounded-xl bg-white/10 py-3">Annuler</button>
        <button disabled={busy} className="flex-1 rounded-xl bg-rose py-3 font-semibold disabled:opacity-60">Enregistrer</button>
      </div>
    </form>
  )
}
