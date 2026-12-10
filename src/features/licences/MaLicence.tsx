import { useEffect, useState } from 'react'
import { BadgeCheck } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { getMaLicence, saveMaLicence } from './api'
import { aujourdhui, statutCertificat, STATUT_CLASSES } from './logic'

/** Ma licence et mon certificat médical (dans Réglages). Visible par moi et les coachs. */
export function MaLicence() {
  const { member } = useSession()
  const [numero, setNumero] = useState('')
  const [date, setDate] = useState('')
  const [validee, setValidee] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const concerne = !!member && member.role !== 'parent'
  useEffect(() => {
    if (!concerne) return
    getMaLicence(member!.id).then((l) => { if (l) { setNumero(l.numero ?? ''); setDate(l.certificat_jusquau ?? ''); setValidee(l.validee) } })
  }, [concerne, member])
  if (!concerne) return null
  const s = statutCertificat(date || null, aujourdhui())
  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="display flex items-center gap-2 text-xl"><BadgeCheck size={20} className="text-rose" />Licence</p>
        {validee && <span className="chip bg-win/15 text-win">Validée par le club</span>}
      </div>
      <label className="label">Numéro de licence<input className="input mt-1" inputMode="numeric" maxLength={20} value={numero} onChange={(e) => setNumero(e.target.value)} /></label>
      <label className="label">Certificat médical valable jusqu’au<input type="date" className="input mt-1" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${STATUT_CLASSES[s.code]}`}>{s.label}</span>
      <p className="text-xs text-mist">Tu recevras un rappel 30 jours et 7 jours avant la fin. Visible seulement par toi et les coachs.</p>
      {msg && <p role="status" className="text-sm">{msg}</p>}
      <button className="btn-primary w-full" onClick={async () => {
        if (numero && !/^[0-9A-Za-z -]{1,20}$/.test(numero)) { setMsg('Numéro de licence invalide'); return }
        try { await saveMaLicence(member!.id, { numero: numero.trim() || null, certificat_jusquau: date || null }); setMsg('Licence enregistrée ✅') }
        catch { setMsg("L'enregistrement a échoué, réessaie.") }
      }}>Enregistrer</button>
    </div>
  )
}
