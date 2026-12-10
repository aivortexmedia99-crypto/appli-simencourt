import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../auth/AuthProvider'
import { formatKickoff } from '../../lib/dates'
import { STATUS_LABELS } from '../convocations/format'
import { Initials } from '../../ui/PageHeader'
import { mesEnfants, type Enfant } from './api'

const COULEUR = { presente: 'text-win', absente: 'text-loss', incertaine: 'text-draw', en_attente: 'text-mist' } as const

/** Accueil d'un parent : la prochaine convocation de chaque fille rattachée par le coach. */
export function EnfantsCard() {
  const { member } = useSession()
  const [list, setList] = useState<Enfant[]>([])
  const parent = member?.role === 'parent'
  useEffect(() => { if (parent) mesEnfants(member!.id).then(setList).catch(() => {}) }, [parent, member])
  if (!parent || list.length === 0) return null
  return (
    <section>
      <h3 className="eyebrow mb-2 px-1">{list.length > 1 ? 'Mes filles' : 'Ma fille'}</h3>
      <ul className="list-group">
        {list.map((e) => (
          <li key={e.joueuse_id}>
            <Link to={e.prochain ? `/evenement/${e.prochain.event_id}` : '/calendrier'} className="flex items-center gap-3 px-4 py-3">
              <Initials name={e.nom} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{e.nom}</span>
                {e.prochain ? <>
                  <span className="block truncate text-sm">{e.prochain.titre}</span>
                  <span className="block text-xs text-mist">{formatKickoff(e.prochain.starts_at)}</span>
                </> : <span className="block text-sm text-mist">Pas de convocation à venir</span>}
              </span>
              {e.prochain && <span className={`shrink-0 text-sm font-semibold ${COULEUR[e.prochain.status]}`}>{e.prochain.status === 'en_attente' ? 'Sans réponse' : STATUS_LABELS[e.prochain.status]}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
