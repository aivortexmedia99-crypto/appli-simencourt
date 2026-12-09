import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { useSession } from '../auth/AuthProvider'
import { CLUB_NAME } from '../../lib/club'
import { score, currentMinute, type Action, type Lineup, type Sheet } from './logic'
import * as api from './api'
import { PrepareSheet } from './PrepareSheet'
import { VotePanel } from '../vote/VotePanel'

type Step =
  | { t: 'but_nous' } | { t: 'passe'; buteuse: string }
  | { t: 'but_adv' } | { t: 'carton'; side?: 'nous' | 'adverse'; kind?: 'jaune' | 'rouge' }
  | { t: 'chgt_out' } | { t: 'chgt_in'; out: string }

const btn = 'rounded-xl py-3 font-semibold'

/** Joueuses sur le terrain à un instant : titulaires + entrées - sorties (changement ou rouge). */
function onField(lineup: Lineup[], actions: Action[]): Set<string> {
  const s = new Set(lineup.filter((l) => l.titulaire).map((l) => l.member_id))
  for (const a of actions.filter((x) => x.side === 'nous')) {
    if (a.kind === 'changement') { if (a.member_out_id) s.delete(a.member_out_id); if (a.member_id) s.add(a.member_id) }
    if (a.kind === 'rouge' && a.member_id) s.delete(a.member_id)
  }
  return s
}

