import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { PartyPopper, X } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { dateArrivee } from './api'
import { ETAPES_ACCUEIL, lireAccueil } from './BienvenuePage'

/** Sur l'accueil, pendant le premier mois : lien vers le guide des nouvelles. */
export function CarteBienvenue() {
  const { member } = useSession()
  const [voir, setVoir] = useState(false)
  useEffect(() => {
    if (!member || member.role === 'parent' || localStorage.getItem(`accueil-masque-${member.id}`)) return
    if (lireAccueil(member.id).length >= ETAPES_ACCUEIL.length) return
    dateArrivee(member.id).then((d) => setVoir(!!d && Date.now() - new Date(d).getTime() < 30 * 86400000)).catch(() => {})
  }, [member])
  if (!member || !voir) return null
  const faits = lireAccueil(member.id).length
  return (
    <div className="card relative flex items-center gap-4 !pr-12">
      <Link to="/bienvenue" className="flex min-w-0 flex-1 items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose/15 text-rose"><PartyPopper size={22} /></span>
        <span className="min-w-0">
          <span className="block font-semibold">Bienvenue dans l’équipe !</span>
          <span className="block text-sm text-mist">{`Ton guide de démarrage · ${faits}/${ETAPES_ACCUEIL.length}`}</span>
        </span>
      </Link>
      <button aria-label="Masquer le guide" className="absolute right-3 top-3 rounded-full p-1.5 text-mist hover:text-white" onClick={() => { localStorage.setItem(`accueil-masque-${member.id}`, '1'); setVoir(false) }}><X size={18} /></button>
    </div>
  )
}
