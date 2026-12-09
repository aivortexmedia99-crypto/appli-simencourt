import { useState } from 'react'
import { ImageDown } from 'lucide-react'
import type { Event } from '../calendar/api'
import type { Action } from '../match/logic'
import { dessinerAfficheMatch, dessinerAfficheResultat, partagerCanvas, resumeButs } from '../../lib/affiches'
import { resultats } from '../vote/api'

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
      const c = await dessinerAfficheMatch(event)
      await partagerCanvas(c, 'affiche-match.png', `Simencourt vs ${event.opponent ?? ''}`)
    })}><ImageDown size={18} />Affiche du match</button>
  )
}

/** Image du résultat : score, buteuses, joueuse du match. */
export function AfficheResultatButton({ event, actions, names }: { event: Pick<Event, 'id' | 'opponent' | 'is_home' | 'starts_at'>; actions: Action[]; names: Map<string, string> }) {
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
      })
      await partagerCanvas(c, 'resultat.png', `Résultat Simencourt vs ${event.opponent ?? ''}`)
    })}><ImageDown size={18} />Affiche du résultat</button>
  )
}
