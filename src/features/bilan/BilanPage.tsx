import { useEffect, useState } from 'react'
import { Printer } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { Loading, PageHeader } from '../../ui/PageHeader'
import { getClassement, getCompetition, listMatches, type Ligne, type Match } from '../classement/api'
import { bilanResultats, evolutionRang } from '../classement/evolution'
import { EvolutionChart } from '../classement/EvolutionChart'
import { loadTeamStatsData } from '../stats/api'
import { computeStats } from '../match/logic'
import { resultats } from '../vote/api'
import { podium, type LigneStats } from '../honneur/logic'
import { ExportSaison } from '../export/ExportSaison'

type Data = { comp: string; table: Ligne[]; matches: Match[]; joueuses: LigneStats[]; presence: number | null }

/** Bilan de la saison, imprimable (ou enregistrable en PDF depuis le téléphone). */
export function BilanPage() {
  const { member } = useSession()
  const [d, setD] = useState<Data | null>(null)
  useEffect(() => {
    if (!member) return
    ;(async () => {
      const c = await getCompetition(member.team_id)
      const [table, matches] = c ? await Promise.all([getClassement(c.id), listMatches(c.id)]) : [[], []]
      const s = await loadTeamStatsData(member.team_id)
      const st = computeStats(s.sheets, s.lineup, s.actions)
      const mvp = new Map<string, number>()
      for (const v of await Promise.all(s.sheets.filter((x) => x.status === 'termine').map((x) => resultats(x.event_id).catch(() => [])))) {
        if (v[0]?.votes) mvp.set(v[0].member_id, (mvp.get(v[0].member_id) ?? 0) + 1)
      }
      const joueuses = s.players.map((p) => {
        const conv = s.convocations.filter((x) => x.member_id === p.id)
        return { matchs: 0, minutes: 0, buts: 0, passes: 0, jaunes: 0, rouges: 0, ...st.get(p.id), id: p.id, nom: p.display_name, mvp: mvp.get(p.id) ?? 0,
          presence: conv.length ? Math.round((100 * conv.filter((x) => x.status === 'presente').length) / conv.length) : null }
      })
      const pres = s.convocations.length ? Math.round((100 * s.convocations.filter((x) => x.status === 'presente').length) / s.convocations.length) : null
      setD({ comp: c ? `${c.name}${c.poule ? ` · Poule ${c.poule}` : ''}` : '', table, matches, joueuses, presence: pres })
    })().catch(() => {})
  }, [member])
  if (!d) return <Loading />

  const us = d.table.find((l) => l.is_us)
  const b = us ? bilanResultats(d.matches, us.name) : null
  const evol = evolutionRang(d.matches, d.table)
  const top = (cle: 'buts' | 'passes' | 'mvp', titre: string) => {
    const p = podium(d.joueuses, cle)
    return (
      <div className="card !p-4">
        <p className="eyebrow mb-2">{titre}</p>
        {p.length === 0 ? <p className="text-sm text-mist">—</p> : p.map((x, i) => <p key={x.id} className="text-sm">{i + 1}. {x.nom} <b>({x.valeur})</b></p>)}
      </div>
    )
  }

  return (
    <section className="bilan space-y-5">
      <PageHeader title="Bilan de saison" kicker={d.comp} back="/equipe" />
      <div className="grid grid-cols-2 gap-3">
        <div className="card">
          <p className="text-sm text-mist">Classement</p>
          <p className="num text-4xl font-bold">{us ? `${us.rang}e sur ${d.table.length}` : '–'}</p>
          {us && <p className="text-sm text-mist">{us.pts} points</p>}
        </div>
        <div className="card">
          <p className="text-sm text-mist">Présence</p>
          <p className="num text-4xl font-bold">{d.presence === null ? '–' : `${d.presence} %`}</p>
          <p className="text-sm text-mist">aux convocations</p>
        </div>
      </div>
      {b && (
        <div className="card space-y-1">
          <p className="eyebrow">Résultats</p>
          <p className="display text-2xl">{`${b.v} V · ${b.n} N · ${b.d} D`}</p>
          <p className="text-sm text-white/85">{`${b.bp} buts marqués · ${b.bc} encaissés`}</p>
        </div>
      )}
      {evol.length > 1 && <div className="card"><p className="eyebrow mb-2">Évolution du classement</p><EvolutionChart points={evol} equipes={d.table.filter((l) => !l.forfait_general).length} /></div>}
      <div className="grid grid-cols-1 gap-3">
        {top('buts', '⚽ Buteuses')}{top('passes', '🎯 Passeuses')}{top('mvp', '🏅 Joueuses du match')}
      </div>
      <ExportSaison joueuses={d.joueuses} matchs={d.matches} us={us?.name ?? ''} />
      <button className="btn-primary w-full print:hidden" onClick={() => window.print()}><Printer size={18} />Imprimer ou enregistrer en PDF</button>
    </section>
  )
}
