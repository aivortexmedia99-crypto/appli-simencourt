import { useEffect, useState } from 'react'
import { Lock } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { listMembers } from '../members/api'
import { choisirReferente, getReferenteId } from './api'

/** Le coach désigne la personne de confiance qui reçoit les signalements. */
export function ReferentePanel() {
  const { member } = useSession()
  const [ref, setRef] = useState<string>('')
  const [membres, setMembres] = useState<{ id: string; display_name: string; role: string }[]>([])
  const coach = member?.role === 'coach'
  useEffect(() => {
    if (!member || !coach) return
    getReferenteId(member.team_id).then((r) => setRef(r ?? '')).catch(() => {})
    listMembers(member.team_id).then((l) => setMembres(l.filter((m) => m.role !== 'parent'))).catch(() => {})
  }, [member, coach])
  if (!member || !coach) return null
  return (
    <div className="card space-y-2">
      <p className="flex items-center gap-2 font-semibold"><Lock size={16} className="text-rose" />Signalements confidentiels</p>
      <label className="label">Référente des signalements
        <select className="input mt-1.5" value={ref} onChange={async (e) => { setRef(e.target.value); await choisirReferente(member.team_id, e.target.value || null) }}>
          <option value="">Personne pour l’instant</option>
          {membres.map((m) => <option key={m.id} value={m.id}>{m.display_name}</option>)}
        </select>
      </label>
      <p className="text-xs text-mist">Une personne de confiance, idéalement une femme du bureau. Elle seule lit les signalements, pas même le coach.</p>
    </div>
  )
}
