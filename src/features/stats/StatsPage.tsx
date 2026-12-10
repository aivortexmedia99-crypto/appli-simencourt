import { useEffect, useState } from 'react'
import { Trophy } from 'lucide-react'
import { Loading, PageHeader } from '../../ui/PageHeader'
import { useSession } from '../auth/AuthProvider'
import { computeStats, type PlayerStats } from '../match/logic'
import { loadTeamStatsData } from './api'
import { resultats } from '../vote/api'
import { badgesFor, podium, type LigneStats } from '../honneur/logic'
import { listPresencesEquipe } from '../pointage/api'
import { assiduite, type Assiduite } from '../pointage/logic'

type Row = LigneStats
const VIDE: PlayerStats = { matchs: 0, minutes: 0, buts: 0, passes: 0, jaunes: 0, rouges: 0 }

export function StatsPage() {
  const { member } = useSession()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [assid, setAssid] = useState<Assiduite[]>([])

  useEffect(() => {
    if (!member) return
    loadTeamStatsData(member.team_id).then(async (d) => {
      listPresencesEquipe(member.team_id).then((x) => setAssid(assiduite(x.presences, x.entrainements, new Map(d.players.map((p) => [p.id, p.display_name]))))).catch(() => {})
      const st = computeStats(d.sheets, d.lineup, d.actions)
      // Joueuse du match : la plus votée de chaque match terminé.
      const mvp = new Map<string, number>()
      const votes = await Promise.all(d.sheets.filter((x) => x.status === 'termine').map((x) => resultats(x.event_id).catch(() => [])))
      for (const v of votes) if (v[0]?.votes) mvp.set(v[0].member_id, (mvp.get(v[0].member_id) ?? 0) + 1)
      setRows(d.players.map((p) => {
        const s = st.get(p.id) ?? VIDE
        const conv = d.convocations.filter((c) => c.member_id === p.id)
        const pres = conv.filter((c) => c.status === 'presente').length
        return { ...s, id: p.id, nom: p.display_name, mvp: mvp.get(p.id) ?? 0, presence: conv.length ? Math.round((100 * pres) / conv.length) : null }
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

      <section aria-label="Tableau d’honneur" className="space-y-3 pt-4">
        <h3 className="display flex items-center gap-2 px-1 text-2xl"><Trophy size={22} className="text-rose" />Tableau d'honneur</h3>
        <div className="grid grid-cols-1 gap-3">
          {([['buts', '⚽ Buteuses'], ['passes', '🎯 Passeuses'], ['mvp', '🏅 Joueuse du match']] as const).map(([cle, titre]) => {
            const top = podium(rows, cle)
            return (
              <div key={cle} className="card !p-4">
                <p className="eyebrow mb-2">{titre}</p>
                {top.length === 0 ? <p className="text-sm text-mist">Personne pour l'instant.</p> : (
                  <ol className="space-y-1.5">
                    {top.map((t, i) => (
                      <li key={t.id} className="flex items-center gap-3">
                        <span className={`num flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${['bg-draw text-ink', 'bg-white/70 text-ink', 'bg-[#C98B5A] text-ink'][i]}`}>{i + 1}</span>
                        <span className="flex-1 font-medium">{t.nom}</span><span className="num text-xl font-bold">{t.valeur}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {assid.length > 0 && assid[0].seances > 0 && (
        <section aria-label="Assiduité" className="space-y-3 pt-4">
          <h3 className="display px-1 text-2xl">Assiduité aux entraînements</h3>
          <ul className="list-group">
            {assid.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-4 py-2.5">
                <span className="w-28 shrink-0 truncate text-sm font-medium">{a.nom}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-rose" style={{ width: `${a.taux}%` }} /></span>
                <span className="num w-20 shrink-0 text-right text-sm"><b className="text-base">{a.taux} %</b> <span className="text-mist">{a.presences}/{a.seances}</span></span>
              </li>
            ))}
          </ul>
          <p className="px-1 text-xs text-mist">D'après le pointage du coach à chaque entraînement.</p>
        </section>
      )}

      <section className="space-y-3 pt-4">
        <h3 className="display px-1 text-2xl">Badges</h3>
        <ul className="list-group">
          {rows.map((r) => {
            const b = badgesFor(r)
            return (
              <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                <span className="w-28 shrink-0 truncate text-sm font-medium">{r.nom}</span>
                <span className="flex flex-wrap gap-1.5">
                  {b.length === 0 ? <span className="text-xs text-mist">À débloquer</span> : b.map((x) => (
                    <span key={x.id} title={`${x.label} : ${x.desc}`} className="rounded-full bg-white/[0.07] px-2 py-0.5 text-sm ring-1 ring-inset ring-line">{x.emoji}</span>
                  ))}
                </span>
              </li>
            )
          })}
        </ul>
        <p className="px-1 text-xs text-mist">👟 débuts · ⚽ premier but · 🔥 5 buts · 👑 10 buts · 🎯 passe décisive · 🏃 10 matchs · ⏱️ 500 min · 🏅 joueuse du match · 💯 assidue</p>
      </section>
    </section>
  )
}
