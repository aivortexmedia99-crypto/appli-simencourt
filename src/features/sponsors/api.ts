import { supabase } from '../../lib/supabase'

export type Sponsor = { id: string; nom: string; url: string | null; logo_path: string | null; ordre: number }
const ok = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message) }

export const logoUrl = (path: string) => supabase.storage.from('sponsors').getPublicUrl(path).data.publicUrl

export async function listSponsors(teamId: string): Promise<Sponsor[]> {
  const { data } = await supabase.from('sponsors').select('id, nom, url, logo_path, ordre').eq('team_id', teamId).order('ordre').order('nom')
  return (data as Sponsor[]) ?? []
}
export async function addSponsor(teamId: string, s: { nom: string; url: string | null }, logo: File | null): Promise<void> {
  let logo_path: string | null = null
  if (logo) {
    const ext = logo.type === 'image/png' ? 'png' : logo.type === 'image/webp' ? 'webp' : 'jpg'
    logo_path = `${teamId}/${crypto.randomUUID()}.${ext}`
    ok(await supabase.storage.from('sponsors').upload(logo_path, logo, { contentType: logo.type, upsert: false }))
  }
  ok(await supabase.from('sponsors').insert({ team_id: teamId, ...s, logo_path }))
}
export async function deleteSponsor(s: Sponsor): Promise<void> {
  ok(await supabase.from('sponsors').delete().eq('id', s.id))
  if (s.logo_path) await supabase.storage.from('sponsors').remove([s.logo_path])
}
