import { Fragment, useEffect, useState } from 'react'
import { NavLink } from 'react-router'
import { CalendarDays, House, MessageCircle, Trophy, Users } from 'lucide-react'
import { useSession } from './features/auth/AuthProvider'
import { unreadCounts } from './features/messages/api'
import { canRead, CHANNELS } from './features/messages/channels'
import { ActionsRapides } from './features/nav/ActionsRapides'

const items = [
  { to: '/', label: 'Accueil', Icon: House },
  { to: '/calendrier', label: 'Agenda', Icon: CalendarDays },
  { to: '/messages', label: 'Messages', Icon: MessageCircle },
  { to: '/classement', label: 'Classement', Icon: Trophy },
  { to: '/equipe', label: 'Équipe', Icon: Users },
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
    <nav className="fixed inset-x-0 bottom-0 z-20 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <ul className="mx-auto flex max-w-md items-stretch justify-between rounded-[1.75rem] bg-navy/85 p-1.5 shadow-[0_20px_50px_-10px_rgb(0_0_0/0.7)] ring-1 ring-inset ring-line backdrop-blur-xl">
        {items.map(({ to, label, Icon }, i) => (<Fragment key={to}>
          {i === 2 && member.role === 'coach' && <li className="flex items-center px-0.5"><ActionsRapides /></li>}
          <li key={to} className="flex-1">
            <NavLink to={to} end={to === '/'} className={({ isActive }) =>
              `relative flex flex-col items-center gap-1 rounded-[1.35rem] py-2 text-[10px] font-semibold tracking-tight transition-all duration-200 min-[380px]:text-[11px] min-[380px]:tracking-normal ${isActive ? 'bg-rose/15 text-rose' : 'text-mist hover:text-white'}`}>
              <Icon size={22} strokeWidth={2} aria-hidden />{label}
              {to === '/messages' && unread > 0 && (
                <span aria-label={`${unread} non lus`} className="num absolute right-[22%] top-1 min-w-5 rounded-full bg-rose px-1.5 text-center text-[11px] font-bold leading-5 text-white ring-2 ring-navy">{unread}</span>
              )}
            </NavLink>
          </li>
        </Fragment>))}
      </ul>
    </nav>
  )
}
