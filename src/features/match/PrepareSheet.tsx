import { useEffect, useState } from 'react'
import { PageHeader } from '../../ui/PageHeader'
import * as api from './api'
import { listConvocations } from '../convocations/api'
import { getCompo } from '../compo/api'

/** Préparation de la feuille : durée, match de championnat lié, joueuses (titulaires / remplaçantes). */
export function PrepareSheet({ ev, teamId, onCreated }: { ev: api.EventLite; teamId: string; onCreated: () => void }) {
  const [players, setPlayers] = useState<api.Player[]>([])
  const [roles, setRoles] = useState<Record<string, 'tit' | 'rempl' | 'non'>>({})
  const [duree, setDuree] = useState(ev.format === 'a8' ? 70 : 90) // District Artois, seniors F à 8 : 2 × 35 min
  const [comp, setComp] = useState<api.CompMatchChoice[]>([])
  const [compId, setCompId] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([api.listPlayers(teamId), listConvocations(ev.id).catch(() => []), getCompo(ev.id).catch(() => null)]).then(([ps, convs, compo]) => {
      setPlayers(ps)
      const presentes = new Set(convs.filter((c) => c.status === 'presente').map((c) => c.member_id))
      const titulaires = new Set(Object.values(compo?.placements ?? {}))
      setRoles(Object.fromEntries(ps.map((p) => [p.id,
        titulaires.size > 0 ? (titulaires.has(p.id) ? 'tit' : presentes.has(p.id) ? 'rempl' : 'non')
          : presentes.size === 0 || presentes.has(p.id) ? 'tit' : 'non'])))
    })
    api.listOurCompMatches(teamId).then((cs) => {
      setComp(cs)
      const guess = cs.find((c) => ev.opponent && c.label.toLowerCase().includes(ev.opponent.toLowerCase().split(' ')[0]))
      if (guess) setCompId(guess.id)
    })
  }, [ev, teamId])

  const cycle = (v: 'tit' | 'rempl' | 'non') => (v === 'tit' ? 'rempl' : v === 'rempl' ? 'non' : 'tit')
  const tag = { tit: 'Titulaire', rempl: 'Remplaçante', non: 'Absente' }

  return (
    <section className="space-y-4">
      <PageHeader title="Préparer la feuille" kicker="Feuille de match" back />
      <label className="label">Durée du match (minutes)
        <input type="number" min={20} max={120} value={duree} onChange={(e) => setDuree(Number(e.target.value))} className="input mt-1.5" />
      </label>
      <label className="label">Match de championnat
        <select value={compId} onChange={(e) => setCompId(e.target.value)} className="input mt-1.5">
          <option value="">Aucun (amical ou coupe)</option>
          {comp.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </label>
      <div className="list-group">
        <p className="px-5 py-3 text-sm text-mist">Appuie sur une joueuse pour changer son statut.</p>
        {players.map((p) => (
          <button key={p.id} type="button" onClick={() => setRoles((r) => ({ ...r, [p.id]: cycle(r[p.id] ?? 'tit') }))}
            className="flex w-full justify-between px-5 py-3.5 text-left font-medium hover:bg-white/[0.04]">
            <span>{p.display_name}</span>
            <span className={roles[p.id] === 'tit' ? 'text-win' : roles[p.id] === 'rempl' ? 'text-draw' : 'text-white/40'}>{tag[roles[p.id] ?? 'tit']}</span>
          </button>
        ))}
      </div>
      {error && <p role="alert" className="text-sm text-rose">{error}</p>}
      <button className="btn-primary w-full" onClick={async () => {
        const lineup = Object.entries(roles).filter(([, v]) => v !== 'non').map(([member_id, v]) => ({ member_id, titulaire: v === 'tit' }))
        if (!lineup.some((l) => l.titulaire)) { setError('Choisis au moins une titulaire'); return }
        try { await api.createSheet(ev.id, duree, compId || null, lineup); onCreated() } catch { setError("La feuille n'a pas pu être créée, réessaie.") }
      }}>Créer la feuille</button>
    </section>
  )
}
