import { useEffect, useState } from 'react'
import { useSession } from '../auth/AuthProvider'
import { computeStats, type PlayerStats } from '../match/logic'
import { loadTeamStatsData } from './api'

type Row = PlayerStats & { id: string; nom: string; presence: number | null }

export function StatsPage() {
  const { member } = useSession()
  const [rows, setRows] = useState<Row[] | null>(null)

  useEffect(() => {
    if (!member) return
    loadTeamStatsData(member.team_id).then((d) => {
      const st = computeStats(d.sheets, d.lineup, d.actions)
      setRows(d.players.map((p) => {
        const s = st.get(p.id) ?? { matchs: 0, minutes: 0, buts: 0, passes: 0, jaunes: 0, rouges: 0 }
        const conv = d.convocations.filter((c) => c.member_id === p.id)
        const pres = conv.filter((c) => c.status === 'presente').length
        return { ...s, id: p.id, nom: p.display_name, presence: conv.length ? Math.round((100 * pres) / conv.length) : null }
      }).sort((a, b) => b.buts - a.buts || b.passes - a.passes || b.minutes - a.minutes || a.nom.localeCompare(b.nom)))
    })
  }, [member])

  if (!rows) return <p className="text-white/60">Chargement…</p>
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">Stats des joueuses</h2>
      <p className="text-xs text-white/50">Calculées à partir des feuilles de match terminées. Présence : réponses « Présente » aux convocations passées.</p>
      <div className="overflow-x-auto rounded-xl bg-navy-light">
        <table className="w-full text-sm">
          <thead className="text-white/60"><tr>
            <th className="px-2 py-2 text-left">Joueuse</th><th title="Matchs">M</th><th title="Minutes">Min</th><th title="Buts">⚽</th><th title="Passes décisives">🅰</th><th>🟨</th><th>🟥</th><th className="pr-2">Prés.</th>
          </tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={`border-t border-white/10 text-center ${r.id === member?.id ? 'bg-rose/20' : ''}`}>
                <td className="px-2 py-2 text-left">{r.nom}</td><td>{r.matchs}</td><td>{r.minutes}</td>
                <td className="font-bold">{r.buts}</td><td>{r.passes}</td><td>{r.jaunes}</td><td>{r.rouges}</td>
                <td className="pr-2">{r.presence === null ? '–' : `${r.presence} %`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
