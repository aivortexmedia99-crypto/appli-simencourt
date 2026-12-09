import { useEffect, useState } from 'react'
import { NavLink } from 'react-router'
import { useSession } from './features/auth/AuthProvider'
import { unreadCounts } from './features/messages/api'
import { canRead, CHANNELS } from './features/messages/channels'

const items = [
  { to: '/', label: 'Accueil', icon: '🏠' },
  { to: '/calendrier', label: 'Calendrier', icon: '📅' },
  { to: '/messages', label: 'Messages', icon: '💬' },
  { to: '/classement', label: 'Classement', icon: '🏆' },
  { to: '/reglages', label: 'Réglages', icon: '⚙️' },
]

/** Barre de navigation du bas, avec le nombre de messages non lus. */
export function BottomNav() {
  const { member } = useSession()
  const [unread, setUnread] = useState(0)
  useEffect(() => {
    if (!member) return
    const load = () => unreadCounts(member.team_id)
      .then((r) => setUnread(CHANNELS.filter((c) => canRead(member.role, c.id)).reduce((n, c) => n + r[c.id], 0))).catch(() => {})
    load()
    const t = setInterval(load, 60000)
    return () => clearInterval(t)
  }, [member])
  if (!member) return null
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-white/10 bg-navy/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="mx-auto flex max-w-md justify-around">
        {items.map((i) => (
          <li key={i.to}>
            <NavLink to={i.to} end={i.to === '/'} className={({ isActive }) => `relative flex flex-col items-center px-2 py-2 text-xs ${isActive ? 'text-rose' : 'text-white/70'}`}>
              <span className="text-lg" aria-hidden>{i.icon}</span>{i.label}
              {i.to === '/messages' && unread > 0 && (
                <span aria-label={`${unread} non lus`} className="absolute right-0 top-1 rounded-full bg-rose px-1.5 text-[10px] font-bold text-white">{unread}</span>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
