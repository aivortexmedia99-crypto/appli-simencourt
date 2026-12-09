import { supabase } from '../../lib/supabase'
import { compressImage } from '../../lib/image'

export type Album = { folder: string; title: string; photos: { path: string; url: string }[] }
const BUCKET = 'photos'

export async function listMatchesForAlbums(teamId: string): Promise<{ id: string; label: string }[]> {
  const { data } = await supabase.from('events').select('id, opponent, starts_at').eq('team_id', teamId).eq('kind', 'match').order('starts_at', { ascending: false }).limit(40)
  return (data ?? []).map((e) => ({ id: e.id, label: `vs ${e.opponent ?? '?'} · ${new Date(e.starts_at).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}` }))
}

export async function listAlbums(teamId: string, titles: Map<string, string>): Promise<Album[]> {
  const { data: folders } = await supabase.storage.from(BUCKET).list(teamId, { limit: 100 })
  const albums = await Promise.all((folders ?? []).filter((f) => !f.id).map(async (f) => {
    const { data: files } = await supabase.storage.from(BUCKET).list(`${teamId}/${f.name}`, { limit: 200, sortBy: { column: 'created_at', order: 'desc' } })
    const paths = (files ?? []).filter((x) => x.id).map((x) => `${teamId}/${f.name}/${x.name}`)
    const { data: signed } = paths.length ? await supabase.storage.from(BUCKET).createSignedUrls(paths, 3600) : { data: [] }
    return { folder: f.name, title: titles.get(f.name) ?? 'Divers', photos: (signed ?? []).filter((s) => s.signedUrl).map((s) => ({ path: s.path!, url: s.signedUrl as string })) }
  }))
  return albums.filter((a) => a.photos.length > 0)
}

export async function uploadPhotos(teamId: string, folder: string, files: File[]): Promise<number> {
  let n = 0
  for (const f of files.slice(0, 20)) {
    const blob = await compressImage(f)
    const { error } = await supabase.storage.from(BUCKET).upload(`${teamId}/${folder}/${crypto.randomUUID()}.jpg`, blob, { contentType: 'image/jpeg' })
    if (!error) n++
  }
  return n
}
export async function deletePhoto(path: string): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).remove([path])
  if (error) throw new Error(error.message)
}
