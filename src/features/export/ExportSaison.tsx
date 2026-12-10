import { useState } from 'react'
import { FileSpreadsheet } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { voitTresorerie } from '../../lib/bureau'
import type { LigneStats } from '../honneur/logic'
import type { Match } from '../classement/api'
import { listPresencesEquipe } from '../pointage/api'
import { assiduite } from '../pointage/logic'
import { bilan } from '../cotisations/api'
import { listFinances } from '../tresorerie/api'
import { classeurSaison } from './classeur'

/** Export Excel de la saison : joueuses, assiduité, matchs, cotisations (et trésorerie pour le bureau). */
export function ExportSaison({ joueuses, matchs, us }: { joueuses: LigneStats[]; matchs: Match[]; us: string }) {
  const { member } = useSession()
  const [etat, setEtat] = useState<string | null>(null)
  if (!member || member.role !== 'coach') return null
  return (
    <div className="space-y-2 print:hidden">
      <button className="btn-ghost w-full" disabled={etat === '…'} onClick={async () => {
        setEtat('…')
        try {
          const noms = new Map(joueuses.map((j) => [j.id, j.nom]))
          const [p, cotis, fin] = await Promise.all([
            listPresencesEquipe(member.team_id).catch(() => ({ presences: [], entrainements: new Set<string>() })),
            bilan(member.team_id).catch(() => []),
            voitTresorerie(member) ? listFinances(member.team_id).catch(() => []) : Promise.resolve(null),
          ])
          const feuilles = classeurSaison({
            joueuses, assiduite: assiduite(p.presences, p.entrainements, noms), cotisations: cotis, finances: fin,
            matchs: matchs.filter((m) => m.home === us || m.away === us).map((m) => ({ date: m.starts_at, domicile: m.home, exterieur: m.away,
              score: m.home_score == null ? '' : `${m.home_score} - ${m.away_score}` })),
          })
          const { default: ecrire } = await import('write-excel-file/browser')
          const blob = await ecrire(feuilles as never).toBlob()
          const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `saison-simencourt-${new Date().getFullYear()}.xlsx`; a.click()
          setEtat(null)
        } catch { setEtat("L'export a échoué, réessaie.") }
      }}><FileSpreadsheet size={18} />Exporter la saison (Excel)</button>
      {etat && etat !== '…' && <p role="alert" className="text-sm text-rose">{etat}</p>}
    </div>
  )
}
