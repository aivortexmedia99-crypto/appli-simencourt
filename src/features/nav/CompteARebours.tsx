import { useEffect, useState } from 'react'

export function decompte(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000))
  return { j: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 }
}

const deux = (n: number) => String(n).padStart(2, '0')

/** Compte à rebours jusqu'au coup d'envoi (à la seconde le dernier jour). */
export function CompteARebours({ startsAt }: { startsAt: string }) {
  const cible = new Date(startsAt).getTime()
  const [now, setNow] = useState(Date.now())
  const reste = cible - now
  const d = decompte(reste)
  const parSeconde = reste < 86400000
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), parSeconde ? 1000 : 30000)
    return () => clearInterval(t)
  }, [parSeconde])
  if (reste <= 0) return null
  const cases: [string, string][] = parSeconde ? [[deux(d.h), 'h'], [deux(d.m), 'min'], [deux(d.s), 's']] : [[String(d.j), d.j > 1 ? 'jours' : 'jour'], [deux(d.h), 'h'], [deux(d.m), 'min']]
  return (
    <div role="timer" aria-label={`Coup d’envoi dans ${d.j} jour${d.j > 1 ? 's' : ''} ${d.h} h ${d.m} min`} className="grid grid-cols-3 gap-2">
      {cases.map(([v, l]) => (
        <div key={l} className="rounded-2xl bg-ink/50 py-2.5 text-center ring-1 ring-inset ring-line">
          <span className="num block text-3xl font-bold leading-none tabular-nums">{v}</span>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-mist">{l}</span>
        </div>
      ))}
    </div>
  )
}
