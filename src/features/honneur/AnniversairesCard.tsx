import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Cake } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { listAnniversaires, type Anniv } from './api'
import { anniversairesProches } from './logic'

const quand = (n: number) => (n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : `dans ${n} jours`)

/** Accueil : anniversaires du jour et de la semaine. */
export function AnniversairesCard() {
  const { member } = useSession()
  const [list, setList] = useState<(Anniv & { dans: number })[]>([])
  useEffect(() => { if (member) listAnniversaires(member.team_id).then((l) => setList(anniversairesProches(l, new Date()))).catch(() => {}) }, [member])
  if (list.length === 0) return null
  const jourJ = list.some((a) => a.dans === 0)
  return (
    <section className={`card flex gap-4 ${jourJ ? 'ring-rose/40' : ''}`}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose/15 text-rose"><Cake size={20} /></span>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="eyebrow">Anniversaires</p>
        {list.map((a) => (
          <p key={a.member_id} className="text-[15px]">🎂 <b>{a.nom}</b> · {quand(a.dans)}</p>
        ))}
        {jourJ && <Link to="/messages/equipe" className="mt-1 inline-flex text-sm font-semibold text-rose hover:underline">Lui souhaiter dans le groupe →</Link>}
      </div>
    </section>
  )
}
