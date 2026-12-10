import { useCallback, useEffect, useState } from 'react'
import { Lock, ShieldCheck } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { Empty, Loading, PageHeader } from '../../ui/PageHeader'
import { CATEGORIES, getReferente, marquerSignalement, signalementsRecus, signaler, type Signalement } from './api'

const RECOURS = [
  { titre: 'Urgence, danger immédiat', detail: 'Appelle le 17 (police) ou envoie un SMS au 114.', lien: 'tel:17', libelle: 'Appeler le 17' },
  { titre: 'Signal-Sports (ministère des Sports)', detail: 'Cellule nationale qui traite les violences dans le sport.', lien: 'mailto:signal-sports@sports.gouv.fr', libelle: 'signal-sports@sports.gouv.fr' },
  { titre: 'J’alerte (FFF)', detail: 'Plateforme de signalement du football.', lien: 'https://jalerte.fff.fr', libelle: 'jalerte.fff.fr' },
  { titre: 'Violences Femmes Info', detail: 'Écoute anonyme et gratuite, 24 h/24.', lien: 'tel:3919', libelle: 'Appeler le 3919' },
]

/** Signalement confidentiel à la référente du club, avec les recours officiels. */
export function SignalerPage() {
  const { member } = useSession()
  const [ref, setRef] = useState<string | null | undefined>(undefined)
  const [cat, setCat] = useState('propos')
  const [msg, setMsg] = useState('')
  const [anonyme, setAnonyme] = useState(false)
  const [etat, setEtat] = useState<'saisie' | 'envoye' | string>('saisie')
  useEffect(() => { if (member) getReferente(member.team_id).then(setRef).catch(() => setRef(null)) }, [member])
  if (!member) return null
  return (
    <section className="space-y-5">
      <PageHeader title="Signaler" kicker="Confidentiel" back="/equipe" />
      <div className="card space-y-2 text-sm text-white/85">
        <p className="flex items-center gap-2 font-semibold text-white"><Lock size={16} className="text-rose" />Personne d’autre ne lit ton message</p>
        {ref === undefined ? <p>…</p> : ref
          ? <p>{`Il arrive uniquement à ${ref}, la référente choisie par le club. Même le coach ne le voit pas.`}</p>
          : <p>Le club n’a pas encore désigné de référente. Utilise les contacts ci-dessous.</p>}
      </div>
      {ref && (etat === 'envoye' ? (
        <div className="card text-center"><p className="display text-2xl">Merci 💜</p><p className="mt-1 text-sm text-white/85">Ton message a bien été transmis. Tu as bien fait d’en parler.</p></div>
      ) : (
        <div className="card space-y-3">
          <label className="label">De quoi s’agit-il ?<select className="input mt-1.5" value={cat} onChange={(e) => setCat(e.target.value)}>{CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label className="label">Ton message<textarea className="input mt-1.5 resize-y" rows={5} maxLength={3000} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Ce qui s’est passé, quand, qui… Dis ce que tu veux." /></label>
          <label className="flex items-start gap-3 text-sm"><input type="checkbox" aria-label="Rester anonyme" className="mt-1 h-4 w-4 accent-rose" checked={anonyme} onChange={(e) => setAnonyme(e.target.checked)} />
            <span><b>Rester anonyme</b> <span className="text-mist">(ton nom n’est pas enregistré, mais la référente ne pourra pas te répondre)</span></span></label>
          {etat !== 'saisie' && <p role="alert" className="text-sm text-rose">{etat}</p>}
          <button className="btn-primary w-full" onClick={async () => {
            if (msg.trim().length < 3) { setEtat('Écris quelques mots.'); return }
            try { await signaler(member.team_id, cat, msg.trim(), anonyme); setEtat('envoye') } catch { setEtat("L'envoi a échoué, réessaie.") }
          }}>Envoyer à la référente</button>
        </div>
      ))}
      <div>
        <h3 className="eyebrow mb-2 px-1">Ailleurs qu’au club</h3>
        <ul className="list-group">
          {RECOURS.map((r) => (
            <li key={r.titre} className="space-y-1 px-5 py-3.5">
              <p className="font-semibold">{r.titre}</p>
              <p className="text-sm text-mist">{r.detail}</p>
              <a href={r.lien} target={r.lien.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="text-sm font-semibold text-rose underline underline-offset-4">{r.libelle}</a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** Boîte de la référente : les signalements reçus. */
export function SignalementsPage() {
  const { member } = useSession()
  const [list, setList] = useState<Signalement[] | null>(null)
  const [refus, setRefus] = useState(false)
  const load = useCallback(() => { if (member) signalementsRecus(member.team_id).then(setList).catch(() => setRefus(true)) }, [member])
  useEffect(load, [load])
  if (!member) return null
  if (refus) return <><PageHeader title="Signalements" back="/equipe" /><Empty>Réservé à la référente du club.</Empty></>
  if (!list) return <Loading />
  return (
    <section className="space-y-5">
      <PageHeader title="Signalements" kicker="Tu es la référente" back="/equipe" />
      {list.length === 0 ? <Empty icon={<ShieldCheck size={36} className="text-win" />}>Aucun signalement.</Empty> : (
        <ul className="space-y-3">
          {list.map((s) => (
            <li key={s.id} className={`card space-y-2 ${s.traite ? 'opacity-60' : ''}`}>
              <p className="flex justify-between gap-2 text-xs text-mist">
                <span>{CATEGORIES.find((c) => c[0] === s.categorie)?.[1]} · {new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'short' }).format(new Date(s.created_at))}</span>
                <span>{s.auteur ?? 'Anonyme'}</span>
              </p>
              <p className="whitespace-pre-wrap break-words">{s.message}</p>
              <label className="flex items-center justify-between pt-1 text-sm"><span>Traité</span>
                <input type="checkbox" className="switch" checked={s.traite} onChange={async (e) => { await marquerSignalement(s.id, e.target.checked); load() }} /></label>
            </li>
          ))}
        </ul>
      )}
      <p className="px-1 text-xs text-mist">Si c’est grave, transmets à Signal-Sports (signal-sports@sports.gouv.fr) ou à J’alerte de la FFF.</p>
    </section>
  )
}
