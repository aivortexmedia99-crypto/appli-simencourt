import { supabase } from '../../lib/supabase'
import { useSession } from '../auth/AuthProvider'
import { ImageCoach } from './ImageCoach'
import { useVisuels } from './VisuelsProvider'

/** Coach : photo du groupe affichée en fond de l'accueil. */
export function PhotoEquipeCard() {
  const { member } = useSession()
  const { photoEquipe, recharger } = useVisuels()
  if (member?.role !== 'coach') return null
  const maj = async (p: string | null) => { const { error } = await supabase.from('teams').update({ photo_path: p }).eq('id', member.team_id); if (error) throw error; recharger() }
  return (
    <div className="card space-y-3">
      <p className="display text-xl">Photo d’équipe</p>
      {photoEquipe && <img src={photoEquipe} alt="Photo d’équipe actuelle" className="aspect-[16/9] w-full rounded-2xl object-cover" />}
      <p className="text-sm text-mist">Affichée en fond de l’accueil pour tout le monde.</p>
      <ImageCoach label="la photo" dossier={`equipe/${member.team_id}`} actuel={!!photoEquipe} onEnvoye={(p) => maj(p)} onRetire={() => maj(null)} />
    </div>
  )
}
