import { useEffect, useState } from 'react'
import { useSession } from '../auth/AuthProvider'
import { getFiche, saveFiche, type Fiche } from './api'

export const POSTES = ['Gardienne', 'Défenseuse', 'Milieu', 'Attaquante']

export function MaFiche() {
  const { member } = useSession()
  const [f, setF] = useState<Fiche | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => { if (member && member.role !== 'parent') getFiche(member.id).then(setF) }, [member])
  if (!member || member.role === 'parent' || !f) return null
  const input = 'mt-1 w-full rounded-lg bg-white px-3 py-2 text-navy'
  return (
    <div className="space-y-2 rounded-xl bg-navy-light p-4">
      <p className="font-semibold">Ma fiche</p>
      {member.role === 'joueuse' && (
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-sm">Poste
            <select className={input} value={f.poste ?? ''} onChange={(e) => setF({ ...f, poste: e.target.value || null })}>
              <option value="">—</option>{POSTES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label className="block text-sm">Numéro de maillot
            <input className={input} inputMode="numeric" value={f.numero ?? ''} onChange={(e) => { const n = Number(e.target.value.replace(/\D/g, '').slice(0, 2)); setF({ ...f, numero: n || null }) }} />
          </label>
        </div>
      )}
      <label className="block text-sm">Contact d'urgence (nom)<input className={input} maxLength={60} value={f.urgence_nom} onChange={(e) => setF({ ...f, urgence_nom: e.target.value })} /></label>
      <label className="block text-sm">Téléphone d'urgence<input className={input} type="tel" maxLength={20} value={f.urgence_tel} onChange={(e) => setF({ ...f, urgence_tel: e.target.value })} /></label>
      <p className="text-xs text-white/50">Le contact d'urgence n'est visible que par toi et les coachs/dirigeants.</p>
      {msg && <p role="status" className="text-sm">{msg}</p>}
      <button className="w-full rounded-lg bg-rose py-2 font-semibold" onClick={async () => {
        if (f.urgence_tel && !/^[0-9 +().-]{6,20}$/.test(f.urgence_tel)) { setMsg('Numéro de téléphone invalide'); return }
        try { await saveFiche(member.id, f); setMsg('Fiche enregistrée ✅') } catch { setMsg("L'enregistrement a échoué, réessaie.") }
      }}>Enregistrer ma fiche</button>
    </div>
  )
}
