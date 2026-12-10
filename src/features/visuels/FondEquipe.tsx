import { useVisuels } from './VisuelsProvider'

/** Photo du groupe en haut de l'accueil, fondue dans le fond pour garder le texte lisible. */
export function FondEquipe() {
  const { photoEquipe } = useVisuels()
  if (!photoEquipe) return null
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] overflow-hidden">
      <img src={photoEquipe} alt="" className="h-full w-full object-cover opacity-45" />
      <div className="absolute inset-0 bg-gradient-to-b from-ink/30 via-ink/70 to-ink" />
    </div>
  )
}
