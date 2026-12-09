import { useCallback, useEffect, useState } from 'react'
import { useSession } from '../auth/AuthProvider'
import { can } from '../../lib/roles'
import { formatKickoff } from '../../lib/dates'
import { getCompetition, getClassement, listMatches, saveScore, type Competition, type Ligne, type Match, type Forfait } from './api'

const dateFr = (d: string) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d + 'T12:00:00'))

function ScoreForm({ m, onDone }: { m: Match; onDone: () => void }) {
  const [h, setH] = useState(m.home_score?.toString() ?? '')
  const [a, setA] = useState(m.away_score?.toString() ?? '')
  const [forfait, setForfait] = useState<Forfait>(m.forfait)
  const [error, setError] = useState<string | null>(null)
  const input = 'w-14 rounded-lg bg-white px-2 py-2 text-center text-navy'
  return (
    <div className="mt-2 space-y-2 rounded-lg bg-navy p-3">
      <div className="flex items-center justify-center gap-2">
        <input aria-label={`Buts ${m.home}`} inputMode="numeric" className={input} value={h} onChange={(e) => setH(e.target.value.replace(/\D/g, ''))} />
        <span>-</span>
        <input aria-label={`Buts ${m.away}`} inputMode="numeric" className={input} value={a} onChange={(e) => setA(e.target.value.replace(/\D/g, ''))} />
      </div>
      <select aria-label="Forfait" value={forfait ?? ''} onChange={(e) => {
        const f = (e.target.value || null) as Forfait
        setForfait(f)
        if (f === 'home') { setH('0'); setA('3') } else if (f === 'away') { setH('3'); setA('0') }
      }} className="w-full rounded-lg bg-white px-2 py-2 text-sm text-navy">
        <option value="">Pas de forfait</option>
        <option value="home">Forfait de {m.home}</option>
        <option value="away">Forfait de {m.away}</option>
      </select>
      {error && <p role="alert" className="text-sm text-rose">{error}</p>}
      <div className="flex gap-2">
        <button className="flex-1 rounded-lg bg-white/10 py-2 text-sm" onClick={async () => { await saveScore(m.id, null, null, null); onDone() }}>Effacer</button>
        <button className="flex-1 rounded-lg bg-rose py-2 text-sm font-semibold" onClick={async () => {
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
  const isCoach = !!member && can(member.role, 'gerer_evenements')

  const load = useCallback(async (c: Competition) => {
    const [t, m] = await Promise.all([getClassement(c.id), listMatches(c.id)])
    setTable(t); setMatches(m)
  }, [])

  useEffect(() => {
    if (!member) return
    getCompetition(member.team_id).then((c) => { setComp(c); if (c) load(c) })
  }, [member, load])

  if (comp === undefined) return <p className="text-white/60">Chargement…</p>
  if (comp === null) return <p>Le championnat n'est pas encore configuré.</p>

  const now = Date.now()
  const aVenir = matches.filter((m) => m.home_score === null && (!m.starts_at || new Date(m.starts_at).getTime() > now - 3 * 3600_000))
  const aSaisir = matches.filter((m) => m.home_score === null && !aVenir.includes(m))
  const joues = matches.filter((m) => m.home_score !== null).reverse()

  const MatchRow = ({ m }: { m: Match }) => (
    <li className="px-4 py-3 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="text-white/60">{m.starts_at ? formatKickoff(m.starts_at) : `J${m.journee}`}</span>
        {isCoach && (
          <button aria-label={`Saisir le score ${m.home} - ${m.away}`} className="text-xs text-rose" onClick={() => setEditing(editing === m.id ? null : m.id)}>
            {m.home_score === null ? 'Saisir' : 'Modifier'}
          </button>
        )}
      </div>
      <div className="mt-1 flex items-center justify-between gap-2">
        <span className={m.home === usName ? 'font-bold' : ''}>{m.home}</span>
        <span className="shrink-0 font-semibold">{m.home_score === null ? 'vs' : `${m.home_score} - ${m.away_score}`}</span>
        <span className={`text-right ${m.away === usName ? 'font-bold' : ''}`}>{m.away}</span>
      </div>
      {m.forfait && <p className="text-xs text-white/50">Forfait de {m.forfait === 'home' ? m.home : m.away}</p>}
      {editing === m.id && <ScoreForm m={m} onDone={() => { setEditing(null); load(comp) }} />}
    </li>
  )
  const usName = table.find((l) => l.is_us)?.name

  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <h2 className="text-xl font-bold">{comp.name}{comp.poule && ` · Poule ${comp.poule}`}</h2>
        <div className="overflow-x-auto rounded-xl bg-navy-light">
          <table className="w-full text-sm">
            <thead className="text-white/60">
              <tr><th className="px-2 py-2 text-left">#</th><th className="text-left">Équipe</th><th>Pts</th><th>J</th><th>G</th><th>N</th><th>P</th><th className="pr-2">Diff</th></tr>
            </thead>
            <tbody>
              {table.map((l) => (
                <tr key={l.team_id} data-us={l.is_us} className={`border-t border-white/10 text-center ${l.is_us ? 'bg-rose/25 font-bold' : ''}`}>
                  <td className="px-2 py-2 text-left">{l.rang}</td>
                  <td className="text-left">{l.name}{l.forfait_general && <span className="text-xs text-white/50"> (forfait général)</span>}</td>
                  <td className="font-bold">{l.pts}</td><td>{l.j}</td><td>{l.g}</td><td>{l.n}</td><td>{l.p}</td>
                  <td className="pr-2">{l.diff > 0 ? `+${l.diff}` : l.diff}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-white/50">
          {comp.base_date && `Base : classement FFF du ${dateFr(comp.base_date)}, puis scores saisis dans l'appli.`}{' '}
          {comp.fff_url && <a className="underline" href={comp.fff_url} target="_blank" rel="noreferrer">Voir sur le site de la FFF</a>}
        </p>
      </section>

      {aSaisir.length > 0 && isCoach && (
        <section><h3 className="mb-2 font-semibold text-rose">Scores à saisir</h3><ul className="divide-y divide-white/10 rounded-xl bg-navy-light">{aSaisir.map((m) => <MatchRow key={m.id} m={m} />)}</ul></section>
      )}
      <section><h3 className="mb-2 font-semibold">À venir</h3>
        {aVenir.length === 0 ? <p className="text-sm text-white/60">Aucun match prévu.</p> :
          <ul className="divide-y divide-white/10 rounded-xl bg-navy-light">{aVenir.map((m) => <MatchRow key={m.id} m={m} />)}</ul>}
      </section>
      <section><h3 className="mb-2 font-semibold">Résultats</h3>
        {joues.length === 0 ? <p className="text-sm text-white/60">Aucun résultat saisi depuis la base FFF.</p> :
          <ul className="divide-y divide-white/10 rounded-xl bg-navy-light">{joues.map((m) => <MatchRow key={m.id} m={m} />)}</ul>}
      </section>
    </div>
  )
}
