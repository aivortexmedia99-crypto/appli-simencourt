/** Courbe du rang de l'équipe journée après journée (1er en haut). */
export function EvolutionChart({ points, equipes }: { points: { date: string; rang: number; pts: number }[]; equipes: number }) {
  if (points.length < 2) return null
  const W = 320, H = 150, px = 26, py = 18
  const x = (i: number) => px + (i * (W - 2 * px)) / (points.length - 1)
  const y = (r: number) => py + ((r - 1) * (H - 2 * py)) / Math.max(1, equipes - 1)
  const jm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`
  const resume = 'Évolution du classement : ' + points.map((p) => `${p.rang}e le ${jm(p.date)}`).join(', ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={resume} className="w-full">
      {Array.from({ length: equipes }, (_, i) => (
        <line key={i} x1={px} x2={W - px} y1={y(i + 1)} y2={y(i + 1)} stroke="currentColor" strokeOpacity={i === 0 ? 0.25 : 0.07} />
      ))}
      <text x={4} y={y(1) + 4} fontSize="10" fill="var(--color-mist)">1er</text>
      <text x={4} y={y(equipes) + 4} fontSize="10" fill="var(--color-mist)">{equipes}e</text>
      <polyline fill="none" stroke="var(--color-rose)" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round"
        points={points.map((p, i) => `${x(i)},${y(p.rang)}`).join(' ')} />
      {points.map((p, i) => (
        <g key={p.date}>
          <circle cx={x(i)} cy={y(p.rang)} r={i === points.length - 1 ? 6 : 4} fill={i === points.length - 1 ? 'var(--color-rose)' : 'var(--color-ink)'} stroke="var(--color-rose)" strokeWidth={2} />
          {(i === 0 || i === points.length - 1) && <text x={x(i)} y={H - 2} fontSize="10" textAnchor="middle" fill="var(--color-mist)">{jm(p.date)}</text>}
        </g>
      ))}
    </svg>
  )
}
