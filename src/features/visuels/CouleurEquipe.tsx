import { Check } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { appliquerCouleur, COULEURS } from '../../lib/couleur'
import { useSession } from '../auth/AuthProvider'
import { useVisuels } from './VisuelsProvider'

async function enregistrerCouleur(teamId: string, hex: string) {
  const { error } = await supabase.from('teams').update({ couleur: hex }).eq('id', teamId)
  if (error) throw new Error(error.message)
}

/** Coach : couleur d'accent de l'équipe (boutons, onglets, liens…), pour tout le groupe. */
export function CouleurEquipe({ enregistrer = enregistrerCouleur }: { enregistrer?: (teamId: string, hex: string) => Promise<void> }) {
  const { member } = useSession()
  const { couleur, recharger } = useVisuels()
  if (member?.role !== 'coach') return null
  const actuelle = (couleur ?? '#E0457B').toUpperCase()
  return (
    <div className="card space-y-3">
      <p className="display text-xl">Couleur de l’équipe</p>
      <div role="radiogroup" aria-label="Couleur de l’équipe" className="grid grid-cols-8 gap-2">
        {COULEURS.map((c) => {
          const choisie = actuelle === c.hex.toUpperCase()
          return (
            <button key={c.hex} role="radio" aria-checked={choisie} aria-label={c.nom} title={c.nom}
              onClick={async () => { appliquerCouleur(c.hex); try { await enregistrer(member.team_id, c.hex); recharger() } catch { appliquerCouleur(couleur) } }}
              className={`flex aspect-square items-center justify-center rounded-full transition-all duration-200 hover:scale-110 ${choisie ? 'ring-2 ring-white ring-offset-2 ring-offset-navy' : ''}`}
              style={{ background: c.hex }}>
              {choisie && <Check size={16} className="text-white" />}
            </button>
          )
        })}
      </div>
      <p className="text-xs text-mist">Pratique pour distinguer les équipes du club (Sénior, U15…). Le rose reste la couleur du club.</p>
    </div>
  )
}
