import { useCallback, useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { Empty, Initials, Loading, PageHeader } from '../../ui/PageHeader'
import { addSponsor, deleteSponsor, listSponsors, logoUrl, type Sponsor } from './api'

/** Partenaires du club : affichés sur la page supporters et en bas des affiches. */
export function SponsorsPage() {
  const { member } = useSession()
  const [list, setList] = useState<Sponsor[] | null>(null)
  const [nom, setNom] = useState('')
  const [url, setUrl] = useState('')
  const [logo, setLogo] = useState<File | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const isCoach = member?.role === 'coach'
  const load = useCallback(() => { if (member && isCoach) listSponsors(member.team_id).then(setList) }, [member, isCoach])
  useEffect(load, [load])
  if (!member) return null
  if (!isCoach) return <><PageHeader title="Sponsors" back="/equipe" /><Empty>Réservé aux coachs et dirigeants.</Empty></>
  if (!list) return <Loading />

  return (
    <section className="space-y-5">
      <PageHeader title="Sponsors" kicker={`${list.length} partenaire${list.length > 1 ? 's' : ''}`} back="/equipe" />
      {list.length === 0 ? <Empty>Aucun sponsor pour l'instant.</Empty> : (
        <ul className="list-group">
          {list.map((s) => (
            <li key={s.id} className="flex items-center gap-3 px-4 py-3">
              {s.logo_path
                ? <img src={logoUrl(s.logo_path)} alt="" className="h-12 w-12 shrink-0 rounded-xl bg-white object-contain p-1" />
                : <Initials name={s.nom} size={48} />}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{s.nom}</span>
                {s.url && <span className="block truncate text-xs text-mist">{s.url.replace(/^https:\/\//, '')}</span>}
              </span>
              <button aria-label={`Retirer ${s.nom}`} className="shrink-0 rounded-full p-1.5 text-mist hover:bg-white/10 hover:text-white"
                onClick={async () => { if (window.confirm(`Retirer ${s.nom} des sponsors ?`)) { await deleteSponsor(s); load() } }}><X size={16} /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="card space-y-3">
        <p className="display text-xl">Nouveau sponsor</p>
        <label className="label">Nom<input className="input mt-1.5" maxLength={60} value={nom} onChange={(e) => setNom(e.target.value)} /></label>
        <label className="label">Site web (facultatif)<input className="input mt-1.5" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="boulangerie-dupont.fr" /></label>
        <label className="label">Logo
          <input type="file" accept="image/png,image/jpeg,image/webp" className="mt-1.5 block w-full text-sm text-mist file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-4 file:py-2 file:font-semibold file:text-white"
            onChange={(e) => setLogo(e.target.files?.[0] ?? null)} />
        </label>
        <p className="text-xs text-mist">PNG ou JPG, 1 Mo maximum. Un fond transparent rend mieux sur les affiches.</p>
        {err && <p role="alert" className="text-sm text-rose">{err}</p>}
        <button className="btn-primary w-full" disabled={busy} onClick={async () => {
          const site = url.trim() ? 'https://' + url.trim().replace(/^https?:\/\//, '') : null
          if (!nom.trim()) { setErr('Indique le nom du sponsor'); return }
          if (site && !/^https:\/\/[^\s]{3,200}$/.test(site)) { setErr('Adresse du site invalide'); return }
          if (logo && logo.size > 1048576) { setErr('Logo trop lourd (1 Mo maximum)'); return }
          setBusy(true)
          try { await addSponsor(member.team_id, { nom: nom.trim(), url: site }, logo); setNom(''); setUrl(''); setLogo(null); setErr(null); load() }
          catch { setErr("L'ajout a échoué, réessaie.") } finally { setBusy(false) }
        }}>Ajouter le sponsor</button>
      </div>
      <p className="px-1 text-xs text-mist">Les sponsors apparaissent sur la page supporters et en bas des affiches de match et de résultat.</p>
    </section>
  )
}
