import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useParams } from 'react-router'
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
    <section className="flex min-h-[70dvh] flex-col">
      <h2 className="mb-3 text-xl font-bold">{ch.label}</h2>
      <div className="flex-1 space-y-3">
        {msgs === null ? <p className="text-white/60">Chargement…</p> : msgs.length === 0 ? <p className="text-white/60">Aucun message pour l'instant.</p> :
          msgs.map((m) => {
            const mineMsg = m.author_member_id === member.id
            const counts = EMOJIS.map((e) => ({ e, n: m.reactions.filter((r) => r.emoji === e).length, mine: m.reactions.some((r) => r.emoji === e && r.member_id === member.id) }))
            return (
              <article key={m.id} className={`max-w-[85%] rounded-2xl p-3 ${mineMsg ? 'ml-auto bg-rose/30' : 'bg-navy-light'}`}>
                <header className="flex justify-between gap-3 text-xs text-white/60">
                  <span className="font-semibold text-white">{m.author_member_id ? names.get(m.author_member_id) ?? '…' : 'Ancien membre'}</span>
                  <span>{heure(m.created_at)}</span>
                </header>
                <p className="mt-1 whitespace-pre-wrap break-words">{m.body}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1">
                  {counts.filter((c) => c.n > 0).map((c) => (
                    <button key={c.e} aria-label={`Réagir ${c.e} à ${m.body}`} onClick={() => api.toggleReaction(m.id, c.e, c.mine).then(reload)}
                      className={`rounded-full px-2 py-0.5 text-sm ${c.mine ? 'bg-rose/50' : 'bg-white/10'}`}>{c.e} {c.n}</button>
                  ))}
                  <button aria-label="Ajouter une réaction" onClick={() => setPicker(picker === m.id ? null : m.id)} className="rounded-full bg-white/10 px-2 py-0.5 text-sm">＋</button>
                  {(mineMsg || isCoach) && (
                    <button aria-label="Retirer le message" className="ml-auto text-xs text-white/50" onClick={async () => {
                      if (window.confirm('Retirer ce message ?')) { await api.deleteMessage(m.id); reload() }
                    }}>Retirer</button>
                  )}
                </div>
                {picker === m.id && (
                  <div className="mt-1 flex gap-1">
                    {counts.map((c) => (
                      <button key={c.e} aria-label={`Réagir ${c.e} à ${m.body}`} className="rounded-full bg-white/10 px-2 py-1"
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
        <form className="sticky bottom-0 mt-4 flex gap-2 bg-navy py-3" onSubmit={async (e) => {
          e.preventDefault()
          const body = text.trim()
          if (!body) return
          setError(null)
          try { await api.sendMessage(member.team_id, ch.id, body); setText(''); reload() } catch { setError("Le message n'est pas parti, réessaie.") }
        }}>
          <label className="sr-only" htmlFor="msg">Ton message</label>
          <textarea id="msg" rows={1} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)}
            className="flex-1 resize-none rounded-xl bg-white px-3 py-3 text-navy" placeholder="Écris un message…" />
          <button className="rounded-xl bg-rose px-4 font-semibold">Envoyer</button>
        </form>
      ) : <p className="mt-4 text-center text-sm text-white/60">Seuls les coachs et dirigeants publient ici.</p>}
      {error && <p role="alert" className="text-sm text-rose">{error}</p>}
    </section>
  )
}
