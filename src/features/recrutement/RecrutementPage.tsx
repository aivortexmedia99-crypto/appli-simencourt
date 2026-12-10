import { useCallback, useEffect, useState } from 'react'
import { Mail, Phone, X } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { Empty, Initials, Loading, PageHeader } from '../../ui/PageHeader'
import { listCandidatures, marquerTraitee, supprimerCandidature, type Candidature } from './api'

const estEmail = (c: string) => c.includes('@')
const jour = (iso: string) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'short' }).format(new Date(iso))

/** Demandes « Viens essayer » reçues depuis la page supporters. */
export function RecrutementPage() {
  const { member } = useSession()
  const [list, setList] = useState<Candidature[] | null>(null)
  const isCoach = member?.role === 'coach'
  const load = useCallback(() => { if (member && isCoach) listCandidatures(member.team_id).then(setList) }, [member, isCoach])
  useEffect(load, [load])
  if (!member) return null
  if (!isCoach) return <><PageHeader title="Recrutement" back="/equipe" /><Empty>Réservé aux coachs et dirigeants.</Empty></>
  if (!list) return <Loading />
  const aTraiter = list.filter((c) => !c.traitee).length

  return (
    <section className="space-y-5">
      <PageHeader title="Recrutement" kicker={aTraiter ? `${aTraiter} à recontacter` : 'Tout est traité'} back="/equipe" />
      {list.length === 0 ? <Empty>Pas encore de demande. Le formulaire « Viens essayer » est sur la page supporters.</Empty> : (
        <ul className="space-y-3">
          {list.map((c) => (
            <li key={c.id} className={`card space-y-3 ${c.traitee ? 'opacity-60' : ''}`}>
              <div className="flex items-start gap-3">
                <Initials name={`${c.prenom} ${c.nom ?? ''}`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{[c.prenom, c.nom].filter(Boolean).join(' ')}</span>
                  <span className="block text-xs text-mist">{jour(c.created_at)}{c.poste ? ` · ${c.poste}` : ''}</span>
                  {c.marraine && <span className="block truncate text-xs font-semibold text-rose">{`🤝 Invitée par ${c.marraine}`}</span>}
                </span>
                <label className="flex shrink-0 flex-col items-center gap-1 text-[11px] text-mist">
                  <input type="checkbox" className="switch" aria-label={`Traitée — ${c.prenom}`} checked={c.traitee}
                    onChange={async (e) => { const v = e.target.checked; setList((l) => l!.map((x) => (x.id === c.id ? { ...x, traitee: v } : x))); await marquerTraitee(c.id, v).catch(load) }} />
                  Traitée
                </label>
              </div>
              {c.message && <p className="whitespace-pre-wrap break-words text-sm text-white/85">{c.message}</p>}
              <div className="flex gap-2">
                {estEmail(c.contact)
                  ? <a className="btn-primary btn-sm flex-1" href={`mailto:${c.contact}`} aria-label={`Écrire à ${c.prenom}`}><Mail size={15} />{c.contact}</a>
                  : <a className="btn-primary btn-sm flex-1" href={`tel:${c.contact.replace(/[^0-9+]/g, '')}`} aria-label={`Appeler ${c.prenom}`}><Phone size={15} />{c.contact}</a>}
                <button aria-label={`Supprimer la demande de ${c.prenom}`} className="btn-ghost btn-sm !px-3"
                  onClick={async () => { if (window.confirm('Supprimer cette demande ?')) { await supprimerCandidature(c.id); load() } }}><X size={16} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="px-1 text-xs text-mist">Les demandes sont effacées automatiquement au bout de 6 mois.</p>
    </section>
  )
}
