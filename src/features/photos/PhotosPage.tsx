import { useCallback, useEffect, useState } from 'react'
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
      <h2 className="text-xl font-bold">Photos</h2>
      {canAdd && (
        <div className="space-y-2 rounded-xl bg-navy-light p-3">
          <label className="block text-sm">Album
            <select value={folder} onChange={(e) => setFolder(e.target.value)} className="mt-1 w-full rounded-lg bg-white px-3 py-2 text-navy">
              <option value="divers">Divers</option>
              {matches.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </label>
          <label className={`block rounded-lg bg-rose py-2 text-center font-semibold ${busy ? 'opacity-60' : ''}`}>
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
          <p className="text-xs text-white/50">Les photos sont réduites avant l'envoi et ne sont visibles que par les membres de l'équipe.</p>
          {msg && <p role="status" className="text-sm">{msg}</p>}
        </div>
      )}
      {albums === null ? <p className="text-white/60">Chargement…</p> : albums.length === 0 ? <p className="text-white/60">Aucune photo pour l'instant.</p> :
        albums.map((a) => (
          <div key={a.folder} className="space-y-2">
            <h3 className="font-semibold">{a.title}</h3>
            <div className="grid grid-cols-3 gap-1">
              {a.photos.map((p) => (
                <button key={p.path} onClick={() => setOpen(p)} className="aspect-square overflow-hidden rounded">
                  <img src={p.url} alt={`Photo ${a.title}`} loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        ))}
      {open && (
        <div role="dialog" className="fixed inset-0 z-20 flex flex-col bg-black/95 p-4" onClick={() => setOpen(null)}>
          <img src={open.url} alt="Photo en grand" className="m-auto max-h-[80dvh] max-w-full object-contain" />
          <div className="flex justify-center gap-4 pt-3" onClick={(e) => e.stopPropagation()}>
            <a href={open.url} download className="rounded-lg bg-white/10 px-4 py-2">Télécharger</a>
            {canAdd && <button className="rounded-lg bg-white/10 px-4 py-2" onClick={async () => {
              try { await api.deletePhoto(open.path); setOpen(null); reload() } catch { setMsg('Tu ne peux supprimer que tes propres photos.') }
            }}>Supprimer</button>}
            <button className="rounded-lg bg-white/10 px-4 py-2" onClick={() => setOpen(null)}>Fermer</button>
          </div>
        </div>
      )}
    </section>
  )
}
