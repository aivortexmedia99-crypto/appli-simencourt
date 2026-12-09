import { useCallback, useEffect, useState } from 'react'
import { useSession } from '../auth/AuthProvider'
import { can } from '../../lib/roles'
import { Empty, Initials, Loading, PageHeader } from '../../ui/PageHeader'
import { evolutionRang } from './evolution'
import { EvolutionChart } from './EvolutionChart'
import { formatKickoff } from '../../lib/dates'
import { getCompetition, getClassement, listMatches, saveScore, type Competition, type Ligne, type Match, type Forfait } from './api'

const PLIE = 6
const dateFr = (d: string) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d + 'T12:00:00'))

function ScoreForm({ m, onDone }: { m: Match; onDone: () => void }) {
  const [h, setH] = useState(m.home_score?.toString() ?? '')
  const [a, setA] = useState(m.away_score?.toString() ?? '')
  const [forfait, setForfait] = useState<Forfait>(m.forfait)
  const [error, setError] = useState<string | null>(null)
  const input = 'input num !w-16 text-center text-xl font-bold'
  return (
    <div className="mt-3 space-y-3 rounded-2xl bg-ink/60 p-4 ring-1 ring-inset ring-line">
      <div className="flex items-center justify-center gap-2">
        <input aria-label={`Buts ${m.home}`} inputMode="numeric" className={input} value={h} onChange={(e) => setH(e.target.value.replace(/\D/g, ''))} />
        <span className="text-mist">–</span>
        <input aria-label={`Buts ${m.away}`} inputMode="numeric" className={input} value={a} onChange={(e) => setA(e.target.value.replace(/\D/g, ''))} />
      </div>
      <select aria-label="Forfait" value={forfait ?? ''} onChange={(e) => {
        const f = (e.target.value || null) as Forfait
        setForfait(f)
        if (f === 'home') { setH('0'); setA('3') } else if (f === 'away') { setH('3'); setA('0') }
      }} className="input text-sm">
        <option value="">Pas de forfait</option>
        <option value="home">Forfait de {m.home}</option>
        <option value="away">Forfait de {m.away}</option>
      </select>
      {error && <p role="alert" className="text-sm text-rose">{error}</p>}
      <div className="flex gap-2">
        <button className="btn-ghost flex-1" onClick={async () => { await saveScore(m.id, null, null, null); onDone() }}>Effacer</button>
        <button className="btn-primary flex-1" onClick={async () => {
          if (h === '' || a === '') { setError('Indique les deux scores'); return }
          try { await saveScore(m.id, Number(h), Number(a), forfait); onDone() } catch { setError("L'enregistrement a échoué, réessaie.") }
        }}>Valider le score</button>
      </div>
    </div>
  )
}

