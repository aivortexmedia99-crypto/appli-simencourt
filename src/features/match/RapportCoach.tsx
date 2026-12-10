import { useEffect, useState } from 'react'
import { ChevronDown, Lock, NotebookPen } from 'lucide-react'
import { getRapport, saveRapport, type Rapport } from './rapport'

/** Notes tactiques du coach sur le match : visibles seulement par les coachs et dirigeants. */
export function RapportCoach({ eventId }: { eventId: string }) {
  const [r, setR] = useState<Rapport | null>(null)
  const [ouvert, setOuvert] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => { getRapport(eventId).then(setR).catch(() => setR({ points_forts: '', a_travailler: '', notes: '' })) }, [eventId])
  if (!r) return null
  const rempli = !!(r.points_forts || r.a_travailler || r.notes)
  const champ = (cle: keyof Rapport, label: string, rows: number, max: number, ph: string) => (
    <label className="label">{label}
      <textarea className="input mt-1.5 min-h-0 resize-y" rows={rows} maxLength={max} value={r[cle]} placeholder={ph}
        onChange={(e) => { setR({ ...r, [cle]: e.target.value }); setMsg(null) }} />
    </label>
  )
  return (
    <section className="card space-y-3">
      <button className="flex w-full items-center gap-3 text-left" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)}>
        <NotebookPen size={20} className="shrink-0 text-rose" />
        <span className="min-w-0 flex-1">
          <span className="display block text-xl">Rapport du coach</span>
          <span className="flex items-center gap-1 text-xs text-mist"><Lock size={12} />{rempli ? 'Rédigé · visible par le staff seulement' : 'Visible par le staff seulement'}</span>
        </span>
        <ChevronDown size={20} className={`shrink-0 text-mist transition-transform duration-200 ${ouvert ? 'rotate-180' : ''}`} />
      </button>
      {ouvert && <>
        {champ('points_forts', 'Points forts', 2, 1000, 'Ce qui a bien marché')}
        {champ('a_travailler', 'À travailler', 2, 1000, 'À revoir à l’entraînement')}
        {champ('notes', 'Notes', 4, 3000, 'Joueuses, tactique, arbitrage…')}
        {msg && <p role="status" className="text-sm">{msg}</p>}
        <button className="btn-primary w-full" onClick={async () => {
          try { await saveRapport(eventId, r); setMsg('Rapport enregistré ✅') } catch { setMsg("L'enregistrement a échoué, réessaie.") }
        }}>Enregistrer le rapport</button>
      </>}
    </section>
  )
}
