import { useCallback, useEffect, useState } from 'react'
import { useSession } from '../auth/AuthProvider'
import { Empty, Loading, PageHeader } from '../../ui/PageHeader'
import { listLivreOr, supprimerMessage, validerMessage, type MessageOr } from './api'

/** Modération du livre d'or de la page supporters. */
export function LivreOrPage() {
  const { member } = useSession()
  const [list, setList] = useState<MessageOr[] | null>(null)
  const coach = member?.role === 'coach'
  const load = useCallback(() => { if (member && coach) listLivreOr(member.team_id).then(setList) }, [member, coach])
  useEffect(load, [load])
  if (!member) return null
  if (!coach) return <><PageHeader title="Livre d'or" back="/equipe" /><Empty>Réservé aux coachs et dirigeants.</Empty></>
  if (!list) return <Loading />
  const attente = list.filter((m) => !m.valide).length
  return (
    <section className="space-y-5">
      <PageHeader title="Livre d'or" kicker={attente ? `${attente} à valider` : 'Tout est à jour'} back="/equipe" />
      {list.length === 0 ? <Empty>Pas encore de message. Les supporters peuvent en laisser sur la page supporters.</Empty> : (
        <ul className="space-y-3">
          {list.map((m) => (
            <li key={m.id} className={`card space-y-2 ${m.valide ? '' : 'ring-draw/40'}`}>
              <p className="flex justify-between gap-2 text-sm"><b>{m.pseudo}</b><span className="text-xs text-mist">{m.valide ? 'Publié' : 'En attente'}</span></p>
              <p className="whitespace-pre-wrap break-words text-white/90">{m.message}</p>
              <div className="flex gap-2">
                {m.valide
                  ? <button className="btn-ghost btn-sm flex-1" onClick={async () => { await validerMessage(m.id, false); load() }}>Masquer</button>
                  : <button className="btn-primary btn-sm flex-1" aria-label={`Publier le message de ${m.pseudo}`} onClick={async () => { await validerMessage(m.id, true); load() }}>Publier</button>}
                <button className="btn-ghost btn-sm" onClick={async () => { if (window.confirm('Supprimer ce message ?')) { await supprimerMessage(m.id); load() } }}>Supprimer</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
