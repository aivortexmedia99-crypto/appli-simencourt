import { Car } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useSession } from '../auth/AuthProvider'
import * as api from './api'

const MESSAGES: Record<string, string> = { complet: 'Cette voiture est complète.' }

export function CovoitPanel({ eventId }: { eventId: string }) {
  const { member } = useSession()
  const [rides, setRides] = useState<api.Ride[]>([])
  const [names, setNames] = useState<Map<string, string>>(new Map())
  const [form, setForm] = useState(false)
  const [seats, setSeats] = useState(3)
  const [depart, setDepart] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const reload = useCallback(() => { api.listRides(eventId).then(setRides) }, [eventId])
  useEffect(() => { if (member) { api.listNames(member.team_id).then(setNames); reload() } }, [member, reload])
  if (!member) return null
  const iDrive = rides.some((r) => r.driver_member_id === member.id)

  return (
    <section className="space-y-3">
      <h3 className="display flex items-center gap-2 px-1 text-2xl"><Car size={22} className="text-rose" />Covoiturage</h3>
      {rides.length === 0 && <p className="text-sm text-mist">Personne n'a encore proposé de voiture.</p>}
      <ul className="space-y-3">
        {rides.map((r) => {
          const libres = r.seats - r.passengers.length
          const mine = r.driver_member_id === member.id
          const inside = r.passengers.includes(member.id)
          return (
            <li key={r.id} className="card text-sm">
              <p className="text-base font-semibold">{names.get(r.driver_member_id) ?? '…'} · {libres} place{libres > 1 ? 's' : ''} libre{libres > 1 ? 's' : ''}</p>
              {r.depart && <p className="text-white/70">Départ : {r.depart}</p>}
              {r.passengers.length > 0 && <p className="text-mist">Avec : {r.passengers.map((p) => names.get(p) ?? '…').join(', ')}</p>}
              <div className="mt-2">
                {mine || member.role === 'coach' ? (
                  <button className="text-sm text-mist underline underline-offset-4 hover:text-white" onClick={async () => { await api.deleteRide(r.id); reload() }}>Retirer cette voiture</button>
                ) : (inside || libres > 0) && (
                  <button className={inside ? 'btn-ghost btn-sm' : 'btn-primary btn-sm'} onClick={async () => {
                    setErr(null)
                    try { await api.joinRide(r.id) } catch (e) { setErr(MESSAGES[(e as Error).message] ?? 'Ça n\'a pas marché, réessaie.') }
                    reload()
                  }}>{inside ? 'Je descends' : 'Je monte'}</button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      {err && <p role="alert" className="text-sm text-rose">{err}</p>}
      {!iDrive && !form && <button className="btn-ghost w-full" onClick={() => setForm(true)}>Je propose ma voiture</button>}
      {form && (
        <div className="card space-y-3">
          <label className="label">Places libres
            <select value={seats} onChange={(e) => setSeats(Number(e.target.value))} className="input mt-1.5">
              {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label className="label">Départ (lieu, heure)
            <input maxLength={80} value={depart} onChange={(e) => setDepart(e.target.value)} className="input mt-1.5" placeholder="Église de Simencourt, 8h45" />
          </label>
          <div className="flex gap-2">
            <button className="btn-ghost flex-1" onClick={() => setForm(false)}>Annuler</button>
            <button className="btn-primary flex-1" onClick={async () => { await api.proposeRide(eventId, seats, depart.trim()); setForm(false); setDepart(''); reload() }}>Proposer</button>
          </div>
        </div>
      )}
    </section>
  )
}
