import { useEffect, useState } from 'react'
import { IdCard } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { getFiche, saveFiche, type Fiche } from './api'

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
export const POSTES = ['Gardienne', 'Défenseuse', 'Milieu', 'Attaquante']

export function MaFiche() {
  const { member } = useSession()
  const [f, setF] = useState<Fiche | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => { if (member && member.role !== 'parent') getFiche(member.id).then(setF) }, [member])
  if (!member || member.role === 'parent' || !f) return null
  const input = 'mt-1 w-full input'
  return (
    <div className="card space-y-3">
      <p className="display flex items-center gap-2 text-xl"><IdCard size={20} className="text-rose" />Ma fiche</p>
      {member.role === 'joueuse' && (
        <div className="grid grid-cols-2 gap-2">
          <label className="label">Poste
            <select className={input} value={f.poste ?? ''} onChange={(e) => setF({ ...f, poste: e.target.value || null })}>
              <option value="">—</option>{POSTES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label className="label">Numéro de maillot
            <input className={input} inputMode="numeric" value={f.numero ?? ''} onChange={(e) => { const n = Number(e.target.value.replace(/\D/g, '').slice(0, 2)); setF({ ...f, numero: n || null }) }} />
          </label>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <label className="label">Jour de naissance
          <select className={input} value={f.birth_day ?? ''} onChange={(e) => setF({ ...f, birth_day: e.target.value ? Number(e.target.value) : null })}>
            <option value="">—</option>{Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
          </select>
        </label>
        <label className="label">Mois de naissance
          <select className={input} value={f.birth_month ?? ''} onChange={(e) => setF({ ...f, birth_month: e.target.value ? Number(e.target.value) : null })}>
            <option value="">—</option>{MOIS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </label>
      </div>
      <p className="-mt-1 text-xs text-mist">Pour souhaiter ton anniversaire (sans l'année).</p>
      <label className="label">Contact d'urgence (nom)<input className={input} maxLength={60} value={f.urgence_nom} onChange={(e) => setF({ ...f, urgence_nom: e.target.value })} /></label>
      <label className="label">Téléphone d'urgence<input className={input} type="tel" maxLength={20} value={f.urgence_tel} onChange={(e) => setF({ ...f, urgence_tel: e.target.value })} /></label>
      <p className="text-xs text-mist">Le contact d'urgence n'est visible que par toi et les coachs/dirigeants.</p>
      {msg && <p role="status" className="text-sm">{msg}</p>}
      <button className="btn-primary w-full" onClick={async () => {
        if (f.urgence_tel && !/^[0-9 +().-]{6,20}$/.test(f.urgence_tel)) { setMsg('Numéro de téléphone invalide'); return }
        if ((f.birth_day === null) !== (f.birth_month === null)) { setMsg('Indique le jour et le mois de naissance'); return }
        try { await saveFiche(member.id, f); setMsg('Fiche enregistrée ✅') } catch { setMsg("L'enregistrement a échoué, réessaie.") }
      }}>Enregistrer ma fiche</button>
    </div>
  )
}
