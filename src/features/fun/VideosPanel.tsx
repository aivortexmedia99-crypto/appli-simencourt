import { useCallback, useEffect, useState } from 'react'
import { Clapperboard, ExternalLink, X } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { addVideo, deleteVideo, listVideos, type Video } from './api'

export const plateforme = (url: string) => /youtu/.test(url) ? 'YouTube' : /tiktok/.test(url) ? 'TikTok' : /instagram/.test(url) ? 'Instagram' : /facebook|fb\.watch/.test(url) ? 'Facebook' : 'Vidéo'

/** Temps forts du match : liens vers les vidéos (buts, résumé…). */
export function VideosPanel({ eventId }: { eventId: string }) {
  const { member } = useSession()
  const [list, setList] = useState<Video[]>([])
  const [titre, setTitre] = useState('')
  const [url, setUrl] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const load = useCallback(() => { listVideos(eventId).then(setList).catch(() => {}) }, [eventId])
  useEffect(load, [load])
  if (!member) return null
  return (
    <section className="card space-y-3">
      <p className="display flex items-center gap-2 text-xl"><Clapperboard size={20} className="text-rose" />Temps forts</p>
      {list.length > 0 && (
        <ul className="space-y-2">
          {list.map((v) => (
            <li key={v.id} className="flex items-center gap-2">
              <a href={v.url} target="_blank" rel="noopener noreferrer" className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl bg-ink/40 px-4 py-3 ring-1 ring-inset ring-line hover:bg-white/[0.07]">
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{v.titre}</span><span className="text-xs text-mist">{plateforme(v.url)}</span></span>
                <ExternalLink size={16} className="shrink-0 text-mist" />
              </a>
              {(member.role === 'coach' || v.author_member_id === member.id) && (
                <button aria-label={`Retirer ${v.titre}`} className="shrink-0 rounded-full p-1.5 text-mist hover:bg-white/10 hover:text-white" onClick={async () => { await deleteVideo(v.id); load() }}><X size={16} /></button>
              )}
            </li>
          ))}
        </ul>
      )}
      <label className="label">Titre de la vidéo<input className="input mt-1" maxLength={80} value={titre} onChange={(e) => setTitre(e.target.value)} placeholder="Le but de Léa, résumé…" /></label>
      <label className="label">Lien (YouTube, TikTok, Instagram…)<input className="input mt-1" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} /></label>
      {err && <p role="alert" className="text-sm text-rose">{err}</p>}
      <button className="btn-ghost w-full" onClick={async () => {
        const u = url.trim()
        if (!titre.trim() || !/^https:\/\/\S{4,}$/.test(u) || u.length > 400) { setErr('Indique un titre et un lien qui commence par https://'); return }
        try { await addVideo(eventId, titre.trim(), u); setTitre(''); setUrl(''); setErr(null); load() } catch { setErr("L'ajout a échoué, réessaie.") }
      }}>Ajouter la vidéo</button>
    </section>
  )
}
