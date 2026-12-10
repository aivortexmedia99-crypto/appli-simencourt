import { useEffect, useState } from 'react'
import { Mail } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { Empty, PageHeader } from '../../ui/PageHeader'
import { creerLettre, envoyerLettre, listLettres, nbAbonnes, type LettreEnvoyee } from './api'

const ERREURS: Record<string, string> = {
  email_manquant: 'Le service d’envoi d’e-mails n’est pas encore branché : il manque la clé Brevo.',
  aucun_abonne: 'Personne n’est encore inscrit à la lettre.',
  reserve_au_coach: 'Réservé aux coachs.',
}

/** Lettre aux supporters : un e-mail à tous les inscrits de la page supporters. */
export function LettrePage() {
  const { member } = useSession()
  const [nb, setNb] = useState<number | null>(null)
  const [hist, setHist] = useState<LettreEnvoyee[]>([])
  const [sujet, setSujet] = useState('')
  const [contenu, setContenu] = useState('')
  const [etat, setEtat] = useState<{ ok: boolean; texte: string } | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const coach = member?.role === 'coach'
  useEffect(() => {
    if (!member || !coach) return
    nbAbonnes(member.team_id).then(setNb).catch(() => setNb(0))
    listLettres(member.team_id).then(setHist).catch(() => {})
  }, [member, coach])
  if (!member) return null
  if (!coach) return <><PageHeader title="Lettre" back="/equipe" /><Empty>Réservé aux coachs.</Empty></>
  return (
    <section className="space-y-5">
      <PageHeader title="Lettre aux supporters" kicker={nb === null ? '…' : `${nb} abonné${nb > 1 ? 's' : ''}`} back="/equipe" />
      <p className="px-1 text-sm text-white/85">Les supporters s’inscrivent avec leur e-mail sur la page supporters. Chaque lettre contient un lien pour se désinscrire.</p>
      <div className="card space-y-3">
        <label className="label">Objet<input className="input mt-1.5" maxLength={120} value={sujet} onChange={(e) => setSujet(e.target.value)} placeholder="Les news de décembre" /></label>
        <label className="label">Message<textarea className="input mt-1.5 resize-y" rows={8} maxLength={10000} value={contenu} onChange={(e) => setContenu(e.target.value)} placeholder="Résultats, prochains matchs, événements…" /></label>
        {nb === 0 && <p className="rounded-xl bg-white/[0.05] px-3 py-2 text-sm">Personne n’est encore inscrit. Les supporters s’inscrivent en bas de la page supporters, dans « Les nouvelles par e-mail ».</p>}
        {etat && <p role={etat.ok ? 'status' : 'alert'} className={`text-sm ${etat.ok ? '' : 'text-rose'}`}>{etat.texte}</p>}
        <button className="btn-primary w-full" disabled={envoi || !nb} onClick={async () => {
          if (!sujet.trim() || !contenu.trim()) { setEtat({ ok: false, texte: 'Il faut un objet et un message.' }); return }
          if (!window.confirm(`Envoyer « ${sujet.trim()} » à ${nb ?? 0} abonné(s) ? L’envoi est définitif.`)) return
          setEnvoi(true); setEtat(null)
          try {
            const id = await creerLettre(member.team_id, sujet.trim(), contenu.trim())
            const n = await envoyerLettre(id)
            setEtat({ ok: true, texte: `Envoyée à ${n} abonné${n > 1 ? 's' : ''} ✅` }); setSujet(''); setContenu('')
            listLettres(member.team_id).then(setHist).catch(() => {})
          } catch (e) { setEtat({ ok: false, texte: ERREURS[(e as Error).message] ?? 'L’envoi a échoué, réessaie plus tard.' }) }
          finally { setEnvoi(false) }
        }}><Mail size={18} />Envoyer la lettre</button>
      </div>
      {hist.length > 0 && (
        <div>
          <h3 className="eyebrow mb-2 px-1">Déjà envoyées</h3>
          <ul className="list-group">{hist.map((l) => <li key={l.id} className="flex justify-between gap-3 px-5 py-3 text-sm"><span className="truncate">{l.sujet}</span><span className="shrink-0 text-mist">{`${l.nb_envois ?? 0} e-mails`}</span></li>)}</ul>
        </div>
      )}
    </section>
  )
}
