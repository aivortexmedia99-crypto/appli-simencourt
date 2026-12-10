/** Petite scène aux couleurs du club pour les pages vides : un ballon posé devant le but, deux plots. */
export function Illustration() {
  return (
    <svg data-illustration viewBox="0 0 160 96" width="160" height="96" aria-hidden className="text-white">
      <ellipse cx="80" cy="86" rx="66" ry="7" fill="currentColor" opacity="0.06" />
      <path d="M30 78 V24 H130 V78" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="3" strokeLinejoin="round" />
      <g stroke="currentColor" strokeOpacity="0.12" strokeWidth="1.5">
        {[42, 56, 70, 84, 98, 112].map((x) => <line key={x} x1={x} y1="26" x2={x - 6} y2="76" />)}
        {[38, 52, 66].map((y) => <line key={y} x1="32" y1={y} x2="128" y2={y} />)}
      </g>
      <path d="M18 84 l6 -16 l6 16 z" fill="var(--color-rose)" />
      <path d="M136 84 l6 -16 l6 16 z" fill="var(--color-rose)" opacity="0.6" />
      <g transform="translate(80 70)">
        <circle r="14" fill="#F4F0EA" />
        <path d="M0 -6 l5.7 4.1 -2.2 6.7 h-7 l-2.2 -6.7 z" fill="#1B2A4A" />
        <path d="M0 -14 v8 M5.7 -1.9 l7.6 -2.5 M3.5 4.8 l4.7 6.5 M-3.5 4.8 l-4.7 6.5 M-5.7 -1.9 l-7.6 -2.5" stroke="#1B2A4A" strokeWidth="1.6" />
      </g>
    </svg>
  )
}
