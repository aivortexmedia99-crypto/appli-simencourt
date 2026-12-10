import { useCallback, useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { Empty, PageHeader } from '../../ui/PageHeader'
import { listMembers } from '../members/api'
import { ajouterObjectif, listObjectifs, majObjectif, supprimerObjectif, type Objectif } from './api'

/** Objectifs perso : la joueuse se fixe des buts, le coach suit et commente. Privé (joueuse + staff). */
export function ObjectifsPage() {
  const { member } = useSession()
  const coach = member?.role === 'coach'
  const [joueuses, setJoueuses] = useState<{ id: string; display_name: string }[]>([])
  const [cible, setCible] = useState<string | null>(null)
  const [list, setList] = useState<Objectif[] | null>(null)
  const [texte, setTexte] = useState('')
  const [echeance, setEcheance] = useState('')
  const qui = coach ? cible : member?.id ?? null
  const load = useCallback(() => { if (qui) listObjectifs(qui).then(setList).catch(() => setList([])) }, [qui])
  useEffect(load, [load])
  useEffect(() => { if (member && coach) listMembers(member.team_id).then((l) => setJoueuses(l.filter((m) => m.role === 'joueuse'))).catch(() => {}) }, [member, coach])
  if (!member) return null

  return (
    <section className="space-y-5">
      <PageHeader title="Objectifs" kicker={coach ? 'Suivi des joueuses' : 'Mes objectifs perso'} back="/equipe" />
      {coach && (
        <label className="label">Joueuse
          <select className="input mt-1.5" value={cible ?? ''} onChange={(e) => { setCible(e.target.value || null); setList(null) }}>
            <option value="">Choisir…</option>{joueuses.map((j) => <option key={j.id} value={j.id}>{j.display_name}</option>)}
          </select>
        </label>
      )}
      {qui && (
        <>
          {list && list.length === 0 && <Empty>{coach ? 'Pas encore d’objectif.' : 'Fixe-toi un premier objectif : jongles, pied faible, assiduité…'}</Empty>}
          {list && list.length > 0 && (
            <ul className="space-y-3">
              {list.map((o) => (
                <li key={o.id} className={`card space-y-2 ${o.atteint ? 'ring-1 ring-inset ring-win/50' : ''}`}>
                  <div className="flex items-start gap-3">
                    <input type="checkbox" aria-label={`Atteint : ${o.texte}`} className="mt-1 h-5 w-5 shrink-0 accent-rose" checked={o.atteint} onChange={async (e) => { await majObjectif(o.id, { atteint: e.target.checked }); load() }} />
                    <span className="min-w-0 flex-1">
                      <span className={`block font-medium ${o.atteint ? 'text-mist line-through' : ''}`}>{o.texte}</span>
                      {o.echeance && <span className="block text-xs text-mist">{`Pour le ${o.echeance.split('-').reverse().join('/')}`}</span>}
                    </span>
                    <button aria-label={`Supprimer ${o.texte}`} className="rounded-full p-1.5 text-mist hover:text-white" onClick={async () => { await supprimerObjectif(o.id); load() }}><Trash2 size={16} /></button>
                  </div>
                  {coach
                    ? <label className="label">{`Mot du coach — ${o.texte}`}<input className="input mt-1" maxLength={300} defaultValue={o.commentaire_coach ?? ''} onBlur={async (e) => { const v = e.target.value.trim(); if (v !== (o.commentaire_coach ?? '')) await majObjectif(o.id, { commentaire_coach: v || null }) }} /></label>
                    : o.commentaire_coach && <p className="rounded-xl bg-white/[0.05] px-3 py-2 text-sm">{`💬 Coach : ${o.commentaire_coach}`}</p>}
                </li>
              ))}
            </ul>
          )}
          <div className="card space-y-3">
            <label className="label">Nouvel objectif<input className="input mt-1.5" maxLength={200} value={texte} onChange={(e) => setTexte(e.target.value)} placeholder="Ex. : réussir 20 jongles" /></label>
            <label className="label">Pour quand ? (facultatif)<input type="date" className="input mt-1.5" value={echeance} onChange={(e) => setEcheance(e.target.value)} /></label>
            <button className="btn-primary w-full" disabled={!texte.trim()} onClick={async () => { await ajouterObjectif(qui, texte.trim(), echeance || null); setTexte(''); setEcheance(''); load() }}>Ajouter</button>
          </div>
        </>
      )}
    </section>
  )
}
