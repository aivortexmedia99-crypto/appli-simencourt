import { vibrer } from '../../lib/haptique'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Minus, Plus, Target } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { monProno, nbPronos, pronostiquer } from './api'

function Compteur({ label, v, set }: { label: string; v: number; set: (n: number) => void }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <span className="line-clamp-1 text-sm font-semibold">{label}</span>
      <div className="flex items-center gap-3">
        <button aria-label={`${label} -1`} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20" onClick={() => set(Math.max(0, v - 1))}><Minus size={16} /></button>
        <span className="num w-8 text-center text-4xl font-bold">{v}</span>
        <button aria-label={`${label} +1`} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20" onClick={() => set(Math.min(30, v + 1))}><Plus size={16} /></button>
      </div>
    </div>
  )
}

/** Prono du score avant le match (modifiable jusqu'au coup d'envoi). */
export function PronoPanel({ eventId, opponent, startsAt }: { eventId: string; opponent: string | null; startsAt: string }) {
  const { member } = useSession()
  const [n, setN] = useState(0)
  const [x, setX] = useState(0)
  const [deja, setDeja] = useState(false)
  const [total, setTotal] = useState(0)
  const [msg, setMsg] = useState<string | null>(null)
  const ouvert = new Date(startsAt).getTime() > Date.now()
  useEffect(() => {
    if (!member) return
    monProno(eventId, member.id).then((p) => { if (p) { setN(p.nous); setX(p.eux); setDeja(true) } }).catch(() => {})
    nbPronos(eventId).then(setTotal).catch(() => {})
  }, [eventId, member])
  if (!member || !ouvert) return null
  return (
    <section className="card space-y-4">
      <div className="flex items-center justify-between">
        <p className="display flex items-center gap-2 text-xl"><Target size={20} className="text-rose" />Ton prono</p>
        <Link to="/defis" className="text-xs text-mist hover:text-white">{total} prono{total > 1 ? 's' : ''} · classement</Link>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Compteur label="Simencourt" v={n} set={setN} />
        <Compteur label={opponent ?? 'Adversaire'} v={x} set={setX} />
      </div>
      {msg && <p role="status" className="text-center text-sm">{msg}</p>}
      <button className="btn-primary w-full" onClick={async () => {
        try { await pronostiquer(eventId, n, x); vibrer('succes'); setDeja(true); setMsg(`Prono enregistré : ${n} - ${x} ✅`) } catch { setMsg("Le prono n'est pas passé (match déjà commencé ?).") }
      }}>{deja ? 'Modifier mon prono' : 'Valider mon prono'}</button>
      <p className="text-center text-xs text-mist">3 points pour le score exact, 1 point pour le bon résultat.</p>
    </section>
  )
}
