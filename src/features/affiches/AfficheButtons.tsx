import { useEffect, useState } from 'react'
import { ImageDown } from 'lucide-react'
import type { Event } from '../calendar/api'
import type { Action } from '../match/logic'
import { dessinerAfficheMatch, dessinerAfficheMvp, dessinerAfficheResultat, partagerCanvas, resumeButs } from '../../lib/affiches'
import { listFiches } from '../fiche/api'
import { listSponsors, logoUrl } from '../sponsors/api'
import { resultats, type Resultat } from '../vote/api'

/** Logos des sponsors pour le bas des affiches (aucun si la liste ne se charge pas). */
async function logosSponsors(teamId: string): Promise<string[]> {
  const l = await listSponsors(teamId).catch(() => [])
  return l.filter((s) => s.logo_path).map((s) => logoUrl(s.logo_path!))
}

function useBusy() {
  const [busy, setBusy] = useState(false)
  const run = async (f: () => Promise<void>) => { setBusy(true); try { await f() } catch { /* partage annulé */ } finally { setBusy(false) } }
  return [busy, run] as const
}

/** Image « jour de match » aux couleurs du club, pour les stories. */
export function AfficheMatchButton({ event }: { event: Event }) {
  const [busy, run] = useBusy()
  return (
    <button className="btn-ghost w-full" disabled={busy} onClick={() => run(async () => {
      const c = await dessinerAfficheMatch(event, await logosSponsors(event.team_id))
      await partagerCanvas(c, 'affiche-match.png', `Simencourt vs ${event.opponent ?? ''}`)
    })}><ImageDown size={18} />Affiche du match</button>
  )
}

/** Image du résultat : score, buteuses, joueuse du match. */
export function AfficheResultatButton({ event, actions, names }: { event: Pick<Event, 'id' | 'team_id' | 'opponent' | 'is_home' | 'starts_at'>; actions: Action[]; names: Map<string, string> }) {
  const [busy, run] = useBusy()
  return (
    <button className="btn-primary w-full" disabled={busy} onClick={() => run(async () => {
      const votes = await resultats(event.id).catch(() => [])
      const c = await dessinerAfficheResultat({
        opponent: event.opponent ?? 'Adversaire', is_home: event.is_home,
        nous: actions.filter((a) => a.side === 'nous' && a.kind === 'but').length,
        eux: actions.filter((a) => a.side === 'adverse' && a.kind === 'but').length,
        buteuses: resumeButs(actions, names), mvp: votes[0]?.display_name ?? null,
        date: new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long' }).format(new Date(event.starts_at)).toUpperCase(),
      }, await logosSponsors(event.team_id))
      await partagerCanvas(c, 'resultat.png', `Résultat Simencourt vs ${event.opponent ?? ''}`)
    })}><ImageDown size={18} />Affiche du résultat</button>
  )
}

/** Affiche « joueuse de la semaine » : la joueuse élue par l'équipe, avec ses stats du match. */
export function AfficheMvpButton({ event, actions }: { event: Pick<Event, 'id' | 'team_id' | 'opponent'>; actions: Action[] }) {
  const [busy, run] = useBusy()
  const [mvp, setMvp] = useState<Resultat | null>(null)
  useEffect(() => { resultats(event.id).then((r) => setMvp(r[0]?.votes ? r[0] : null)).catch(() => {}) }, [event.id])
  if (!mvp) return null
  return (
    <button className="btn-ghost w-full" disabled={busy} onClick={() => run(async () => {
      const [fiches, logos] = await Promise.all([listFiches().catch(() => new Map()), logosSponsors(event.team_id)])
      const f = fiches.get(mvp.member_id)
      const nous = actions.filter((a) => a.side === 'nous' && a.kind === 'but')
      const c = await dessinerAfficheMvp({
        nom: mvp.display_name, numero: f?.numero ?? null, poste: f?.poste ?? null,
        buts: nous.filter((a) => a.member_id === mvp.member_id).length, passes: nous.filter((a) => a.assist_member_id === mvp.member_id).length,
        votes: mvp.votes, opponent: event.opponent,
      }, logos)
      await partagerCanvas(c, 'joueuse-de-la-semaine.png', `Joueuse de la semaine : ${mvp.display_name}`)
    })}><ImageDown size={18} />Affiche joueuse de la semaine</button>
  )
}
