import { useEffect, useState } from 'react'
import { Loading, PageHeader } from '../../ui/PageHeader'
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

  if (!rows) return <Loading />
  return (
    <section className="space-y-3">
      <PageHeader title="Stats" kicker="Saison en cours" back="/equipe" />
      <p className="-mt-3 px-1 text-xs leading-relaxed text-mist">Calculées à partir des feuilles de match terminées. Présence : réponses « Présente » aux convocations passées.</p>
      <div className="overflow-x-auto rounded-3xl bg-navy-light/70 ring-1 ring-inset ring-line">
        <table className="w-full text-sm">
          <thead className="text-[11px] font-semibold uppercase tracking-wider text-mist"><tr>
            <th className="py-3 pl-4 text-left">Joueuse</th><th title="Matchs">M</th><th title="Minutes">Min</th><th title="Buts">⚽</th><th title="Passes décisives">🅰</th><th>🟨</th><th>🟥</th><th className="pr-2">Prés.</th>
          </tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={`num border-t border-line text-center text-base ${r.id === member?.id ? 'bg-rose/15' : ''}`}>
                <td className="max-w-[8rem] truncate py-3 pl-4 text-left font-sans text-sm font-medium">{r.nom}</td><td>{r.matchs}</td><td>{r.minutes}</td>
                <td className="text-lg font-bold text-white">{r.buts}</td><td>{r.passes}</td><td>{r.jaunes}</td><td>{r.rouges}</td>
                <td className="pr-4 text-white/80">{r.presence === null ? '–' : `${r.presence} %`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
