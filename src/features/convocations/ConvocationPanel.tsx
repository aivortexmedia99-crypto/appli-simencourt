import { useCallback, useEffect, useMemo, useState } from 'react'
import { BellRing } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { can } from '../../lib/roles'
import type { Event } from '../calendar/api'
import { listTeamMembers, listConvocations, convoquer, subscribeConvocations, respondMine, relancerNonReponses, type TeamMember, type Convocation } from './api'
import { buildWhatsappConvocation, countLabel, countStatuses, STATUS_LABELS, type Status } from './format'
import { RepondreButtons } from './RepondreButtons'
import { blesseesActives } from '../sante/api'

const ORDER: Status[] = ['presente', 'incertaine', 'en_attente', 'absente']
const DOT: Record<Status, string> = { presente: 'bg-win', incertaine: 'bg-draw', absente: 'bg-loss', en_attente: 'bg-white/25' }

/** Compteur visuel des réponses (le texte complet reste lu par les lecteurs d'écran). */
export function Tally({ counts }: { counts: Record<Status, number> }) {
  const total = Math.max(1, ORDER.reduce((n, s) => n + counts[s], 0))
  const items: [Status, string][] = [['presente', 'Présentes'], ['incertaine', 'Incertaines'], ['absente', 'Absentes'], ['en_attente', 'Sans rép.']]
  return (
    <div className="space-y-3">
      <p className="sr-only">{countLabel(counts)}</p>
      <div className="flex h-2 overflow-hidden rounded-full bg-white/[0.06]" aria-hidden>
        {ORDER.map((s) => <span key={s} className={DOT[s]} style={{ width: `${(counts[s] / total) * 100}%` }} />)}
      </div>
      <div className="grid grid-cols-4 gap-2" aria-hidden>
        {items.map(([s, l]) => (
          <div key={s}>
            <p className="num text-2xl font-bold leading-none">{counts[s]}</p>
            <p className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-mist"><span className={`h-1.5 w-1.5 rounded-full ${DOT[s]}`} />{l}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

const MESSAGES: Record<string, string> = { match_commence: 'Le match a commencé, préviens le coach.' }

/** `compact` : seulement le compteur et la réponse de l'utilisatrice (pour l'accueil). */
export function ConvocationPanel({ event, compact = false }: { event: Event; compact?: boolean }) {
  const { member } = useSession()
  const [members, setMembers] = useState<TeamMember[]>([])
  const [convs, setConvs] = useState<Convocation[] | null>(null)
  const [picked, setPicked] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [relance, setRelance] = useState<string | null>(null)
  const [blessees, setBlessees] = useState<Map<string, string>>(new Map())
  const isCoach = !!member && can(member.role, 'convoquer')

  const reload = useCallback(() => { listConvocations(event.id).then(setConvs) }, [event.id])
  useEffect(() => {
    if (member) listTeamMembers(member.team_id).then(setMembers)
    if (member && can(member.role, 'convoquer')) blesseesActives(member.team_id).then(setBlessees).catch(() => {})
    reload()
    return subscribeConvocations(event.id, reload)
  }, [event.id, member, reload])

  const byId = useMemo(() => new Map(members.map((m) => [m.id, m])), [members])
  const convoquables = members.filter((m) => (m.role === 'joueuse' || m.role === 'arbitre') && !convs?.some((c) => c.member_id === m.id))
  const mine = convs?.find((c) => c.member_id === member?.id)

  if (!member) return null
  return (
    <section className="space-y-4">
      {convs && <Tally counts={countStatuses(convs)} />}

      {!compact && isCoach && convs && (() => {
        const n = convs.filter((c) => c.status === 'en_attente').length
        if (relance) return <p role="status" className="rounded-2xl bg-win/15 p-3 text-sm text-win ring-1 ring-inset ring-win/30">{relance}</p>
        return n > 0 && (
          <button type="button" className="btn-ghost w-full" onClick={async () => {
            try { const k = await relancerNonReponses(event.id); setRelance(`Relance envoyée à ${k} personne${k > 1 ? 's' : ''}`) }
            catch { setRelance(null); setError("La relance n'est pas partie, réessaie.") }
          }}><BellRing size={17} />Relancer les {n} sans réponse</button>
        )
      })()}

      {mine && can(member.role, 'repondre_convocation') && (
        <div className="space-y-2">
          <p className="label">Ta réponse</p>
          <RepondreButtons status={mine.status} onChoose={async (s: Status) => {
            setError(null)
            const prev = mine.status
            setConvs((cs) => cs!.map((c) => (c.id === mine.id ? { ...c, status: s } : c)))
            try { await respondMine(mine.id, s) } catch (e) {
              setConvs((cs) => cs!.map((c) => (c.id === mine.id ? { ...c, status: prev } : c)))
              setError(MESSAGES[(e as Error).message] ?? "La réponse n'est pas passée, réessaie.")
            }
          }} />
          {error && <p role="alert" className="text-sm text-rose">{error}</p>}
        </div>
      )}

      {!compact && convs && convs.length > 0 && (
        <ul className="list-group">
          {[...convs].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status)).map((c) => (
            <li key={c.id} className="flex items-center gap-3 px-5 py-3 text-sm">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT[c.status]}`} aria-hidden />
              <span className="flex-1 font-medium">{byId.get(c.member_id)?.display_name ?? '…'}</span>
              <span className="text-mist">{c.status === 'en_attente' ? 'Sans réponse' : STATUS_LABELS[c.status]}</span>
            </li>
          ))}
        </ul>
      )}

      {!compact && isCoach && (
        <div className="card space-y-3">
          <p className="display text-xl">Convoquer</p>
          {convoquables.length === 0 ? <p className="text-sm text-mist">Tout le monde est déjà convoqué.</p> : (
            <>
              <button type="button" className="text-sm font-semibold text-rose hover:underline" onClick={() => setPicked(convoquables.filter((m) => m.role === 'joueuse' && !blessees.has(m.id)).map((m) => m.id))}>
                Toutes les joueuses
              </button>
              {convoquables.map((m) => (
                <label key={m.id} className="flex cursor-pointer items-center gap-3 rounded-xl px-1 py-1.5 hover:bg-white/[0.04]">
                  <input type="checkbox" aria-label={m.display_name} checked={picked.includes(m.id)} className="h-5 w-5 accent-rose"
                    onChange={(e) => setPicked((p) => (e.target.checked ? [...p, m.id] : p.filter((x) => x !== m.id)))} />
                  <span>{m.display_name}</span>{m.role === 'arbitre' && <span className="chip">arbitre</span>}
                  {blessees.has(m.id) && <span className="chip text-rose">🩹 {blessees.get(m.id)!.toLowerCase()}</span>}
                </label>
              ))}
              <button type="button" disabled={picked.length === 0} className="btn-primary w-full"
                onClick={async () => { await convoquer(event.id, picked); setPicked([]); reload() }}>Convoquer</button>
            </>
          )}
          <a className="btn w-full bg-[#25D366] text-ink hover:brightness-110" target="_blank" rel="noreferrer"
            href={'https://wa.me/?text=' + encodeURIComponent(buildWhatsappConvocation(event, window.location.origin))}>
            Envoyer sur le groupe WhatsApp
          </a>
        </div>
      )}
    </section>
  )
}
