import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../auth/AuthProvider'
import { CHANNELS, canRead, type Channel } from './channels'
import { unreadCounts } from './api'

export function MessagesPage() {
  const { member } = useSession()
  const [unread, setUnread] = useState<Record<Channel, number> | null>(null)
  useEffect(() => { if (member) unreadCounts(member.team_id).then(setUnread) }, [member])
  if (!member) return null
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">Messagerie</h2>
      <ul className="space-y-2">
        {CHANNELS.filter((c) => canRead(member.role, c.id)).map((c) => (
          <li key={c.id}>
            <Link to={`/messages/${c.id}`} className="flex items-center justify-between rounded-xl bg-navy-light p-4">
              <span><span className="block font-semibold">{c.label}</span><span className="text-sm text-white/60">{c.desc}</span></span>
              {!!unread?.[c.id] && <span className="rounded-full bg-rose px-2.5 py-0.5 text-sm font-bold">{unread[c.id]}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/reglages" className="block text-center text-sm text-white/60 underline">Réglages des notifications</Link>
    </section>
  )
}
