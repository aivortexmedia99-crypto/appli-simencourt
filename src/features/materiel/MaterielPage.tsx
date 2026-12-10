import { useCallback, useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { Empty, Loading, PageHeader } from '../../ui/PageHeader'
import { listMembers, type Membre } from '../members/api'
import { addMateriel, deleteMateriel, listMateriel, preter, type Categorie, type Materiel } from './api'

const CATS: [Categorie, string, string][] = [['maillots', 'Maillots', '👕'], ['chasubles', 'Chasubles', '🟧'], ['ballons', 'Ballons', '⚽'], ['soins', 'Soins', '🩹'], ['autre', 'Autre', '📦']]
const emoji = (c: Categorie) => CATS.find((x) => x[0] === c)?.[2] ?? '📦'
const jm = (d: string) => d.split('-').reverse().slice(0, 2).join('/')

/** Qui a quel matériel du club. Tout le monde voit, le coach prête et récupère. */
export function MaterielPage() {
  const { member } = useSession()
  const [list, setList] = useState<Materiel[] | null>(null)
  const [gens, setGens] = useState<Membre[]>([])
  const [nom, setNom] = useState('')
  const [cat, setCat] = useState<Categorie>('maillots')
  const isCoach = member?.role === 'coach'
  const load = useCallback(() => { if (member) listMateriel(member.team_id).then(setList) }, [member])
  useEffect(() => { load(); if (member) listMembers(member.team_id).then(setGens).catch(() => {}) }, [load, member])
  if (!member) return null
  if (!list) return <Loading />
  const nomDe = (id: string | null) => gens.find((g) => g.id === id)?.display_name ?? '—'

  const ligne = (m: Materiel) => (
    <li key={m.id} className="flex items-center gap-3 px-4 py-3">
      <span className="text-2xl" aria-hidden>{emoji(m.categorie)}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium leading-snug">{m.nom}</span>
        {isCoach ? (
          <select aria-label={`Qui a : ${m.nom}`} value={m.detenteur ?? ''} className="mt-1 max-w-full rounded-lg bg-white/[0.07] py-1 pl-2 pr-1 text-xs font-semibold ring-1 ring-inset ring-line outline-none focus:ring-rose"
            onChange={async (e) => { await preter(m.id, e.target.value || null); load() }}>
            <option value="">Au club</option>
            {gens.map((g) => <option key={g.id} value={g.id}>{g.display_name}</option>)}
          </select>
        ) : <span className="block text-xs text-mist">{m.detenteur ? `${nomDe(m.detenteur)} · depuis le ${jm(m.depuis)}` : 'Au club'}</span>}
      </span>
      {isCoach && m.detenteur && <span className="shrink-0 text-xs text-mist">depuis {jm(m.depuis)}</span>}
      {isCoach && (
        <button aria-label={`Supprimer ${m.nom}`} className="shrink-0 rounded-full p-1.5 text-mist hover:bg-white/10 hover:text-white"
          onClick={async () => { if (window.confirm(`Supprimer « ${m.nom} » ?`)) { await deleteMateriel(m.id); load() } }}><X size={16} /></button>
      )}
    </li>
  )
  const chezMoi = list.filter((m) => m.detenteur === member.id)
  const pretes = list.filter((m) => m.detenteur && m.detenteur !== member.id)
  const auClub = list.filter((m) => !m.detenteur)
  const bloc = (titre: string, items: Materiel[]) => items.length > 0 && (
    <div><h3 className="eyebrow mb-2 px-1">{titre}</h3><ul className="list-group">{items.map(ligne)}</ul></div>
  )

  return (
    <section className="space-y-5">
      <PageHeader title="Matériel" kicker={`${list.length} objets`} back="/equipe" />
      {chezMoi.length > 0 && (
        <div className="card !p-0 ring-rose/40">
          <h3 className="display px-5 pt-4 text-xl">Chez toi</h3>
          <ul>{chezMoi.map(ligne)}</ul>
          <p className="px-5 pb-4 text-xs text-mist">Pense à le ramener au prochain match ou entraînement.</p>
        </div>
      )}
      {list.length === 0 && <Empty>Aucun matériel enregistré.</Empty>}
      {bloc('Prêté', pretes)}
      {bloc('Au club', auClub)}
      {isCoach && (
        <div className="card space-y-3">
          <p className="display text-xl">Ajouter du matériel</p>
          <label className="label">Nom du matériel<input className="input mt-1.5" maxLength={60} value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Jeu de maillots extérieur, sac de ballons…" /></label>
          <label className="label">Type
            <select className="input mt-1.5" value={cat} onChange={(e) => setCat(e.target.value as Categorie)}>
              {CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <button className="btn-primary w-full" disabled={!nom.trim()} onClick={async () => { await addMateriel({ team_id: member.team_id, nom: nom.trim(), categorie: cat }); setNom(''); load() }}>Ajouter</button>
        </div>
      )}
    </section>
  )
}
