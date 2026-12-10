import { vibrer } from '../../lib/haptique'
import { useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'

const SEUIL = 80

/** Glisser vers le bas en haut de page pour recharger son contenu (comme une appli native). */
export function TirerPourActualiser({ children }: { children: React.ReactNode }) {
  const [tir, setTir] = useState(0)
  const [cle, setCle] = useState(0)
  const depart = useRef<number | null>(null)
  const pret = tir >= SEUIL
  return (
    <div
      onTouchStart={(e) => { depart.current = (document.scrollingElement?.scrollTop ?? 0) <= 0 ? e.touches[0].clientY : null }}
      onTouchMove={(e) => { if (depart.current !== null) setTir(Math.max(0, Math.min(140, (e.touches[0].clientY - depart.current) * 0.6))) }}
      onTouchEnd={() => {
        if (pret) { setCle((k) => k + 1); vibrer('tap') }
        depart.current = null; setTir(0)
      }}
    >
      <div aria-live="polite" className="flex justify-center overflow-hidden text-sm text-mist transition-[height] duration-200" style={{ height: tir ? Math.min(tir, 70) : 0 }}>
        {tir > 0 && <span className="flex items-center gap-2 pt-3"><RefreshCw size={16} className={pret ? 'text-rose' : ''} style={{ transform: `rotate(${tir * 3}deg)` }} />{pret ? 'Relâche pour actualiser' : 'Tire pour actualiser'}</span>}
      </div>
      <div key={cle}>{children}</div>
    </div>
  )
}
