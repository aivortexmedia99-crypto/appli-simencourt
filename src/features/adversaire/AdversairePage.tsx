import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { Lock } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { Empty, Loading, PageHeader } from '../../ui/PageHeader'
import type { Match } from '../classement/api'
import { getNotes, listConfrontations, saveNotes, setLogo } from './api'
import { Initials } from '../../ui/PageHeader'
import { ImageCoach } from '../visuels/ImageCoach'
import { useVisuels } from '../visuels/VisuelsProvider'
import { cleAdversaire, confrontations } from './logic'

const jour = (d: string | null) => (d ? new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d)) : 'Date à fixer')

/** Fiche d'un adversaire (staff) : notes tactiques et historique des confrontations. */
export function AdversairePage() {
  const { nom = '' } = useParams()
  const { member } = useSession()
  const [notes, setNotes] = useState<string | null>(null)
  const [data, setData] = useState<{ us: string; matches: Match[] } | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const coach = member?.role === 'coach'
  const cle = cleAdversaire(nom)
  const { visuel, recharger } = useVisuels()
  useEffect(() => {
    if (!member || !coach) return
    getNotes(member.team_id, cle).then(setNotes).catch(() => setNotes(''))
    listConfrontations(member.team_id).then(setData).catch(() => setData({ us: '', matches: [] }))
  }, [member, coach, cle])
  if (!member) return null
  if (!coach) return <><PageHeader title="Adversaire" back /><Empty>Réservé aux coachs et dirigeants.</Empty></>
  if (notes === null || !data) return <Loading />
  const c = confrontations(data.matches, data.us, nom)
  return (
    <section className="space-y-5">
      <PageHeader title={nom} kicker="Fiche adversaire" back />
      <div className="card flex items-center gap-4">
        <Initials name={nom} size={64} />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm text-mist">Logo affiché sur les matchs contre eux et dans le classement.</p>
          <ImageCoach label="le logo" logo dossier={`logos/${member.team_id}`} actuel={!!visuel(nom)}
            onEnvoye={async (p) => { await setLogo(member.team_id, cle, p); recharger() }}
            onRetire={async () => { await setLogo(member.team_id, cle, null); recharger() }} />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3 text-center">
        {([['Victoires', c.bilan.v, 'text-win'], ['Nuls', c.bilan.n, 'text-draw'], ['Défaites', c.bilan.d, 'text-loss']] as const).map(([l, v, cl]) => (
          <div key={l} className="card !p-4"><p className={`num text-3xl font-bold ${cl}`}>{v}</p><p className="text-xs text-mist">{l}</p></div>
        ))}
      </div>
      <div className="card space-y-3">
        <p className="flex items-center gap-1 text-xs text-mist"><Lock size={12} />Visible par le staff seulement</p>
        <label className="label">Notes sur l’adversaire
          <textarea className="input mt-1.5 resize-y" rows={6} maxLength={4000} value={notes} placeholder="Système de jeu, joueuses dangereuses, coups de pied arrêtés, terrain…"
            onChange={(e) => { setNotes(e.target.value); setMsg(null) }} />
        </label>
        {msg && <p role="status" className="text-sm">{msg}</p>}
        <button className="btn-primary w-full" onClick={async () => {
          try { await saveNotes(member.team_id, cle, notes); setMsg('Fiche enregistrée ✅') } catch { setMsg("L'enregistrement a échoué, réessaie.") }
        }}>Enregistrer</button>
      </div>
      <div>
        <h3 className="eyebrow mb-2 px-1">Confrontations</h3>
        {c.joues.length === 0 && c.aVenir.length === 0 ? <Empty>Pas de match contre cette équipe dans la poule.</Empty> : (
          <ul className="list-group">
            {c.aVenir.map((m) => <li key={m.id} className="flex justify-between px-5 py-3 text-sm"><span>{jour(m.starts_at)} · {m.home === data.us ? 'Domicile' : 'Extérieur'}</span><span className="text-mist">À venir</span></li>)}
            {c.joues.map((m, i) => (
              <li key={i} className="flex items-center justify-between px-5 py-3 text-sm">
                <span>{jour(m.date)} · {m.domicile ? 'Domicile' : 'Extérieur'}</span>
                <span className={`num rounded-xl px-3 py-1 text-lg font-bold ${m.nous > m.eux ? 'bg-win/15 text-win' : m.nous < m.eux ? 'bg-loss/15 text-loss' : 'bg-draw/15 text-draw'}`}>{m.nous} - {m.eux}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
