import { useEffect, useState } from 'react'
import { Siren } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { getUrgence, saveUrgence, type Urgence } from './api'

/** Personne à prévenir et infos utiles (Réglages) : visibles seulement par moi et le staff. */
export function UrgenceCard() {
  const { member } = useSession()
  const [u, setU] = useState<Urgence>({ contact_nom: '', contact_tel: '', lien: '', infos: '' })
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => { if (member) getUrgence(member.id).then((x) => { if (x) setU({ contact_nom: x.contact_nom ?? '', contact_tel: x.contact_tel ?? '', lien: x.lien ?? '', infos: x.infos ?? '' }) }).catch(() => {}) }, [member])
  if (!member || member.role === 'parent') return null
  const champ = (k: keyof Urgence, label: string, extra: Record<string, unknown> = {}) => (
    <label className="label">{label}<input className="input mt-1" value={u[k]} onChange={(e) => { setU({ ...u, [k]: e.target.value }); setMsg(null) }} {...extra} /></label>
  )
  return (
    <div className="card space-y-3">
      <p className="display flex items-center gap-2 text-xl"><Siren size={20} className="text-rose" />En cas d’urgence</p>
      {champ('contact_nom', 'Personne à prévenir', { maxLength: 60, autoComplete: 'off' })}
      <div className="grid grid-cols-[1fr_8rem] gap-2">
        {champ('contact_tel', 'Son téléphone', { inputMode: 'tel', maxLength: 20 })}
        {champ('lien', 'Lien', { maxLength: 30, placeholder: 'Mère, conjoint…' })}
      </div>
      <label className="label">Infos utiles en cas de pépin (facultatif)
        <textarea className="input mt-1 resize-y" rows={2} maxLength={300} value={u.infos} placeholder="Allergie, asthme, traitement à connaître…" onChange={(e) => { setU({ ...u, infos: e.target.value }); setMsg(null) }} />
      </label>
      <p className="text-xs text-mist">Visible seulement par toi et le staff, pour réagir vite si besoin.</p>
      {msg && <p role="status" className="text-sm">{msg}</p>}
      <button className="btn-primary w-full" onClick={async () => {
        const nom = u.contact_nom.trim(), tel = u.contact_tel.trim()
        if (!nom !== !tel) { setMsg('Indique le nom et le téléphone.'); return }
        if (tel && !/^[0-9 +().-]{6,20}$/.test(tel)) { setMsg('Numéro de téléphone invalide'); return }
        try { await saveUrgence(member.id, { ...u, contact_tel: u.contact_tel.trim() }); setMsg('Enregistré ✅') } catch { setMsg("L'enregistrement a échoué, réessaie.") }
      }}>Enregistrer</button>
    </div>
  )
}
