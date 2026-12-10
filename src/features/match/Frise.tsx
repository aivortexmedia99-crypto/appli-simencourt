import type { Action } from './logic'

const ICONE = { but: '⚽', jaune: '🟨', rouge: '🟥', changement: '🔁' } as const
export function positionsFrise(actions: Action[], duree: number) {
  return actions.map((a) => ({ a, pct: Math.min(100, Math.max(0, Math.round((100 * a.minute) / duree))) }))
}

/** Résumé visuel : frise du match avec Simencourt au-dessus, l'adversaire en dessous. */
export function Frise({ actions, duree, nom, adversaire }: { actions: Action[]; duree: number; nom: (id: string) => string; adversaire: string }) {
  const p = positionsFrise([...actions].sort((x, y) => x.minute - y.minute), duree)
  const quoi = (a: Action) => a.kind === 'but' ? 'but' : a.kind === 'jaune' ? 'carton jaune' : a.kind === 'rouge' ? 'carton rouge' : 'changement'
  const qui = (a: Action) => a.side === 'nous' ? (a.member_id ? nom(a.member_id) : 'Simencourt') : adversaire
  const resume = 'Frise du match : ' + (p.length ? p.map(({ a }) => `${a.minute}e ${quoi(a)} de ${qui(a)}`).join(', ') : 'aucune action')
  const rangee = (side: 'nous' | 'adverse') => (
    <div className="relative h-9">
      {p.filter(({ a }) => a.side === side).map(({ a, pct }) => (
        <span key={a.id} className="absolute -translate-x-1/2 text-center" style={{ left: `${pct}%`, top: side === 'nous' ? 0 : 4 }}>
          <span className={`block leading-none ${a.kind === 'but' ? 'text-xl' : 'text-base'}`}>{ICONE[a.kind]}</span>
          {a.kind === 'but' && <span className="num block text-[10px] font-bold text-mist">{a.minute}'</span>}
        </span>
      ))}
    </div>
  )
  return (
    <section className="card space-y-1 !px-6" role="img" aria-label={resume}>
      <div className="flex justify-between text-[11px] font-semibold uppercase tracking-wider text-mist"><span>Simencourt</span><span>{adversaire}</span></div>
      {rangee('nous')}
      <div className="relative h-2 rounded-full bg-white/10">
        <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-white/30" />
        {p.filter(({ a }) => a.kind === 'but').map(({ a, pct }) => (
          <span key={a.id} className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-navy ${a.side === 'nous' ? 'bg-rose' : 'bg-mist'}`} style={{ left: `${pct}%` }} />
        ))}
      </div>
      {rangee('adverse')}
      <div className="flex justify-between text-[10px] text-mist"><span>0'</span><span>Mi-temps</span><span>{duree}'</span></div>
    </section>
  )
}
