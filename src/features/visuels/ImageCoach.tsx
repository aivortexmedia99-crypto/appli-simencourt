import { useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import { envoyerVisuel, nouveauNom, preparerImage } from '../../lib/visuels'

/** Bouton d'envoi d'une image par le coach (logo adverse, photo d'équipe). */
export function ImageCoach({ label, dossier, logo, actuel, onEnvoye, onRetire }: {
  label: string; dossier: string; logo?: boolean; actuel: boolean
  onEnvoye: (path: string) => Promise<void>; onRetire: () => Promise<void>
}) {
  const [etat, setEtat] = useState<string | null>(null)
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-2">
        <label className="btn-ghost btn-sm cursor-pointer">
          <ImagePlus size={15} />{actuel ? `Changer ${label}` : `Ajouter ${label}`}
          <input type="file" accept="image/*" aria-label={`Choisir ${label}`} className="sr-only" onChange={async (e) => {
            const f = e.target.files?.[0]; if (!f) return
            setEtat('Envoi…')
            try {
              const blob = await preparerImage(f, logo ? { max: 300, type: 'image/png' } : { max: 1400, type: 'image/jpeg' })
              const path = `${dossier}/${nouveauNom(logo ? 'png' : 'jpg')}`
              await envoyerVisuel(path, blob); await onEnvoye(path); setEtat(null)
            } catch { setEtat("L'envoi a échoué, réessaie.") }
          }} />
        </label>
        {actuel && <button className="btn-ghost btn-sm" onClick={() => onRetire()}><Trash2 size={15} />Retirer</button>}
      </div>
      {etat && <p role="status" className="text-xs text-mist">{etat}</p>}
    </div>
  )
}
