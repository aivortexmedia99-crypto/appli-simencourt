import { createPortal } from 'react-dom'
import { useEffect } from 'react'
import { Minimize2 } from 'lucide-react'

/** Score en très grand, lisible de loin au bord du terrain ; l'écran reste allumé. */
export function ScoreGeant({ nous, adverse, adversaire, statut, onFermer }: { nous: number; adverse: number; adversaire: string; statut: string; onFermer: () => void }) {
  useEffect(() => {
    let verrou: { release: () => Promise<void> } | null = null
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
    nav.wakeLock?.request('screen').then((v) => { verrou = v }).catch(() => {})
    document.documentElement.requestFullscreen?.().catch(() => {})
    return () => {
      verrou?.release().catch(() => {})
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
    }
  }, [])
  return createPortal(
    <div role="dialog" aria-modal aria-label="Score en grand" className="pitch fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 p-6 text-center">
      <button aria-label="Quitter le plein écran" onClick={onFermer} className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] rounded-full bg-white/10 p-3 hover:bg-white/20"><Minimize2 size={22} /></button>
      <p className="num text-3xl font-bold text-rose landscape:text-2xl">{statut}</p>
      <div className="grid w-full max-w-5xl grid-cols-1 items-center gap-4 landscape:grid-cols-[1fr_auto_1fr]">
        <p className="display text-4xl landscape:text-5xl">Simencourt</p>
        <p className="num font-bold leading-none tabular-nums" style={{ fontSize: 'min(42vw, 52vh)' }} aria-label={`Simencourt ${nous}, ${adversaire} ${adverse}`}>{nous}-{adverse}</p>
        <p className="display text-4xl text-mist landscape:text-5xl">{adversaire}</p>
      </div>
    </div>,
    document.body,
  )
}
