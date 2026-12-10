import { useEffect, useState } from 'react'
import { Copy, Share2 } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { Initials, Loading, PageHeader } from '../../ui/PageHeader'
import { listMembers } from '../members/api'
import { getLienPage, marraines, monParrainage } from './api'

/** Chaque joueuse a son lien « Viens essayer » ; ses recrues comptent pour son badge de marraine. */
export function ParrainagePage() {
  const { member } = useSession()
  const [slug, setSlug] = useState<string | null | undefined>(undefined)
  const [moi, setMoi] = useState({ accueillies: 0, en_attente: 0 })
  const [top, setTop] = useState<{ nom: string; n: number }[]>([])
  const [copie, setCopie] = useState(false)
  useEffect(() => {
    if (!member) return
    getLienPage(member.team_id).then(setSlug).catch(() => setSlug(null))
    monParrainage(member.team_id).then(setMoi).catch(() => {})
    Promise.all([marraines(member.team_id), listMembers(member.team_id)]).then(([m, l]) => {
      const noms = new Map(l.map((x) => [x.id, x.display_name]))
      setTop(m.filter((x) => noms.has(x.member_id)).map((x) => ({ nom: noms.get(x.member_id)!, n: x.n })).sort((a, b) => b.n - a.n))
    }).catch(() => {})
  }, [member])
  if (!member) return null
  if (slug === undefined) return <Loading />
  const lien = slug ? `${window.location.origin}/club/${slug}?marraine=${member.id}#viens-essayer` : null
  const texte = `Viens essayer le foot avec nous au Simencourt Féminin FC ! Débutante ou confirmée, tout le monde est bienvenue 💜 ${lien}`

  return (
    <section className="space-y-5">
      <PageHeader title="Parrainage" kicker="Fais venir une copine" back="/equipe" />
      <div className="pitch rounded-[2rem] p-6 text-center ring-1 ring-inset ring-line">
        <p className="text-5xl" aria-hidden>🤝</p>
        <p className="display mt-2 text-4xl">{`${moi.accueillies} recrue${moi.accueillies > 1 ? 's' : ''}`}</p>
        {moi.en_attente > 0 && <p className="mt-1 text-sm text-white/85">{`${moi.en_attente} demande${moi.en_attente > 1 ? 's' : ''} en attente de réponse du coach`}</p>}
        {moi.accueillies > 0 && <p className="chip mx-auto mt-3 w-fit">🏅 Marraine du club</p>}
      </div>
      {lien ? (
        <div className="card space-y-3">
          <p className="font-semibold">Ton lien personnel</p>
          <input readOnly aria-label="Ton lien" className="input text-sm" value={lien} onFocus={(e) => e.target.select()} />
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-ghost" onClick={async () => { try { await navigator.clipboard.writeText(lien); setCopie(true) } catch { /* rien */ } }}><Copy size={17} />{copie ? 'Copié !' : 'Copier'}</button>
            <button className="btn-primary" onClick={async () => {
              if (navigator.share) { try { await navigator.share({ text: texte }) } catch { /* annulé */ } }
              else window.open(`https://wa.me/?text=${encodeURIComponent(texte)}`, '_blank', 'noopener')
            }}><Share2 size={17} />Partager</button>
          </div>
          <p className="text-xs text-mist">Ta copine remplit « Viens essayer » sur la page du club. Tu es prévenue, et elle compte pour toi quand le coach l’a accueillie.</p>
        </div>
      ) : <p className="card text-sm text-white/85">La page supporters du club est fermée : le coach doit l’ouvrir (onglet Équipe) pour que le parrainage marche.</p>}
      {top.length > 0 && (
        <div>
          <h3 className="eyebrow mb-2 px-1">Les marraines</h3>
          <ol className="list-group">
            {top.map((m, i) => (
              <li key={m.nom} className="flex items-center gap-3 px-5 py-3">
                <span className="num w-5 text-mist">{i + 1}</span><Initials name={m.nom} />
                <span className="min-w-0 flex-1 truncate font-medium">{m.nom}</span>
                <span className="num font-bold text-rose">{m.n}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  )
}
