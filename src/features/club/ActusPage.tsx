import { useCallback, useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { Empty, Loading, PageHeader } from '../../ui/PageHeader'
import { creerActu, listActus, supprimerActu, type Actu } from './api'

const jour = (iso: string) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long' }).format(new Date(iso))

/** Actus du club : le coach publie, tout le monde lit (aussi sur la page supporters). */
export function ActusPage() {
  const { member } = useSession()
  const [list, setList] = useState<Actu[] | null>(null)
  const [titre, setTitre] = useState('')
  const [texte, setTexte] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const coach = member?.role === 'coach'
  const load = useCallback(() => { if (member) listActus(member.team_id).then(setList).catch(() => setList([])) }, [member])
  useEffect(load, [load])
  if (!member) return null
  return (
    <section className="space-y-5">
      <PageHeader title="Actus" kicker="La vie du club" back="/equipe" />
      {coach && (
        <div className="card space-y-3">
          <label className="label">Titre<input className="input mt-1.5" maxLength={100} value={titre} onChange={(e) => setTitre(e.target.value)} /></label>
          <label className="label">Texte<textarea className="input mt-1.5 resize-y" rows={4} maxLength={3000} value={texte} onChange={(e) => setTexte(e.target.value)} /></label>
          {msg && <p role="status" className="text-sm">{msg}</p>}
          <button className="btn-primary w-full" onClick={async () => {
            if (!titre.trim() || !texte.trim()) { setMsg('Il faut un titre et un texte.'); return }
            try { await creerActu(member.team_id, titre.trim(), texte.trim()); setTitre(''); setTexte(''); setMsg('Publiée ✅ Elle apparaît aussi sur la page supporters.'); load() }
            catch { setMsg('La publication a échoué, réessaie.') }
          }}>Publier</button>
        </div>
      )}
      {!list ? <Loading /> : list.length === 0 ? <Empty>Pas encore d’actu.</Empty> : (
        <ul className="space-y-3">
          {list.map((a) => (
            <li key={a.id} className="card space-y-1.5">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1"><p className="text-xs text-mist">{jour(a.created_at)}</p><h2 className="text-lg font-semibold">{a.titre}</h2></div>
                {coach && <button aria-label={`Supprimer ${a.titre}`} className="rounded-full p-2 text-mist hover:text-white" onClick={async () => { if (window.confirm('Supprimer cette actu ?')) { await supprimerActu(a.id); load() } }}><Trash2 size={17} /></button>}
              </div>
              <p className="whitespace-pre-wrap break-words text-white/85">{a.texte}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
