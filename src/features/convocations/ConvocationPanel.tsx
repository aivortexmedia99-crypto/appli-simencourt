import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSession } from '../auth/AuthProvider'
import { can } from '../../lib/roles'
import type { Event } from '../calendar/api'
import { listTeamMembers, listConvocations, convoquer, subscribeConvocations, respondMine, type TeamMember, type Convocation } from './api'
import { buildWhatsappConvocation, countLabel, countStatuses, STATUS_LABELS, type Status } from './format'
import { RepondreButtons } from './RepondreButtons'

const MESSAGES: Record<string, string> = { match_commence: 'Le match a commencé, préviens le coach.' }

/** `compact` : seulement le compteur et la réponse de l'utilisatrice (pour l'accueil). */
export function ConvocationPanel({ event, compact = false }: { event: Event; compact?: boolean }) {
  const { member } = useSession()
  const [members, setMembers] = useState<TeamMember[]>([])
  const [convs, setConvs] = useState<Convocation[] | null>(null)
  const [picked, setPicked] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const isCoach = !!member && can(member.role, 'convoquer')

  const reload = useCallback(() => { listConvocations(event.id).then(setConvs) }, [event.id])
  useEffect(() => {
    if (member) listTeamMembers(member.team_id).then(setMembers)
    reload()
    return subscribeConvocations(event.id, reload)
  }, [event.id, member, reload])

  const byId = useMemo(() => new Map(members.map((m) => [m.id, m])), [members])
  const convoquables = members.filter((m) => (m.role === 'joueuse' || m.role === 'arbitre') && !convs?.some((c) => c.member_id === m.id))
  const mine = convs?.find((c) => c.member_id === member?.id)

  if (!member) return null
  return (
    <section className="space-y-4">
      {convs && <p className="font-semibold">{countLabel(countStatuses(convs))}</p>}

      {mine && can(member.role, 'repondre_convocation') && (
        <div className="space-y-2">
          <p className="text-sm text-white/70">Ta réponse</p>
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
        <ul className="divide-y divide-white/10 rounded-xl bg-navy-light">
          {convs.map((c) => (
            <li key={c.id} className="flex justify-between px-4 py-2 text-sm">
              <span>{byId.get(c.member_id)?.display_name ?? '…'}</span>
              <span className="text-white/70">{c.status === 'en_attente' ? 'Sans réponse' : STATUS_LABELS[c.status]}</span>
            </li>
          ))}
        </ul>
      )}

      {!compact && isCoach && (
        <div className="space-y-2 rounded-xl bg-navy-light p-4">
          <p className="font-semibold">Convoquer</p>
          {convoquables.length === 0 ? <p className="text-sm text-white/60">Tout le monde est déjà convoqué.</p> : (
            <>
              <button type="button" className="text-sm text-rose" onClick={() => setPicked(convoquables.filter((m) => m.role === 'joueuse').map((m) => m.id))}>
                Toutes les joueuses
              </button>
              {convoquables.map((m) => (
                <label key={m.id} className="flex items-center gap-3 py-1">
                  <input type="checkbox" aria-label={m.display_name} checked={picked.includes(m.id)} className="h-5 w-5 accent-rose"
                    onChange={(e) => setPicked((p) => (e.target.checked ? [...p, m.id] : p.filter((x) => x !== m.id)))} />
                  <span>{m.display_name}</span>{m.role === 'arbitre' && <span className="text-xs text-white/50">arbitre</span>}
                </label>
              ))}
              <button type="button" disabled={picked.length === 0} className="w-full rounded-xl bg-rose py-3 font-semibold disabled:opacity-50"
                onClick={async () => { await convoquer(event.id, picked); setPicked([]); reload() }}>Convoquer</button>
            </>
          )}
          <a className="block rounded-xl bg-[#25D366] py-3 text-center font-semibold text-navy" target="_blank" rel="noreferrer"
            href={'https://wa.me/?text=' + encodeURIComponent(buildWhatsappConvocation(event, window.location.origin))}>
            Envoyer sur le groupe WhatsApp
          </a>
        </div>
      )}
    </section>
  )
}
