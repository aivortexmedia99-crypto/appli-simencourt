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
    <section className="space-y-2">
      <h3 className="font-semibold">🚗 Covoiturage</h3>
      {rides.length === 0 && <p className="text-sm text-white/60">Personne n'a encore proposé de voiture.</p>}
      <ul className="space-y-2">
        {rides.map((r) => {
          const libres = r.seats - r.passengers.length
          const mine = r.driver_member_id === member.id
          const inside = r.passengers.includes(member.id)
          return (
            <li key={r.id} className="rounded-xl bg-navy-light p-3 text-sm">
              <p className="font-semibold">{names.get(r.driver_member_id) ?? '…'} · {libres} place{libres > 1 ? 's' : ''} libre{libres > 1 ? 's' : ''}</p>
              {r.depart && <p className="text-white/70">Départ : {r.depart}</p>}
              {r.passengers.length > 0 && <p className="text-white/60">Avec : {r.passengers.map((p) => names.get(p) ?? '…').join(', ')}</p>}
              <div className="mt-2">
                {mine || member.role === 'coach' ? (
                  <button className="text-white/60 underline" onClick={async () => { await api.deleteRide(r.id); reload() }}>Retirer cette voiture</button>
                ) : (inside || libres > 0) && (
                  <button className={`rounded-lg px-3 py-1 font-semibold ${inside ? 'bg-white/10' : 'bg-rose'}`} onClick={async () => {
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
      {!iDrive && !form && <button className="w-full rounded-xl bg-white/10 py-2 text-sm" onClick={() => setForm(true)}>Je propose ma voiture</button>}
      {form && (
        <div className="space-y-2 rounded-xl bg-navy-light p-3">
          <label className="block text-sm">Places libres
            <select value={seats} onChange={(e) => setSeats(Number(e.target.value))} className="mt-1 w-full rounded-lg bg-white px-3 py-2 text-navy">
              {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label className="block text-sm">Départ (lieu, heure)
            <input maxLength={80} value={depart} onChange={(e) => setDepart(e.target.value)} className="mt-1 w-full rounded-lg bg-white px-3 py-2 text-navy" placeholder="Église de Simencourt, 8h45" />
          </label>
          <div className="flex gap-2">
            <button className="flex-1 py-2 text-sm text-white/60" onClick={() => setForm(false)}>Annuler</button>
            <button className="flex-1 rounded-lg bg-rose py-2 font-semibold" onClick={async () => { await api.proposeRide(eventId, seats, depart.trim()); setForm(false); setDepart(''); reload() }}>Proposer</button>
          </div>
        </div>
      )}
    </section>
  )
}