export function FeuillePage() {
  const { id = '' } = useParams()
  const { member } = useSession()
  const [ev, setEv] = useState<api.EventLite | null>(null)
  const [sheet, setSheet] = useState<Sheet | null | undefined>(undefined)
  const [lineup, setLineup] = useState<Lineup[]>([])
  const [players, setPlayers] = useState<api.Player[]>([])
  const [actions, setActions] = useState<Action[]>([])
  const [step, setStep] = useState<Step | null>(null)
  const [oppNum, setOppNum] = useState('')
  const [now, setNow] = useState(new Date())
  const [error, setError] = useState<string | null>(null)
  const canScore = member?.role === 'coach' || member?.role === 'arbitre'

  const reload = useCallback(async () => {
    const [s, l, a] = await Promise.all([api.getSheet(id), api.listLineup(id), api.listActions(id)])
    setSheet(s); setLineup(l); setActions(a)
  }, [id])

  useEffect(() => {
    api.getEventLite(id).then(setEv)
    if (member) api.listPlayers(member.team_id).then(setPlayers)
    reload()
    const stop = api.subscribeMatch(id, reload)
    const t = setInterval(() => setNow(new Date()), 15000)
    return () => { stop(); clearInterval(t) }
  }, [id, member, reload])

  const name = useMemo(() => new Map(players.map((p) => [p.id, p.display_name])), [players])
  const field = useMemo(() => onField(lineup, actions), [lineup, actions])
  const bench = lineup.filter((l) => !field.has(l.member_id) && !actions.some((a) => a.side === 'nous' && (a.member_out_id === l.member_id || (a.kind === 'rouge' && a.member_id === l.member_id))))

  if (sheet === undefined || !ev) return <p className="text-white/60">Chargement…</p>
  if (sheet === null) {
    return canScore && member
      ? <PrepareSheet ev={ev} teamId={member.team_id} onCreated={reload} />
      : <p>La feuille de match n'est pas encore ouverte.</p>
  }

  const minute = currentMinute(sheet, now)
  const sc = score(actions)
  const live = sheet.status === 'premiere' || sheet.status === 'seconde'

  async function save(a: Partial<api.NewAction>) {
    setError(null); setStep(null); setOppNum('')
    try {
      await api.addAction({ event_id: id, side: 'nous', kind: 'but', minute: Math.max(1, minute), member_id: null, assist_member_id: null,
        member_out_id: null, opp_number: null, opp_name: null, ...a })
      await reload()
    } catch { setError("L'action n'est pas passée, réessaie.") }
  }

  const label = (a: Action) => {
    const who = a.side === 'nous' ? (a.member_id ? name.get(a.member_id) ?? '?' : CLUB_NAME) : `${ev.opponent ?? 'Adversaire'}${a.opp_number != null ? ' n°' + a.opp_number : ''}`
    if (a.kind === 'but') return `⚽ ${who}${a.assist_member_id ? ` (passe ${name.get(a.assist_member_id) ?? '?'})` : ''}`
    if (a.kind === 'jaune') return `🟨 ${who}`
    if (a.kind === 'rouge') return `🟥 ${who}`
    return `🔁 ${name.get(a.member_id ?? '') ?? '?'} entre, ${name.get(a.member_out_id ?? '') ?? '?'} sort`
  }

  const PlayerButtons = ({ ids, onPick }: { ids: string[]; onPick: (id: string) => void }) => (
    <div className="grid grid-cols-2 gap-2">
      {ids.map((pid) => <button key={pid} className={`${btn} bg-white/10`} onClick={() => onPick(pid)}>{name.get(pid) ?? '?'}</button>)}
    </div>
  )
  const fieldIds = [...field]

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-navy-light p-4 text-center">
        <p className="text-sm text-white/60">{sheet.status === 'avant' ? 'Avant le match' : sheet.status === 'mi_temps' ? 'Mi-temps' : sheet.status === 'termine' ? 'Terminé' : `${minute}'`}</p>
        <div className="mt-1 flex items-center justify-center gap-3 text-lg">
          <span className="flex-1 text-right font-semibold">Simencourt</span>
          <span className="text-3xl font-bold">{sc.nous} - {sc.adverse}</span>
          <span className="flex-1 text-left font-semibold">{ev.opponent ?? 'Adversaire'}</span>
        </div>
        {live && <p className="mt-1 text-xs text-rose">● En direct</p>}
      </section>

      {canScore && sheet.status !== 'termine' && (
        <section className="space-y-3">
          {sheet.status === 'avant' && <button className={`${btn} w-full bg-rose`} onClick={() => api.setStatus(id, 'premiere').then(reload)}>Coup d'envoi</button>}
          {live && !step && (
            <div className="grid grid-cols-2 gap-2">
              <button className={`${btn} bg-emerald-600`} onClick={() => setStep({ t: 'but_nous' })}>⚽ But Simencourt</button>
              <button className={`${btn} bg-white/10`} onClick={() => setStep({ t: 'but_adv' })}>⚽ But adverse</button>
              <button className={`${btn} bg-amber-500 text-navy`} onClick={() => setStep({ t: 'carton' })}>🟨 Carton</button>
              <button className={`${btn} bg-white/10`} onClick={() => setStep({ t: 'chgt_out' })}>🔁 Changement</button>
            </div>
          )}
          {step && (
            <div className="space-y-2 rounded-xl bg-navy-light p-3">
              {step.t === 'but_nous' && (<><p className="font-semibold">Qui a marqué ?</p><PlayerButtons ids={fieldIds} onPick={(b) => setStep({ t: 'passe', buteuse: b })} /></>)}
              {step.t === 'passe' && (<><p className="font-semibold">Passe décisive ?</p>
                <PlayerButtons ids={fieldIds.filter((x) => x !== step.buteuse)} onPick={(p) => save({ kind: 'but', member_id: step.buteuse, assist_member_id: p })} />
                <button className={`${btn} w-full bg-white/10`} onClick={() => save({ kind: 'but', member_id: step.buteuse })}>Sans passe</button></>)}
              {step.t === 'but_adv' && (<>
                <label className="block text-sm">Numéro (facultatif)<input inputMode="numeric" className="mt-1 w-full rounded-lg bg-white px-3 py-2 text-navy" value={oppNum} onChange={(e) => setOppNum(e.target.value.replace(/\D/g, '').slice(0, 2))} /></label>
                <button className={`${btn} w-full bg-rose`} onClick={() => save({ side: 'adverse', kind: 'but', opp_number: oppNum ? Number(oppNum) : null })}>Valider</button></>)}
              {step.t === 'carton' && !step.kind && (<><p className="font-semibold">Quel carton ?</p><div className="grid grid-cols-2 gap-2">
                <button className={`${btn} bg-amber-500 text-navy`} onClick={() => setStep({ t: 'carton', kind: 'jaune' })}>Jaune</button>
                <button className={`${btn} bg-red-600`} onClick={() => setStep({ t: 'carton', kind: 'rouge' })}>Rouge</button></div></>)}
              {step.t === 'carton' && step.kind && !step.side && (<><p className="font-semibold">Pour quelle équipe ?</p><div className="grid grid-cols-2 gap-2">
                <button className={`${btn} bg-white/10`} onClick={() => setStep({ ...step, side: 'nous' })}>Simencourt</button>
                <button className={`${btn} bg-white/10`} onClick={() => setStep({ ...step, side: 'adverse' })}>{ev.opponent ?? 'Adversaire'}</button></div></>)}
              {step.t === 'carton' && step.kind && step.side === 'nous' && (<><p className="font-semibold">Quelle joueuse ?</p>
                <PlayerButtons ids={fieldIds} onPick={(p) => save({ kind: step.kind, member_id: p })} /></>)}
              {step.t === 'carton' && step.kind && step.side === 'adverse' && (<>
                <label className="block text-sm">Numéro (facultatif)<input inputMode="numeric" className="mt-1 w-full rounded-lg bg-white px-3 py-2 text-navy" value={oppNum} onChange={(e) => setOppNum(e.target.value.replace(/\D/g, '').slice(0, 2))} /></label>
                <button className={`${btn} w-full bg-rose`} onClick={() => save({ side: 'adverse', kind: step.kind, opp_number: oppNum ? Number(oppNum) : null })}>Valider</button></>)}
              {step.t === 'chgt_out' && (<><p className="font-semibold">Qui sort ?</p><PlayerButtons ids={fieldIds} onPick={(o) => setStep({ t: 'chgt_in', out: o })} /></>)}
              {step.t === 'chgt_in' && (<><p className="font-semibold">Qui entre ?</p>
                {bench.length === 0 ? <p className="text-sm text-white/60">Aucune remplaçante disponible.</p> :
                  <PlayerButtons ids={bench.map((b) => b.member_id)} onPick={(i) => save({ kind: 'changement', member_id: i, member_out_id: step.out })} />}</>)}
              <button className="w-full py-2 text-sm text-white/60" onClick={() => { setStep(null); setOppNum('') }}>Annuler</button>
            </div>
          )}
          {error && <p role="alert" className="text-sm text-rose">{error}</p>}
          {actions.length > 0 && !step && (
            <button className="w-full rounded-xl bg-white/5 py-2 text-sm" onClick={async () => { await api.deleteAction(actions[actions.length - 1].id); reload() }}>
              Annuler la dernière action
            </button>
          )}
          {sheet.status === 'premiere' && <button className={`${btn} w-full bg-white/10`} onClick={() => api.setStatus(id, 'mi_temps').then(reload)}>Mi-temps</button>}
          {sheet.status === 'mi_temps' && <button className={`${btn} w-full bg-rose`} onClick={() => api.setStatus(id, 'seconde').then(reload)}>Reprise (2e mi-temps)</button>}
          {sheet.status === 'seconde' && (
            <button className={`${btn} w-full bg-white/10`} onClick={async () => {
              if (!window.confirm('Siffler la fin du match ? Le score sera enregistré.')) return
              await api.terminer(id); reload()
            }}>Fin du match</button>
          )}
        </section>
      )}

      {sheet.status === 'termine' && (
        <VotePanel eventId={id} lineup={lineup.map((l) => ({ id: l.member_id, name: name.get(l.member_id) ?? '?' }))} />
      )}

      <section>
        <h3 className="mb-2 font-semibold">Déroulé</h3>
        {actions.length === 0 ? <p className="text-sm text-white/60">Aucune action pour l'instant.</p> : (
          <ul className="space-y-1 rounded-xl bg-navy-light p-3 text-sm">
            {[...actions].reverse().map((a) => <li key={a.id}>{a.minute}' {label(a)}</li>)}
          </ul>
        )}
      </section>
    </div>
  )
}
