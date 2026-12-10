import { useState } from 'react'
import { Plus, Shield, Trash2 } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { creerEquipe, supprimerEquipe } from './api'

/** Plusieurs équipes du club (seniors, U15…) : choisir celle qu'on regarde, ou en créer une (coach). */
export function EquipesPanel() {
  const { member, equipes, changerEquipe, refresh } = useSession()
  const [form, setForm] = useState(false)
  const [nom, setNom] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [aSuppr, setASuppr] = useState<string | null>(null)
  const [saisie, setSaisie] = useState('')
  if (!member) return null
  const coach = member.role === 'coach'
  if (equipes.length < 2 && !coach) return null
  return (
    <div className="card space-y-3">
      <p className="display flex items-center gap-2 text-xl"><Shield size={20} className="text-rose" />Équipes du club</p>
      {equipes.length > 1 && (
        <label className="label">Équipe affichée
          <select className="input mt-1.5" value={member.team_id} onChange={(e) => changerEquipe(e.target.value)}>
            {equipes.map((e) => <option key={e.team_id} value={e.team_id}>{e.name}</option>)}
          </select>
        </label>
      )}
      {equipes.some((e) => e.creee_par_moi) && (
        <ul className="divide-y divide-line">
          {equipes.filter((e) => e.creee_par_moi).map((e) => (
            <li key={e.team_id} className="space-y-2 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-medium">{e.name}</span>
                <button aria-label={`Supprimer l’équipe ${e.name}`} className="rounded-full p-1.5 text-mist hover:bg-loss/15 hover:text-loss"
                  onClick={() => { setASuppr(aSuppr === e.team_id ? null : e.team_id); setSaisie(''); setErr(null) }}><Trash2 size={17} /></button>
              </div>
              {aSuppr === e.team_id && (
                <div className="space-y-2 rounded-2xl bg-loss/10 p-3 ring-1 ring-inset ring-loss/30">
                  <p className="text-sm">Tout sera effacé : joueuses, agenda, messages, stats… C’est définitif.</p>
                  <label className="label">{`Retape « ${e.name} » pour confirmer`}<input className="input mt-1" value={saisie} onChange={(ev) => setSaisie(ev.target.value)} /></label>
                  <button className="btn w-full bg-loss text-white hover:brightness-110" disabled={saisie.trim() !== e.name} onClick={async () => {
                    try {
                      await supprimerEquipe(e.team_id)
                      const reste = equipes.find((x) => x.team_id !== e.team_id)
                      await refresh()
                      if (reste) changerEquipe(reste.team_id)
                      setASuppr(null)
                    } catch { setErr("La suppression a échoué, réessaie.") }
                  }}>Supprimer définitivement</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {err && !form && <p role="alert" className="text-sm text-rose">{err}</p>}
      {coach && (form ? <>
        <label className="label">Nom de l’équipe<input className="input mt-1.5" maxLength={60} value={nom} onChange={(e) => setNom(e.target.value)} placeholder="U15 F, Seniors réserve…" /></label>
        {err && <p role="alert" className="text-sm text-rose">{err}</p>}
        <div className="flex gap-2">
          <button className="btn-ghost flex-1" onClick={() => setForm(false)}>Annuler</button>
          <button className="btn-primary flex-1" onClick={async () => {
            if (nom.trim().length < 2) { setErr('Indique le nom de l’équipe'); return }
            try { const id = await creerEquipe(nom.trim()); await refresh(); changerEquipe(id); setForm(false); setNom('') }
            catch { setErr("La création a échoué, réessaie.") }
          }}>Créer l’équipe</button>
        </div>
        <p className="text-xs text-mist">Tu en deviens coach. Invite ensuite ses joueuses depuis Effectif, avec les liens de cette équipe.</p>
      </> : (
        <button className="btn-ghost btn-sm w-full" onClick={() => setForm(true)}><Plus size={15} />Ajouter une équipe du club</button>
      ))}
    </div>
  )
}
