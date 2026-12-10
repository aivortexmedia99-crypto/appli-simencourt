import { useState } from 'react'
import { Link } from 'react-router'
import { ShieldCheck } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { deconnecter, quitterEquipe, supprimerMonCompte } from './api'

const MESSAGES: Record<string, string> = {
  dernier_coach: 'Tu es le dernier coach : nomme d’abord un autre coach dans l’Effectif, puis réessaie.',
}

/** Réglages : confidentialité, quitter l'équipe, supprimer son compte. */
export function MesDonnees() {
  const { member, refresh } = useSession()
  const [suppr, setSuppr] = useState(false)
  const [mot, setMot] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const erreur = (e: unknown) => setErr(MESSAGES[(e as Error).message] ?? 'Ça n’a pas marché, réessaie.')
  return (
    <div className="card space-y-3">
      <p className="display flex items-center gap-2 text-xl"><ShieldCheck size={20} className="text-rose" />Mes données</p>
      <Link to="/confidentialite" className="block text-sm font-semibold text-rose underline underline-offset-4">Politique de confidentialité</Link>
      {err && <p role="alert" className="text-sm text-rose">{err}</p>}
      {member && (
        <button className="btn-ghost w-full" onClick={async () => {
          if (!window.confirm('Quitter l’équipe ? Tes réponses, ta fiche, tes données de santé et tes objectifs dans cette équipe seront effacés.')) return
          try { await quitterEquipe(member.team_id); await refresh() } catch (e) { erreur(e) }
        }}>Quitter l’équipe</button>
      )}
      {!suppr ? (
        <button className="w-full rounded-2xl px-4 py-3 text-sm font-semibold text-loss ring-1 ring-inset ring-loss/40" onClick={() => setSuppr(true)}>Supprimer mon compte</button>
      ) : (
        <div className="space-y-2 rounded-2xl bg-loss/10 p-3">
          <p className="text-sm">Ton compte et tes données dans toutes tes équipes seront <b>effacés définitivement</b>.</p>
          <label className="label">Tape SUPPRIMER pour confirmer<input className="input mt-1" value={mot} onChange={(e) => setMot(e.target.value)} autoCapitalize="characters" /></label>
          <div className="flex flex-col-reverse gap-2">
            <button className="btn-ghost" onClick={() => { setSuppr(false); setMot('') }}>Annuler</button>
            <button className="rounded-2xl bg-loss px-3 py-3 text-sm font-semibold text-white disabled:opacity-40" disabled={mot.trim() !== 'SUPPRIMER'} onClick={async () => {
              try { await supprimerMonCompte(); await deconnecter(); window.location.assign('/') } catch (e) { erreur(e) }
            }}>Supprimer définitivement</button>
          </div>
        </div>
      )}
    </div>
  )
}
