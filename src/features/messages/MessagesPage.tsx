import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { BellRing, ChevronRight, Megaphone, ShieldCheck, Shirt, Users } from 'lucide-react'
import { PageHeader } from '../../ui/PageHeader'
import { useSession } from '../auth/AuthProvider'
import { CHANNELS, canRead, type Channel } from './channels'
import { unreadCounts } from './api'

const ICONS = { annonces: Megaphone, equipe: Users, joueuses: Shirt, staff: ShieldCheck }

export function MessagesPage() {
  const { member } = useSession()
  const [unread, setUnread] = useState<Record<Channel, number> | null>(null)
  useEffect(() => { if (member) unreadCounts(member.team_id).then(setUnread) }, [member])
  if (!member) return null
  return (
    <section className="space-y-4">
      <PageHeader title="Messages" kicker="Discussions du groupe" />
      <ul className="list-group">
        {CHANNELS.filter((c) => canRead(member.role, c.id)).map((c) => (
          <li key={c.id}>
            <Link to={`/messages/${c.id}`} className="list-row">
              {(() => { const I = ICONS[c.id]; return <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${c.id === 'annonces' ? 'bg-rose text-white' : 'bg-white/[0.06] text-rose ring-1 ring-inset ring-line'}`}><I size={21} /></span> })()}
              <span className="min-w-0 flex-1"><span className="block font-semibold">{c.label}</span><span className="block truncate text-sm text-mist">{c.desc}</span></span>
              {unread?.[c.id] ? <span className="num min-w-6 rounded-full bg-rose px-2 text-center text-sm font-bold leading-6">{unread[c.id]}</span> : <ChevronRight size={18} className="text-mist" aria-hidden />}
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/reglages" className="block text-center text-sm text-white/60 underline">Réglages des notifications</Link>
    </section>
  )
}