export function ClassementPage() {
  const { member } = useSession()
  const [comp, setComp] = useState<Competition | null | undefined>(undefined)
  const [table, setTable] = useState<Ligne[]>([])
  const [matches, setMatches] = useState<Match[]>([])
  const [editing, setEditing] = useState<string | null>(null)
  const [allVenir, setAllVenir] = useState(false)
  const [allJoues, setAllJoues] = useState(false)
  const isCoach = !!member && can(member.role, 'gerer_evenements')

  const load = useCallback(async (c: Competition) => {
    const [t, m] = await Promise.all([getClassement(c.id), listMatches(c.id)])
    setTable(t); setMatches(m)
  }, [])

  useEffect(() => {
    if (!member) return
    getCompetition(member.team_id).then((c) => { setComp(c); if (c) load(c) })
  }, [member, load])

  if (comp === undefined) return <Loading />
  if (comp === null) return <><PageHeader title="Classement" /><Empty>Le championnat n'est pas encore configuré.</Empty></>

  const now = Date.now()
  const aVenir = matches.filter((m) => m.home_score === null && (!m.starts_at || new Date(m.starts_at).getTime() > now - 3 * 3600_000))
  const aSaisir = matches.filter((m) => m.home_score === null && !aVenir.includes(m))
  const joues = matches.filter((m) => m.home_score !== null).reverse()

  const MatchRow = ({ m }: { m: Match }) => {
    const joue = m.home_score !== null
    const team = (n: string, right?: boolean) => (
      <span className={`flex min-w-0 flex-1 items-center gap-2 ${right ? 'flex-row-reverse text-right' : ''}`}>
        <Initials name={n} size={30} us={n === usName} />
        <span className={`truncate text-[13px] ${n === usName ? 'font-bold text-white' : 'text-white/85'}`}>{n}</span>
      </span>
    )
    return (
      <li className="px-4 py-3.5">
        <div className="mb-2 flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-mist">{m.starts_at ? formatKickoff(m.starts_at) : 'Date à fixer'}</span>
          {isCoach && (
            <button aria-label={`Saisir le score ${m.home} - ${m.away}`} className="font-semibold text-rose hover:underline" onClick={() => setEditing(editing === m.id ? null : m.id)}>
              {joue ? 'Modifier' : 'Saisir'}
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          {team(m.home)}
          <span className={`num shrink-0 rounded-xl px-3 py-1 text-lg font-bold ${joue ? 'bg-white/[0.08]' : 'text-mist'}`}>{joue ? `${m.home_score} - ${m.away_score}` : 'vs'}</span>
          {team(m.away, true)}
        </div>
        {m.forfait && <p className="mt-1 text-center text-xs text-mist">Forfait de {m.forfait === 'home' ? m.home : m.away}</p>}
        {editing === m.id && <ScoreForm m={m} onDone={() => { setEditing(null); load(comp) }} />}
      </li>
    )
  }
  const usName = table.find((l) => l.is_us)?.name

  return (
    <div className="space-y-8">
      <section>
        <PageHeader title="Classement" kicker={`${comp.name}${comp.poule ? ` · Poule ${comp.poule}` : ''}`} />
        <div className="overflow-x-auto rounded-3xl bg-navy-light/70 ring-1 ring-inset ring-line">
          <table className="w-full text-sm">
            <thead className="text-[11px] font-semibold uppercase tracking-wider text-mist">
              <tr><th className="py-3 pl-4 text-left">#</th><th className="text-left">Équipe</th><th className="px-1">J</th><th className="px-1">G-N-P</th><th className="px-1">Diff</th><th className="pr-4 text-right">Pts</th></tr>
            </thead>
            <tbody>
              {table.map((l) => (
                <tr key={l.team_id} data-us={l.is_us} className={`border-t border-line text-center ${l.is_us ? 'bg-rose/15' : ''}`}>
                  <td className="py-3 pl-4 text-left">
                    <span className={`num inline-flex h-6 w-6 items-center justify-center rounded-md text-sm font-bold ${l.rang <= 2 ? 'bg-win/20 text-win' : l.is_us ? 'bg-rose text-white' : 'text-mist'}`}>{l.rang}</span>
                  </td>
                  <td className={`max-w-[9.5rem] truncate pl-1 text-left ${l.is_us ? 'font-bold text-white' : ''}`}>
                    {l.name}{l.forfait_general && <span className="block text-[11px] font-normal text-mist">forfait général</span>}
                  </td>
                  <td className="num px-1 text-base text-white/80">{l.j}</td>
                  <td className="num px-1 text-base text-white/80">{l.g}-{l.n}-{l.p}</td>
                  <td className="num px-1 text-base text-white/80">{l.diff > 0 ? `+${l.diff}` : l.diff}</td>
                  <td className="num pr-4 text-right text-xl font-bold">{l.pts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 px-1 text-xs leading-relaxed text-mist">
          {comp.base_date && `Base : classement FFF du ${dateFr(comp.base_date)}, puis scores saisis dans l'appli.`}{' '}
          {comp.fff_url && <a className="underline" href={comp.fff_url} target="_blank" rel="noreferrer">Voir sur le site de la FFF</a>}
        </p>
      </section>

      {(() => {
        const evol = evolutionRang(matches, table)
        return evol.length > 1 && (
          <section className="card">
            <p className="eyebrow mb-3">Évolution de notre place</p>
            <EvolutionChart points={evol} equipes={table.filter((l) => !l.forfait_general).length} />
          </section>
        )
      })()}

      {aSaisir.length > 0 && isCoach && (
        <section><h3 className="eyebrow mb-3 px-1">Scores à saisir</h3><ul className="list-group">{aSaisir.map((m) => <MatchRow key={m.id} m={m} />)}</ul></section>
      )}
      <section><h3 className="display mb-3 px-1 text-2xl">À venir</h3>
        {aVenir.length === 0 ? <Empty>Aucun match prévu.</Empty> :
          <><ul className="list-group">{(allVenir ? aVenir : aVenir.slice(0, PLIE)).map((m) => <MatchRow key={m.id} m={m} />)}</ul>
          {!allVenir && aVenir.length > PLIE && <button className="btn-ghost mt-3 w-full" onClick={() => setAllVenir(true)}>Voir les {aVenir.length} matchs à venir</button>}</>}
      </section>
      <section><h3 className="display mb-3 px-1 text-2xl">Résultats</h3>
        {joues.length === 0 ? <Empty>Aucun résultat saisi depuis la base FFF.</Empty> :
          <><ul className="list-group">{(allJoues ? joues : joues.slice(0, PLIE)).map((m) => <MatchRow key={m.id} m={m} />)}</ul>
          {!allJoues && joues.length > PLIE && <button className="btn-ghost mt-3 w-full" onClick={() => setAllJoues(true)}>Voir les {joues.length} résultats</button>}</>}
      </section>
    </div>
  )
}
