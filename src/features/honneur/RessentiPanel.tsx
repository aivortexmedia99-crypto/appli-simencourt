import { useEffect, useState } from 'react'
import { HeartPulse } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import * as api from './api'

const FORME = ['😫', '😕', '😐', '🙂', '🤩']
const FATIGUE = ['🪶', '🙂', '😐', '😓', '🥵']
const moy = (l: number[]) => (l.reduce((a, b) => a + b, 0) / l.length).toFixed(1).replace('.', ',')

function Echelle({ nom, icons, value, onChange }: { nom: string; icons: string[]; value: number | null; onChange: (n: number) => void }) {
  return (
    <div>
      <p className="label mb-2">{nom}</p>
      <div className="grid grid-cols-5 gap-2">
        {icons.map((ic, i) => (
          <button key={i} type="button" aria-label={`${nom} ${i + 1} sur 5`} aria-pressed={value === i + 1} onClick={() => onChange(i + 1)}
            className={`rounded-2xl py-2.5 text-2xl ring-1 ring-inset transition-all duration-200 active:scale-95 ${value === i + 1 ? 'bg-rose/25 ring-rose' : 'bg-white/[0.05] ring-line hover:bg-white/[0.1]'}`}>{ic}</button>
        ))}
      </div>
    </div>
  )
}

/** Après le match : ressenti des joueuses (forme, fatigue) ; le coach voit les moyennes. */
export function RessentiPanel({ eventId, lineup, names }: { eventId: string; lineup: string[]; names: Map<string, string> }) {
  const { member } = useSession()
  const [forme, setForme] = useState<number | null>(null)
  const [fatigue, setFatigue] = useState<number | null>(null)
  const [done, setDone] = useState(false)
  const [all, setAll] = useState<api.Ressenti[] | null>(null)
  const isCoach = member?.role === 'coach'
  const joue = !!member && lineup.includes(member.id)

  useEffect(() => {
    if (!member) return
    if (isCoach) api.listRessentis(eventId).then(setAll).catch(() => {})
    else if (joue) api.getMonRessenti(eventId, member.id).then((r) => { if (r) { setForme(r.forme); setFatigue(r.fatigue) } }).catch(() => {})
  }, [member, eventId, isCoach, joue])

  if (!member || (!isCoach && !joue)) return null
  if (isCoach) {
    if (!all) return null
    return (
      <section className="card space-y-3">
        <p className="display flex items-center gap-2 text-xl"><HeartPulse size={20} className="text-rose" />Ressenti des joueuses</p>
        {all.length === 0 ? <p className="text-sm text-mist">Pas encore de réponse.</p> : (
          <>
            <p className="text-sm text-white/85">Forme moyenne {moy(all.map((r) => r.forme))}/5 · fatigue {moy(all.map((r) => r.fatigue))}/5 · {all.length} réponse{all.length > 1 ? 's' : ''}</p>
            <ul className="space-y-1.5 text-sm">
              {all.map((r) => (
                <li key={r.member_id} className="flex justify-between"><span>{names.get(r.member_id) ?? '…'}</span><span>{FORME[r.forme - 1]} {FATIGUE[r.fatigue - 1]}</span></li>
              ))}
            </ul>
          </>
        )}
      </section>
    )
  }
  return (
    <section className="card space-y-4">
      <p className="display flex items-center gap-2 text-xl"><HeartPulse size={20} className="text-rose" />Ton ressenti</p>
      <Echelle nom="Forme" icons={FORME} value={forme} onChange={setForme} />
      <Echelle nom="Fatigue" icons={FATIGUE} value={fatigue} onChange={setFatigue} />
      {done ? <p role="status" className="text-center text-sm text-win">Merci, c’est noté 👍</p> : (
        <button className="btn-primary w-full" disabled={!forme || !fatigue} onClick={async () => {
          try { await api.saveRessenti(eventId, member.id, forme!, fatigue!); setDone(true) } catch { /* réessayer */ }
        }}>Envoyer mon ressenti</button>
      )}
      <p className="text-xs text-mist">Seuls les coachs voient les réponses.</p>
    </section>
  )
}
