import { vibrer } from '../../lib/haptique'
import { createPortal } from 'react-dom'
import { useEffect, useRef, useState } from 'react'
import type { Action } from './logic'

export function nouveauxButs(avant: Action[], apres: Action[]): Action[] {
  const vus = new Set(avant.map((a) => a.id))
  return apres.filter((a) => a.side === 'nous' && a.kind === 'but' && !vus.has(a.id))
}

const COULEURS = ['#E0457B', '#F4F0EA', '#1B2A4A', '#F2C14E', '#2EC27E']

/** Confettis sur toute la page (sauf si l'utilisateur limite les animations). */
function confettis() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const c = document.createElement('canvas')
  c.width = innerWidth; c.height = innerHeight
  c.setAttribute('aria-hidden', 'true')
  Object.assign(c.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '60' })
  const g = c.getContext('2d')
  if (!g) return
  document.body.appendChild(c)
  const parts = Array.from({ length: 140 }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 120, y: innerHeight * 0.35, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 16 - 4,
    r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3, w: 6 + Math.random() * 6, col: COULEURS[Math.floor(Math.random() * COULEURS.length)],
  }))
  const t0 = performance.now()
  const tick = (t: number) => {
    g.clearRect(0, 0, c.width, c.height)
    for (const p of parts) { p.vy += 0.45; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.col; g.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); g.restore() }
    if (t - t0 < 2600) requestAnimationFrame(tick); else c.remove()
  }
  requestAnimationFrame(tick)
}

/** « BUT ! » en grand, confettis et vibration quand Simencourt marque (pas au premier affichage). */
export function Celebration({ actions, nom }: { actions: Action[]; nom: (id: string) => string }) {
  const precedent = useRef<Action[] | null>(null)
  const [but, setBut] = useState<Action | null>(null)
  useEffect(() => {
    if (precedent.current) {
      const n = nouveauxButs(precedent.current, actions)
      if (n.length) {
        setBut(n[n.length - 1])
        vibrer('but')
        try { confettis() } catch { /* pas de canvas */ }
      }
    }
    precedent.current = actions
  }, [actions])
  useEffect(() => {
    if (!but) return
    const t = setTimeout(() => setBut(null), 3500)
    return () => clearTimeout(t)
  }, [but])
  if (!but) return null
  return createPortal(
    <div role="status" aria-live="assertive" className="pointer-events-none fixed inset-x-0 top-[18%] z-50 flex justify-center px-6">
      <div className="animate-[but_3.5s_ease-out_both] rounded-[2rem] bg-rose px-10 py-6 text-center text-white shadow-[0_30px_80px_-20px_var(--color-rose)]">
        <p className="display text-7xl leading-none">BUT !</p>
        <p className="mt-2 font-semibold">{`${but.member_id ? nom(but.member_id) : 'Simencourt'} · ${but.minute}e`}</p>
      </div>
    </div>,
    document.body,
  )
}
