import { supabase } from './supabase'

/** Clé de recherche d'un nom (joueuse ou club adverse) : sans accents ni casse. */
export const cle = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim()
export const urlVisuel = (path: string) => supabase.storage.from('visuels').getPublicUrl(path).data.publicUrl
export const nouveauNom = (ext: string) => `${crypto.randomUUID()}.${ext}`

/** Redimensionne une photo du téléphone (carrée pour un avatar) pour un envoi léger. */
export async function preparerImage(file: File, o: { max: number; carre?: boolean; type: 'image/jpeg' | 'image/png' }): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const cote = Math.min(bmp.width, bmp.height)
  const [sx, sy, sw, sh] = o.carre ? [(bmp.width - cote) / 2, (bmp.height - cote) / 2, cote, cote] : [0, 0, bmp.width, bmp.height]
  const r = Math.min(1, o.max / Math.max(sw, sh))
  const c = document.createElement('canvas'); c.width = Math.round(sw * r); c.height = Math.round(sh * r)
  c.getContext('2d')!.drawImage(bmp, sx, sy, sw, sh, 0, 0, c.width, c.height)
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('image'))), o.type, 0.85))
}
export async function envoyerVisuel(path: string, blob: Blob): Promise<void> {
  const { error } = await supabase.storage.from('visuels').upload(path, blob, { contentType: blob.type, upsert: false })
  if (error) throw new Error(error.message)
}
export async function supprimerVisuel(path: string): Promise<void> { await supabase.storage.from('visuels').remove([path]) }
export async function enregistrerMaPhoto(teamId: string, path: string | null): Promise<void> {
  const { error } = await supabase.rpc('ma_photo', { p_team: teamId, p_path: path })
  if (error) throw new Error(error.message)
}
