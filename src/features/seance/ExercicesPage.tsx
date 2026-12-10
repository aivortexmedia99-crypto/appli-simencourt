import { useCallback, useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { Empty, Loading, PageHeader } from '../../ui/PageHeader'
import { addExercices, CATEGORIES, catLabel, deleteExercice, EXERCICES_BASE, listExercices, type Categorie, type Exercice } from './api'

/** Bibliothèque d'exercices du coach, pour composer les séances. */
export function ExercicesPage() {
  const { member } = useSession()
  const [list, setList] = useState<Exercice[] | null>(null)
  const [f, setF] = useState({ titre: '', categorie: 'technique' as Categorie, duree: '15', description: '', materiel: '' })
  const [err, setErr] = useState<string | null>(null)
  const coach = member?.role === 'coach'
  const load = useCallback(() => { if (member && coach) listExercices(member.team_id).then(setList) }, [member, coach])
  useEffect(load, [load])
  if (!member) return null
  if (!coach) return <><PageHeader title="Exercices" back="/equipe" /><Empty>Réservé aux coachs et dirigeants.</Empty></>
  if (!list) return <Loading />
  return (
    <section className="space-y-5">
      <PageHeader title="Exercices" kicker={`${list.length} dans la bibliothèque`} back="/equipe" />
      {list.length === 0 && (
        <div className="card space-y-3 text-center">
          <p className="text-sm text-white/85">Ta bibliothèque est vide. Démarre avec 9 exercices classiques, modifiables ensuite.</p>
          <button className="btn-primary w-full" onClick={async () => { await addExercices(member.team_id, EXERCICES_BASE); load() }}>Ajouter les exercices de base</button>
        </div>
      )}
      {CATEGORIES.map(([c, l]) => {
        const ex = list.filter((e) => e.categorie === c)
        if (!ex.length) return null
        return (
          <div key={c}>
            <h3 className="eyebrow mb-2 px-1">{l}</h3>
            <ul className="list-group">
              {ex.map((e) => (
                <li key={e.id} className="flex items-start gap-3 px-4 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{e.titre}</span>
                    <span className="block text-xs text-mist">{e.duree_min} min{e.materiel ? ` · ${e.materiel}` : ''}</span>
                    {e.description && <span className="mt-1 block text-sm text-white/80">{e.description}</span>}
                  </span>
                  <button aria-label={`Supprimer ${e.titre}`} className="shrink-0 rounded-full p-1.5 text-mist hover:bg-white/10 hover:text-white"
                    onClick={async () => { if (window.confirm(`Supprimer « ${e.titre} » ?`)) { await deleteExercice(e.id); load() } }}><X size={16} /></button>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
      <div className="card space-y-3">
        <p className="display text-xl">Nouvel exercice</p>
        <label className="label">Titre<input className="input mt-1.5" maxLength={60} value={f.titre} onChange={(e) => setF({ ...f, titre: e.target.value })} /></label>
        <div className="grid grid-cols-[1fr_7rem] gap-2">
          <label className="label">Type<select className="input mt-1.5" value={f.categorie} onChange={(e) => setF({ ...f, categorie: e.target.value as Categorie })}>
            {CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label className="label">Durée (min)<input className="input mt-1.5" inputMode="numeric" value={f.duree} onChange={(e) => setF({ ...f, duree: e.target.value.replace(/\D/g, '').slice(0, 3) })} /></label>
        </div>
        <label className="label">Consignes (facultatif)<textarea className="input mt-1.5 resize-y" rows={3} maxLength={1500} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
        <label className="label">Matériel (facultatif)<input className="input mt-1.5" maxLength={200} value={f.materiel} onChange={(e) => setF({ ...f, materiel: e.target.value })} /></label>
        {err && <p role="alert" className="text-sm text-rose">{err}</p>}
        <button className="btn-primary w-full" onClick={async () => {
          const d = Number(f.duree)
          if (!f.titre.trim() || !(d >= 1 && d <= 120)) { setErr('Indique un titre et une durée entre 1 et 120 minutes'); return }
          try {
            await addExercices(member.team_id, [{ titre: f.titre.trim(), categorie: f.categorie, duree_min: d, description: f.description.trim() || null, materiel: f.materiel.trim() || null }])
            setF({ ...f, titre: '', description: '', materiel: '' }); setErr(null); load()
          } catch { setErr("L'ajout a échoué, réessaie.") }
        }}>Ajouter l’exercice</button>
      </div>
      <p className="px-1 text-xs text-mist">Les exercices se choisissent ensuite dans chaque entraînement (« Séance »). Type : {catLabel('jeu')}, {catLabel('tactique')}…</p>
    </section>
  )
}
