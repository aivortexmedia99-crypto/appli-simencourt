import { Link } from 'react-router'
import { useSession } from '../auth/AuthProvider'

export function PlusPage() {
  const { member } = useSession()
  if (!member) return null
  const items = [
    { to: '/stats', icon: '📊', label: 'Stats des joueuses' },
    { to: '/membres', icon: '👥', label: 'Membres' },
    { to: '/cotisations', icon: '💶', label: member.role === 'coach' ? 'Cotisations' : 'Ma cotisation' },
    { to: '/sondages', icon: '🗳️', label: 'Sondages' },
    { to: '/photos', icon: '📷', label: 'Photos' },
    { to: '/reglages', icon: '⚙️', label: 'Réglages et ma fiche' },
  ].filter((i) => !(i.to === '/cotisations' && member.role !== 'coach' && member.role !== 'joueuse'))
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">Plus</h2>
      <div className="grid grid-cols-2 gap-3">
        {items.map((i) => (
          <Link key={i.to} to={i.to} className="rounded-2xl bg-navy-light p-4 text-center">
            <span className="block text-2xl" aria-hidden>{i.icon}</span><span className="font-semibold">{i.label}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}
