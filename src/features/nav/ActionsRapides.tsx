import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { BarChart3, CalendarPlus, CalendarClock, Megaphone, Plus, X } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'

const ACTIONS = [
  { to: '/calendrier?nouveau=1', label: 'Événement', desc: 'Match, entraînement, amical', Icon: CalendarPlus },
  { to: '/messages/annonces', label: 'Annonce', desc: 'Message à toute l’équipe', Icon: Megaphone },
  { to: '/sondages?nouveau=1', label: 'Sondage', desc: 'Une question, des choix', Icon: BarChart3 },
  { to: '/sondages?match=1', label: 'Match à fixer', desc: 'Proposer des dates', Icon: CalendarClock },
]

/** Bouton + central (coach) : créer en deux gestes depuis n'importe quel écran. */
export function ActionsRapides() {
  const { member } = useSession()
  const [ouvert, setOuvert] = useState(false)
  useEffect(() => {
    if (!ouvert) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOuvert(false) }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [ouvert])
  if (member?.role !== 'coach') return null
  return <>
    <button aria-label="Créer" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)}
      className={`flex h-12 w-12 shrink-0 min-[380px]:h-14 min-[380px]:w-14 items-center justify-center rounded-full bg-rose text-white shadow-[0_10px_30px_-8px_var(--color-rose)] transition-all duration-200 active:scale-95 ${ouvert ? 'rotate-45' : ''}`}>
      <Plus size={28} strokeWidth={2.5} />
    </button>
    {ouvert && (
      <div className="fixed inset-0 z-30" onClick={() => setOuvert(false)}>
        <div className="absolute inset-0 bg-ink/70 backdrop-blur-sm" />
        <div role="dialog" aria-label="Créer" className="absolute inset-x-3 bottom-[calc(6rem+env(safe-area-inset-bottom))] mx-auto max-w-md rounded-[1.75rem] bg-navy p-2 shadow-2xl ring-1 ring-inset ring-line" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between px-3 py-2">
            <p className="display text-xl">Créer</p>
            <button aria-label="Fermer" className="rounded-full p-1.5 text-mist hover:text-white" onClick={() => setOuvert(false)}><X size={18} /></button>
          </div>
          <ul className="grid grid-cols-2 gap-2">
            {ACTIONS.map(({ to, label, desc, Icon }) => (
              <li key={to}>
                <Link to={to} onClick={() => setOuvert(false)} className="flex h-full flex-col gap-2 rounded-2xl bg-white/[0.05] p-4 ring-1 ring-inset ring-line transition-all duration-200 hover:bg-white/[0.1]">
                  <Icon size={22} className="text-rose" />
                  <span className="font-semibold">{label}</span>
                  <span className="text-xs text-mist">{desc}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    )}
  </>
}
