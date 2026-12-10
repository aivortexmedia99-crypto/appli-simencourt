import { vibrer } from '../../lib/haptique'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { Empty, Initials, Loading, PageHeader } from '../../ui/PageHeader'
import { useSession } from '../auth/AuthProvider'
import { CLUB_NAME } from '../../lib/club'
import { score, currentMinute, type Action, type Lineup, type Sheet } from './logic'
import * as api from './api'
import { PrepareSheet } from './PrepareSheet'
import { VotePanel } from '../vote/VotePanel'
import { AfficheMvpButton, AfficheResultatButton } from '../affiches/AfficheButtons'
import { RessentiPanel } from '../honneur/RessentiPanel'
import { RapportCoach } from './RapportCoach'
import { CloudOff, Maximize2 } from 'lucide-react'
import { Frise } from './Frise'
import { Celebration } from './Celebration'
import { ScoreGeant } from './ScoreGeant'
import { appliquer, envoyer, fileAttente, garderCopie, lireCopie, mettreEnFile, type Op } from './offline'

type Step =
  | { t: 'but_nous' } | { t: 'passe'; buteuse: string }
  | { t: 'but_adv' } | { t: 'carton'; side?: 'nous' | 'adverse'; kind?: 'jaune' | 'rouge' }
  | { t: 'chgt_out' } | { t: 'chgt_in'; out: string }

