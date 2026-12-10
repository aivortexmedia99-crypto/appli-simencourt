import { dessinerAfficheCompo, partagerCanvas } from '../../lib/affiches'
import { listSponsors, logoUrl } from '../sponsors/api'

/** Affiche de la compo (format story, aux couleurs du club) partagée ou téléchargée. */
export async function shareCompoImage(o: {
  formation: string; placements: Record<string, string>; names: Map<string, string>; title: string
  opponent: string | null; is_home: boolean | null; starts_at: string; remplacantes: string[]; teamId: string
}): Promise<void> {
  const logos = (await listSponsors(o.teamId).catch(() => [])).filter((s) => s.logo_path).map((s) => logoUrl(s.logo_path!))
  const c = await dessinerAfficheCompo(o, logos)
  await partagerCanvas(c, 'compo-simencourt.png', o.title)
}
