import { useCallback, useEffect, useState } from 'react'
import { Minus, Plus, Trophy, X } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { Empty, Loading, PageHeader } from '../../ui/PageHeader'
import { addDefi, classementPronos, deleteDefi, listDefis, scoresSaison, setValeur } from './api'
import { progression, TYPES, type Defi, type TypeDefi } from './defis'

/** Défis collectifs de la saison et classement des pronostiqueurs. */
export function DefisPage() {
  const { member } = useSession()
  const [defis, setDefis] = useState<Defi[] | null>(null)
  const [scores, setScores] = useState<{ nous: number; eux: number }[]>([])
  const [pronos, setPronos] = useState<{ nom: string; points: number; exacts: number; pronos: number }[]>([])
  const [f, setF] = useState({ titre: '', type: 'buts' as TypeDefi, objectif: '10' })
  const [err, setErr] = useState<string | null>(null)
  const coach = member?.role === 'coach'
  const load = useCallback(() => {
    if (!member) return
    listDefis(member.team_id).then(setDefis)
    scoresSaison(member.team_id).then(setScores).catch(() => {})
    classementPronos(member.team_id).then((x) => setPronos(x ?? [])).catch(() => {})
  }, [member])
  useEffect(load, [load])
  if (!member) return null
  if (!defis) return <Loading />
  return (
    <section className="space-y-6">
      <PageHeader title="Défis" kicker="Saison en cours" back="/equipe" />
      {defis.length === 0 && <Empty>Pas encore de défi.{coach ? ' Lance le premier ci-dessous.' : ''}</Empty>}
      {defis.map((d) => {
        const p = progression(d, scores)
        return (
          <article key={d.id} className="card space-y-3">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-lg font-semibold">{d.titre}</h3>
              {coach && <button aria-label={`Supprimer ${d.titre}`} className="rounded-full p-1 text-mist hover:text-white" onClick={async () => { if (window.confirm('Supprimer ce défi ?')) { await deleteDefi(d.id); load() } }}><X size={16} /></button>}
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-white/10"><div className={`h-full rounded-full transition-all duration-700 ${p.pct >= 100 ? 'bg-win' : 'bg-rose'}`} style={{ width: `${p.pct}%` }} /></div>
            <div className="flex items-center justify-between text-sm">
              <span className="num text-lg font-bold">{`${p.valeur} / ${d.objectif}`}</span>
              <span className="text-mist">{p.pct >= 100 ? '🎉 Défi réussi !' : `${p.pct} %`}</span>
            </div>
            {coach && d.type === 'manuel' && (
              <div className="flex gap-2">
                <button aria-label="Retirer 1" className="btn-ghost btn-sm" onClick={async () => { await setValeur(d.id, Math.max(0, d.valeur - 1)); load() }}><Minus size={15} /></button>
                <button aria-label="Ajouter 1" className="btn-ghost btn-sm" onClick={async () => { await setValeur(d.id, d.valeur + 1); load() }}><Plus size={15} /></button>
              </div>
            )}
          </article>
        )
      })}
      {coach && (
        <div className="card space-y-3">
          <p className="display text-xl">Nouveau défi</p>
          <label className="label">Défi<input className="input mt-1.5" maxLength={60} value={f.titre} onChange={(e) => setF({ ...f, titre: e.target.value })} placeholder="30 buts cette saison" /></label>
          <div className="grid grid-cols-[1fr_6rem] gap-2">
            <label className="label">Mesuré par<select className="input mt-1.5" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as TypeDefi })}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <label className="label">Objectif<input className="input mt-1.5" inputMode="numeric" value={f.objectif} onChange={(e) => setF({ ...f, objectif: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></label>
          </div>
          {err && <p role="alert" className="text-sm text-rose">{err}</p>}
          <button className="btn-primary w-full" onClick={async () => {
            const o = Number(f.objectif)
            if (!f.titre.trim() || !(o >= 1 && o <= 1000)) { setErr('Indique un défi et un objectif entre 1 et 1000'); return }
            try { await addDefi(member.team_id, { titre: f.titre.trim(), type: f.type, objectif: o }); setF({ ...f, titre: '' }); setErr(null); load() } catch { setErr("L'ajout a échoué, réessaie.") }
          }}>Lancer le défi</button>
        </div>
      )}
      <section>
        <h3 className="display mb-3 flex items-center gap-2 px-1 text-2xl"><Trophy size={22} className="text-rose" />Pronostiqueurs</h3>
        {pronos.length === 0 ? <Empty>Le classement démarre après le premier match pronostiqué.</Empty> : (
          <ol className="list-group">
            {pronos.map((p, i) => (
              <li key={p.nom} className="flex items-center gap-3 px-4 py-3">
                <span className="num w-6 text-lg font-bold text-mist">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate font-medium">{p.nom}</span>
                <span className="text-xs text-mist">{p.exacts} exact{p.exacts > 1 ? 's' : ''}</span>
                <span className="num text-lg font-bold">{`${p.points} pts`}</span>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-2 px-1 text-xs text-mist">Joueuses et supporters (via la page supporters) : 3 pts le score exact, 1 pt le bon résultat.</p>
      </section>
    </section>
  )
}
