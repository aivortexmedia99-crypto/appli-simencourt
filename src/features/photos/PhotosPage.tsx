import { createPortal } from 'react-dom'
import { useCallback, useEffect, useState } from 'react'
import { Image as ImageIcon } from 'lucide-react'
import { Empty, Loading, PageHeader } from '../../ui/PageHeader'
import { useSession } from '../auth/AuthProvider'
import * as api from './api'

export function PhotosPage() {
  const { member } = useSession()
  const [albums, setAlbums] = useState<api.Album[] | null>(null)
  const [matches, setMatches] = useState<{ id: string; label: string }[]>([])
  const [folder, setFolder] = useState('divers')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [open, setOpen] = useState<{ path: string; url: string } | null>(null)
  const canAdd = member?.role === 'coach' || member?.role === 'joueuse' || member?.role === 'arbitre'

  const reload = useCallback(async () => {
    if (!member) return
    const m = await api.listMatchesForAlbums(member.team_id)
    setMatches(m)
    setAlbums(await api.listAlbums(member.team_id, new Map(m.map((x) => [x.id, x.label]))))
  }, [member])
  useEffect(() => { reload() }, [reload])
  if (!member) return null

  return (
    <section className="space-y-4">
      <PageHeader title="Photos" kicker="Albums de l'équipe" back="/equipe" />
      {canAdd && (
        <div className="card space-y-3">
          <label className="label">Album
            <select value={folder} onChange={(e) => setFolder(e.target.value)} className="input mt-1.5">
              <option value="divers">Divers</option>
              {matches.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </label>
          <label className={`btn-primary w-full cursor-pointer ${busy ? 'opacity-60' : ''}`}>
            {busy ? 'Envoi en cours…' : '📷 Ajouter des photos'}
            <input type="file" accept="image/*" multiple className="sr-only" aria-label="Ajouter des photos" disabled={busy}
              onChange={async (e) => {
                const files = Array.from(e.target.files ?? [])
                if (!files.length) return
                setBusy(true); setMsg(null)
                try { const n = await api.uploadPhotos(member.team_id, folder, files); setMsg(`${n} photo${n > 1 ? 's' : ''} ajoutée${n > 1 ? 's' : ''}`) }
                catch { setMsg("L'envoi a échoué, réessaie.") }
                finally { setBusy(false); e.target.value = ''; reload() }
              }} />
          </label>
          <p className="text-xs text-mist">Les photos sont réduites avant l'envoi et ne sont visibles que par les membres de l'équipe.</p>
          {msg && <p role="status" className="text-sm">{msg}</p>}
        </div>
      )}
      {albums === null ? <Loading /> : albums.length === 0 ? <Empty icon={<ImageIcon size={28} />}>Aucune photo pour l'instant.</Empty> :
        albums.map((a) => (
          <div key={a.folder} className="space-y-3 pt-2">
            <h3 className="display px-1 text-xl">{a.title}</h3>
            <div className="grid grid-cols-3 gap-1.5 overflow-hidden rounded-3xl">
              {a.photos.map((p) => (
                <button key={p.path} onClick={() => setOpen(p)} className="aspect-square overflow-hidden bg-white/[0.05] transition-all duration-200 hover:opacity-85">
                  <img src={p.url} alt={`Photo ${a.title}`} loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        ))}
      {open && createPortal(
        <div role="dialog" className="fixed inset-0 z-50 flex flex-col bg-ink/95 p-4 backdrop-blur" onClick={() => setOpen(null)}>
          <img src={open.url} alt="Photo en grand" className="m-auto max-h-[80dvh] max-w-full object-contain" />
          <div className="flex justify-center gap-4 pt-3" onClick={(e) => e.stopPropagation()}>
            <a href={open.url} download className="btn-ghost btn-sm">Télécharger</a>
            {canAdd && <button className="btn-ghost btn-sm" onClick={async () => {
              try { await api.deletePhoto(open.path); setOpen(null); reload() } catch { setMsg('Tu ne peux supprimer que tes propres photos.') }
            }}>Supprimer</button>}
            <button className="btn-ghost btn-sm" onClick={() => setOpen(null)}>Fermer</button>
          </div>
        </div>,
        document.body,
      )}
    </section>
  )
}
