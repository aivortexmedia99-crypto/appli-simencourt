import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { SendHorizontal, SmilePlus } from 'lucide-react'
import { Empty, Loading, PageHeader } from '../../ui/PageHeader'
import { useSession } from '../auth/AuthProvider'
import { CHANNELS, EMOJIS, canRead, canWrite, type Channel } from './channels'
import * as api from './api'

const heure = (iso: string) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))

export function SalonPage() {
  const { channel = '' } = useParams()
  const { member } = useSession()
  const [msgs, setMsgs] = useState<api.Msg[] | null>(null)
  const [names, setNames] = useState<Map<string, string>>(new Map())
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [picker, setPicker] = useState<string | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const ch = CHANNELS.find((c) => c.id === channel)

  const reload = useCallback(() => {
    if (!member || !ch) return
    api.listMessages(member.team_id, ch.id).then((m) => { setMsgs(m); api.markRead(member.team_id, ch.id) })
  }, [member, ch])

  useEffect(() => {
    if (!member || !ch) return
    api.listNames(member.team_id).then(setNames)
    reload()
    return api.subscribeMessages(member.team_id, ch.id, reload)
  }, [member, ch, reload])
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'end' }) }, [msgs])

  if (!member) return null
  if (!ch || !canRead(member.role, ch.id as Channel)) return <Navigate to="/messages" replace />
  const isCoach = member.role === 'coach'

  return (
    <section className="flex min-h-[calc(100dvh-8.5rem)] flex-col">
      <PageHeader title={ch.label} kicker={ch.desc} back="/messages" />
      <div className="flex-1 space-y-3">
        {msgs === null ? <Loading /> : msgs.length === 0 ? <Empty>Aucun message pour l'instant.</Empty> :
          msgs.map((m) => {
            const mineMsg = m.author_member_id === member.id
            const counts = EMOJIS.map((e) => ({ e, n: m.reactions.filter((r) => r.emoji === e).length, mine: m.reactions.some((r) => r.emoji === e && r.member_id === member.id) }))
            return (
              <article key={m.id} className={`max-w-[85%] px-4 py-3 ${mineMsg ? 'ml-auto rounded-3xl rounded-br-md bg-rose/90 shadow-[0_10px_30px_-16px_var(--color-rose)]' : 'rounded-3xl rounded-bl-md bg-navy-light ring-1 ring-inset ring-line'}`}>
                <header className={`flex justify-between gap-3 text-xs ${mineMsg ? 'text-white/75' : 'text-mist'}`}>
                  <span className="font-semibold text-white">{m.author_member_id ? names.get(m.author_member_id) ?? '…' : 'Ancien membre'}</span>
                  <span>{heure(m.created_at)}</span>
                </header>
                <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{m.body}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1">
                  {counts.filter((c) => c.n > 0).map((c) => (
                    <button key={c.e} aria-label={`Réagir ${c.e} à ${m.body}`} onClick={() => api.toggleReaction(m.id, c.e, c.mine).then(reload)}
                      className={`rounded-full px-2 py-0.5 text-sm ring-1 ring-inset transition-all duration-200 active:scale-95 ${c.mine ? 'bg-ink/40 ring-white/40' : 'bg-white/10 ring-line'}`}>{c.e} {c.n}</button>
                  ))}
                  <button aria-label="Ajouter une réaction" onClick={() => setPicker(picker === m.id ? null : m.id)} className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/80 transition-all duration-200 hover:bg-white/20"><SmilePlus size={15} /></button>
                  {(mineMsg || isCoach) && (
                    <button aria-label="Retirer le message" className="ml-auto text-xs opacity-60 hover:opacity-100" onClick={async () => {
                      if (window.confirm('Retirer ce message ?')) { await api.deleteMessage(m.id); reload() }
                    }}>Retirer</button>
                  )}
                </div>
                {picker === m.id && (
                  <div className="mt-1 flex gap-1">
                    {counts.map((c) => (
                      <button key={c.e} aria-label={`Réagir ${c.e} à ${m.body}`} className="rounded-full bg-white/10 px-2 py-1 text-lg transition-all duration-200 hover:scale-110"
                        onClick={() => { setPicker(null); api.toggleReaction(m.id, c.e, c.mine).then(reload) }}>{c.e}</button>
                    ))}
                  </div>
                )}
              </article>
            )
          })}
        <div ref={end} />
      </div>
      {canWrite(member.role, ch.id) ? (
        <form className="sticky bottom-[calc(5.75rem+env(safe-area-inset-bottom))] mt-4 flex items-end gap-2 rounded-[1.75rem] bg-navy/90 p-2 ring-1 ring-inset ring-line backdrop-blur-xl" onSubmit={async (e) => {
          e.preventDefault()
          const body = text.trim()
          if (!body) return
          setError(null)
          try { await api.sendMessage(member.team_id, ch.id, body); setText(''); reload() } catch { setError("Le message n'est pas parti, réessaie.") }
        }}>
          <label className="sr-only" htmlFor="msg">Ton message</label>
          <textarea id="msg" rows={1} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)}
            className="flex-1 resize-none rounded-[1.4rem] bg-transparent px-3 py-2.5 text-white outline-none placeholder:text-mist/70" placeholder="Écris un message…" />
          <button aria-label="Envoyer" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose transition-all duration-200 hover:bg-rose-strong active:scale-95"><SendHorizontal size={19} /></button>
        </form>
      ) : <p className="mt-6 text-center text-sm text-mist">Seuls les coachs et dirigeants publient ici.</p>}
      {error && <p role="alert" className="text-sm text-rose">{error}</p>}
    </section>
  )
}