const btn = 'btn'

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
  const [plein, setPlein] = useState(false)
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

  const [enAttente, setEnAttente] = useState(() => fileAttente(id).length)
  type Copie = { ev: api.EventLite | null; players: api.Player[]; sheet: Sheet | null; lineup: Lineup[]; actions: Action[] }

  /** État du serveur + gestes pas encore envoyés ; sans réseau, dernier état connu. */
  const reload = useCallback(async () => {
    const file = fileAttente(id)
    setEnAttente(file.length)
    try {
      const [s, l, a] = await Promise.all([api.getSheet(id), api.listLineup(id), api.listActions(id)])
      const c = lireCopie<Copie>(id)
      garderCopie(id, { ...c, sheet: s, lineup: l, actions: a })
      const m = s ? appliquer({ sheet: s, actions: a }, file) : null
      setSheet(m ? m.sheet : s); setLineup(l); setActions(m ? m.actions : a)
    } catch {
      const c = lireCopie<Copie>(id)
      if (c?.sheet) { const m = appliquer({ sheet: c.sheet, actions: c.actions }, file); setSheet(m.sheet); setLineup(c.lineup); setActions(m.actions) }
      else setSheet((x) => (x === undefined ? null : x))
    }
  }, [id])

  const vider = useCallback(async () => {
    if (fileAttente(id).length === 0) return
    const r = await envoyer(id, {
      ajout: (a) => api.addAction(a), suppression: (x) => api.deleteAction(x),
      statut: (st, at) => api.setStatus(id, st, at), terminer: () => api.terminer(id),
    })
    if (r.rejetees) setError(`${r.rejetees} action${r.rejetees > 1 ? 's ont' : ' a'} été refusée${r.rejetees > 1 ? 's' : ''} par le serveur.`)
    await reload()
  }, [id, reload])

  useEffect(() => {
    api.getEventLite(id).then((e) => { setEv(e); garderCopie(id, { ...lireCopie<Copie>(id), ev: e }) })
      .catch(() => setEv(lireCopie<Copie>(id)?.ev ?? null))
    if (member) api.listPlayers(member.team_id).then((p) => { setPlayers(p); garderCopie(id, { ...lireCopie<Copie>(id), players: p }) })
      .catch(() => setPlayers(lireCopie<Copie>(id)?.players ?? []))
    reload().then(vider)
    const stop = api.subscribeMatch(id, reload)
    const t = setInterval(() => setNow(new Date()), 15000)
    const relance = setInterval(vider, 20000)
    const enLigne = () => { vider() }
    window.addEventListener('online', enLigne)
    return () => { stop(); clearInterval(t); clearInterval(relance); window.removeEventListener('online', enLigne) }
  }, [id, member, reload, vider])

  /** Chaque geste est d'abord gardé sur le téléphone, affiché tout de suite, puis envoyé. */
  async function geste(op: Op) {
    vibrer(op.type === 'ajout' && op.action.kind === 'but' ? 'succes' : 'tap')
    mettreEnFile(id, op)
    setEnAttente(fileAttente(id).length)
    if (sheet) { const m = appliquer({ sheet, actions }, [op]); setSheet(m.sheet); setActions(m.actions) }
    await vider()
  }
  const nouvelId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)))

  const name = useMemo(() => new Map(players.map((p) => [p.id, p.display_name])), [players])
  const field = useMemo(() => onField(lineup, actions), [lineup, actions])
  const bench = lineup.filter((l) => !field.has(l.member_id) && !actions.some((a) => a.side === 'nous' && (a.member_out_id === l.member_id || (a.kind === 'rouge' && a.member_id === l.member_id))))

  if (sheet === undefined || !ev) return <Loading />
  if (sheet === null) {
    return canScore && member
      ? <PrepareSheet ev={ev} teamId={member.team_id} onCreated={reload} />
      : <><PageHeader title="Feuille de match" back /><Empty>La feuille de match n'est pas encore ouverte.</Empty></>
  }

  const minute = currentMinute(sheet, now)
  const sc = score(actions)
  const statutTexte = sheet.status === 'avant' ? 'Avant le match' : sheet.status === 'mi_temps' ? 'Mi-temps' : sheet.status === 'termine' ? 'Terminé' : `${sheet.status === 'seconde' ? '2e' : '1re'} mi-temps · ${minute}'`
  const live = sheet.status === 'premiere' || sheet.status === 'seconde'

  async function save(a: Partial<api.NewAction>) {
    setError(null); setStep(null); setOppNum('')
    await geste({ type: 'ajout', action: { id: nouvelId(), created_at: new Date().toISOString(), event_id: id, side: 'nous', kind: 'but', minute: Math.max(1, minute),
      member_id: null, assist_member_id: null, member_out_id: null, opp_number: null, opp_name: null, ...a } as Action })
  }
  const statut = (st: Sheet['status']) => geste({ type: 'statut', status: st, at: new Date().toISOString() })

  const label = (a: Action) => {
    const who = a.side === 'nous' ? (a.member_id ? name.get(a.member_id) ?? '?' : CLUB_NAME) : `${ev.opponent ?? 'Adversaire'}${a.opp_number != null ? ' n°' + a.opp_number : ''}`
    if (a.kind === 'but') return `⚽ ${who}${a.assist_member_id ? ` (passe ${name.get(a.assist_member_id) ?? '?'})` : ''}`
    if (a.kind === 'jaune') return `🟨 ${who}`
    if (a.kind === 'rouge') return `🟥 ${who}`
    return `🔁 ${name.get(a.member_id ?? '') ?? '?'} entre, ${name.get(a.member_out_id ?? '') ?? '?'} sort`
  }

  const PlayerButtons = ({ ids, onPick }: { ids: string[]; onPick: (id: string) => void }) => (
    <div className="grid grid-cols-2 gap-2">
      {ids.map((pid) => <button key={pid} className="btn-ghost" onClick={() => onPick(pid)}>{name.get(pid) ?? '?'}</button>)}
    </div>
  )
  const fieldIds = [...field]

  return (
    <div className="space-y-4 landscape:grid landscape:grid-cols-2 landscape:items-start landscape:gap-x-6 landscape:gap-y-4 landscape:space-y-0 [&>*]:landscape:min-w-0">
      <div className="landscape:col-span-2"><PageHeader back kicker="Feuille de match" /></div>
      <Celebration actions={actions} nom={(x) => name.get(x) ?? '?'} />
      {plein && <ScoreGeant nous={sc.nous} adverse={sc.adverse} adversaire={ev.opponent ?? 'Adversaire'} statut={statutTexte} onFermer={() => setPlein(false)} />}
      {enAttente > 0 && (
        <p role="status" className="-mt-2 flex items-center gap-2 rounded-2xl bg-draw/15 px-4 py-3 text-sm text-draw ring-1 ring-inset ring-draw/30">
          <CloudOff size={17} className="shrink-0" />
          {`Hors connexion : ${enAttente} action${enAttente > 1 ? 's' : ''} en attente, envoi automatique dès que le réseau revient.`}
        </p>
      )}
      <section className="pitch relative -mt-4 rounded-[2rem] px-5 py-6 text-center ring-1 ring-inset ring-line landscape:mt-0">
        <button aria-label="Score en plein écran" onClick={() => setPlein(true)} className="absolute right-3 top-3 rounded-full p-2 text-mist hover:bg-white/10 hover:text-white"><Maximize2 size={18} /></button>
        <div className="flex items-center justify-center gap-2">
          {live && <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose" /></span>}
          <p className={`num text-lg font-bold ${live ? 'text-rose' : 'text-mist'}`}>{sheet.status === 'avant' ? 'Avant le match' : sheet.status === 'mi_temps' ? 'Mi-temps' : sheet.status === 'termine' ? 'Terminé' : `${minute}'`}</p>
        </div>
        {live && <p className="sr-only">● En direct</p>}
        <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <span className="flex flex-col items-center gap-2"><img src="/icons/icon-192.png" alt="" className="h-14 w-14 rounded-full ring-2 ring-white/15" /><span className="text-sm font-semibold">Simencourt</span></span>
          <span className="num text-6xl font-bold leading-none tracking-tight">{sc.nous} - {sc.adverse}</span>
          <span className="flex flex-col items-center gap-2"><Initials name={ev.opponent ?? 'Adversaire'} size={56} /><span className="line-clamp-2 text-sm font-semibold">{ev.opponent ?? 'Adversaire'}</span></span>
        </div>
      </section>

      {canScore && sheet.status !== 'termine' && (
        <section className="space-y-3">
          {sheet.status === 'avant' && <button className="btn-primary w-full py-4 text-lg" onClick={() => statut('premiere')}>Coup d'envoi</button>}
          {live && !step && (
            <div className="grid grid-cols-2 gap-2">
              <button className={`${btn} bg-win py-5 text-ink`} onClick={() => setStep({ t: 'but_nous' })}>⚽ But Simencourt</button>
              <button className={`${btn} bg-white/[0.08] py-5 ring-1 ring-inset ring-line`} onClick={() => setStep({ t: 'but_adv' })}>⚽ But adverse</button>
              <button className={`${btn} bg-draw py-5 text-ink`} onClick={() => setStep({ t: 'carton' })}>🟨 Carton</button>
              <button className={`${btn} bg-white/[0.08] py-5 ring-1 ring-inset ring-line`} onClick={() => setStep({ t: 'chgt_out' })}>🔁 Changement</button>
            </div>
          )}
          {step && (
            <div className="card space-y-3">
              {step.t === 'but_nous' && (<><p className="display text-xl">Qui a marqué ?</p><PlayerButtons ids={fieldIds} onPick={(b) => setStep({ t: 'passe', buteuse: b })} /></>)}
              {step.t === 'passe' && (<><p className="display text-xl">Passe décisive ?</p>
                <PlayerButtons ids={fieldIds.filter((x) => x !== step.buteuse)} onPick={(p) => save({ kind: 'but', member_id: step.buteuse, assist_member_id: p })} />
                <button className="btn-ghost w-full" onClick={() => save({ kind: 'but', member_id: step.buteuse })}>Sans passe</button></>)}
              {step.t === 'but_adv' && (<>
                <label className="label">Numéro (facultatif)<input inputMode="numeric" className="input mt-1.5" value={oppNum} onChange={(e) => setOppNum(e.target.value.replace(/\D/g, '').slice(0, 2))} /></label>
                <button className="btn-primary w-full" onClick={() => save({ side: 'adverse', kind: 'but', opp_number: oppNum ? Number(oppNum) : null })}>Valider</button></>)}
              {step.t === 'carton' && !step.kind && (<><p className="display text-xl">Quel carton ?</p><div className="grid grid-cols-2 gap-2">
                <button className={`${btn} bg-draw text-ink`} onClick={() => setStep({ t: 'carton', kind: 'jaune' })}>Jaune</button>
                <button className={`${btn} bg-red-600`} onClick={() => setStep({ t: 'carton', kind: 'rouge' })}>Rouge</button></div></>)}
              {step.t === 'carton' && step.kind && !step.side && (<><p className="display text-xl">Pour quelle équipe ?</p><div className="grid grid-cols-2 gap-2">
                <button className="btn-ghost" onClick={() => setStep({ ...step, side: 'nous' })}>Simencourt</button>
                <button className="btn-ghost" onClick={() => setStep({ ...step, side: 'adverse' })}>{ev.opponent ?? 'Adversaire'}</button></div></>)}
              {step.t === 'carton' && step.kind && step.side === 'nous' && (<><p className="display text-xl">Quelle joueuse ?</p>
                <PlayerButtons ids={fieldIds} onPick={(p) => save({ kind: step.kind, member_id: p })} /></>)}
              {step.t === 'carton' && step.kind && step.side === 'adverse' && (<>
                <label className="label">Numéro (facultatif)<input inputMode="numeric" className="input mt-1.5" value={oppNum} onChange={(e) => setOppNum(e.target.value.replace(/\D/g, '').slice(0, 2))} /></label>
                <button className="btn-primary w-full" onClick={() => save({ side: 'adverse', kind: step.kind, opp_number: oppNum ? Number(oppNum) : null })}>Valider</button></>)}
              {step.t === 'chgt_out' && (<><p className="display text-xl">Qui sort ?</p><PlayerButtons ids={fieldIds} onPick={(o) => setStep({ t: 'chgt_in', out: o })} /></>)}
              {step.t === 'chgt_in' && (<><p className="display text-xl">Qui entre ?</p>
                {bench.length === 0 ? <p className="text-sm text-mist">Aucune remplaçante disponible.</p> :
                  <PlayerButtons ids={bench.map((b) => b.member_id)} onPick={(i) => save({ kind: 'changement', member_id: i, member_out_id: step.out })} />}</>)}
              <button className="btn-ghost btn-sm w-full" onClick={() => { setStep(null); setOppNum('') }}>Annuler</button>
            </div>
          )}
          {error && <p role="alert" className="text-sm text-rose">{error}</p>}
          {actions.length > 0 && !step && (
            <button className="w-full py-2 text-sm text-mist underline-offset-4 hover:text-white hover:underline" onClick={() => geste({ type: 'suppression', id: actions[actions.length - 1].id })}>
              Annuler la dernière action
            </button>
          )}
          {sheet.status === 'premiere' && <button className="btn-ghost w-full" onClick={() => statut('mi_temps')}>Mi-temps</button>}
          {sheet.status === 'mi_temps' && <button className="btn-primary w-full" onClick={() => statut('seconde')}>Reprise (2e mi-temps)</button>}
          {sheet.status === 'seconde' && (
            <button className="btn-ghost w-full" onClick={async () => {
              if (!window.confirm('Siffler la fin du match ? Le score sera enregistré.')) return
              await geste({ type: 'terminer' })
            }}>Fin du match</button>
          )}
        </section>
      )}

      {member?.role === 'coach' && <RapportCoach eventId={id} />}
      {sheet.status === 'termine' && <AfficheResultatButton event={ev} actions={actions} names={name} />}
      {sheet.status === 'termine' && <AfficheMvpButton event={ev} actions={actions} />}
      {sheet.status === 'termine' && <RessentiPanel eventId={id} lineup={lineup.map((l) => l.member_id)} names={name} />}
      {sheet.status === 'termine' && (
        <VotePanel eventId={id} lineup={lineup.map((l) => ({ id: l.member_id, name: name.get(l.member_id) ?? '?' }))} />
      )}

      <section>
        <h3 className="display mb-3 text-xl">Déroulé</h3>
        {actions.length > 0 && <div className="mb-3"><Frise actions={actions} duree={sheet.duree} nom={(x) => name.get(x) ?? '?'} adversaire={ev.opponent ?? 'Adversaire'} /></div>}
        {actions.length === 0 ? <Empty>Aucune action pour l'instant.</Empty> : (
          <ul className="list-group text-sm">
            {[...actions].reverse().map((a) => <li key={a.id} className={`flex gap-3 px-5 py-3 ${a.side === 'adverse' ? 'text-white/70' : ''}`}><span className="num w-8 shrink-0 text-base font-bold text-rose">{a.minute}'</span><span>{label(a)}</span></li>)}
          </ul>
        )}
      </section>
    </div>
  )
}
