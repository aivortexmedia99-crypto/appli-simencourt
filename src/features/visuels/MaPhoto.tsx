import { useState } from 'react'
import { Camera, Trash2 } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { Initials } from '../../ui/PageHeader'
import { enregistrerMaPhoto, envoyerVisuel, nouveauNom, preparerImage } from '../../lib/visuels'
import { useVisuels } from './VisuelsProvider'

/** Ma photo de profil (Réglages) : affichée partout à la place de mes initiales. */
export function MaPhoto() {
  const { member } = useSession()
  const { visuel, recharger } = useVisuels()
  const [etat, setEtat] = useState<string | null>(null)
  if (!member) return null
  const a = visuel(member.display_name)
  return (
    <div className="card flex items-center gap-4">
      <Initials name={member.display_name} size={72} />
      <div className="min-w-0 flex-1 space-y-2">
        <p className="font-semibold">Photo de profil</p>
        <div className="flex flex-wrap gap-2">
          <label className="btn-primary btn-sm cursor-pointer">
            <Camera size={15} />{a ? 'Changer' : 'Ajouter'}
            <input type="file" accept="image/*" aria-label="Choisir une photo" className="sr-only" onChange={async (e) => {
              const f = e.target.files?.[0]; if (!f) return
              setEtat('Envoi…')
              try {
                const blob = await preparerImage(f, { max: 400, carre: true, type: 'image/jpeg' })
                const path = `avatars/${member.team_id}/${member.id}/${nouveauNom('jpg')}`
                await envoyerVisuel(path, blob); await enregistrerMaPhoto(member.team_id, path); recharger(); setEtat(null)
              } catch { setEtat("L'envoi a échoué, réessaie.") }
            }} />
          </label>
          {a && <button className="btn-ghost btn-sm" onClick={async () => { await enregistrerMaPhoto(member.team_id, null); recharger() }}><Trash2 size={15} />Retirer</button>}
        </div>
        {etat && <p role="status" className="text-xs text-mist">{etat}</p>}
      </div>
    </div>
  )
}
