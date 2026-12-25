import { useSyncExternalStore } from 'react'
import { CloudOff } from 'lucide-react'
import { secours } from '../lib/supabase'

/** Prévient quand l'appli tourne sur la copie du téléphone. */
export function BandeauSecours() {
  const e = useSyncExternalStore(secours?.abonner ?? (() => () => {}), () => secours?.etat() ?? null)
  if (!e || (!e.panne && !e.attente)) return null
  const n = e.attente ? ` ${e.attente} envoi${e.attente > 1 ? 's' : ''} en attente.` : ''
  return (
    <p role="status" className="mx-auto flex max-w-md items-start gap-2 px-5 pt-[max(0.75rem,env(safe-area-inset-top))] text-sm text-mist">
      <CloudOff size={18} className="mt-0.5 shrink-0" />
      <span>{e.panne && e.relais ? `Serveur de secours : agenda, convocations, salons et classement marchent. Le reste revient plus tard.${n}` : e.panne ? `Serveur indisponible : tu vois la dernière copie de ce téléphone.${n}` : `Le serveur est revenu.${n}`}</span>
    </p>
  )
}
