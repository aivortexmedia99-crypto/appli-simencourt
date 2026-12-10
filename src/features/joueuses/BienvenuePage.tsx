import { useState } from 'react'
import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { PageHeader } from '../../ui/PageHeader'

export const ETAPES_ACCUEIL = [
  { id: 'installer', label: 'Installer l’appli sur mon téléphone', to: '/installer' },
  { id: 'notifs', label: 'Activer les notifications', to: '/reglages' },
  { id: 'photo', label: 'Ajouter ma photo et remplir ma fiche', to: '/reglages' },
  { id: 'urgence', label: 'Indiquer un contact d’urgence', to: '/reglages' },
  { id: 'licence', label: 'Donner mon numéro de licence et mon certificat', to: '/reglages' },
  { id: 'convoc', label: 'Répondre à ma prochaine convocation', to: '/calendrier' },
  { id: 'salon', label: 'Dire bonjour à l’équipe', to: '/messages/equipe' },
] as const

export const lireAccueil = (memberId: string): string[] => { try { return JSON.parse(localStorage.getItem(`accueil-${memberId}`) ?? '[]') } catch { return [] } }

/** Guide des nouvelles : les premiers pas dans l'appli et au club. */
export function BienvenuePage() {
  const { member } = useSession()
  const [faits, setFaits] = useState<string[]>(() => (member ? lireAccueil(member.id) : []))
  if (!member) return null
  const basculer = (id: string) => {
    const n = faits.includes(id) ? faits.filter((x) => x !== id) : [...faits, id]
    setFaits(n); localStorage.setItem(`accueil-${member.id}`, JSON.stringify(n))
  }
  return (
    <section className="space-y-5">
      <PageHeader title="Bienvenue !" kicker="Guide des nouvelles" back />
      <div className="card space-y-2 text-sm text-white/85">
        <p className="text-base font-semibold text-white">{`Contente de t’avoir avec nous, ${member.display_name.split(' ')[0]} 💜`}</p>
        <p>Au Simencourt Féminin FC, débutantes et confirmées jouent ensemble. Le plus important : venir, prévenir quand tu ne peux pas, et passer un bon moment.</p>
        <p>Les entraînements ont lieu en semaine le soir, les matchs le week-end. Tout est dans l’Agenda, et tu réponds aux convocations en un clic.</p>
        <p>Une question ? Écris dans le salon de l’équipe ou directement au coach.</p>
      </div>
      <div>
        <div className="mb-2 flex items-baseline justify-between px-1">
          <h3 className="eyebrow">Tes premiers pas</h3><span className="num text-sm font-bold text-rose">{`${faits.length}/${ETAPES_ACCUEIL.length}`}</span>
        </div>
        <ul className="list-group">
          {ETAPES_ACCUEIL.map((e) => (
            <li key={e.id} className="flex items-center gap-3 px-4 py-2.5">
              <input type="checkbox" aria-label={`Fait : ${e.label}`} className="h-5 w-5 shrink-0 accent-rose" checked={faits.includes(e.id)} onChange={() => basculer(e.id)} />
              <Link to={e.to} className={`flex min-w-0 flex-1 items-center gap-2 py-1 ${faits.includes(e.id) ? 'text-mist line-through' : ''}`}>
                <span className="min-w-0 flex-1">{e.label}</span><ChevronRight size={16} className="shrink-0 text-mist" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="grid gap-2">
        <Link to="/echauffement" className="btn-ghost">Découvrir l’échauffement anti-blessures</Link>
        <Link to="/parrainage" className="btn-ghost">Inviter une copine</Link>
      </div>
    </section>
  )
}
