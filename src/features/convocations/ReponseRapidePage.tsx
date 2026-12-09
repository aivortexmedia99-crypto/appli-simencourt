import { useState } from 'react'
import { useParams } from 'react-router'
import { respondByToken } from './api'
import { RepondreButtons } from './RepondreButtons'
import { STATUS_LABELS, type Status } from './format'

const MESSAGES: Record<string, string> = {
  match_commence: 'Le match a commencé, préviens le coach.',
  convocation_introuvable: "Ce lien de réponse n'existe plus. Réponds depuis l'appli.",
}

/** Réponse en un clic depuis un lien personnel, sans connexion. Jamais de réponse automatique à l'ouverture :
 * les aperçus de liens des messageries ouvrent la page sans que la joueuse ait choisi. */
export function ReponseRapidePage() {
  const { token = '' } = useParams()
  const [status, setStatus] = useState<Status>('en_attente')
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function choose(s: Status) {
    setError(null); setStatus(s); setDone(false)
    try { await respondByToken(token, s); setDone(true) } catch (e) {
      setError(MESSAGES[(e as Error).message] ?? "La réponse n'est pas passée, réessaie.")
    }
  }

  return (
    <section className="space-y-4">
      <h2 className="display text-center text-3xl">Ta réponse à la convocation</h2>
      <RepondreButtons status={status} onChoose={choose} />
      {done && status !== 'en_attente' && <p className="rounded-2xl bg-win/15 p-4 text-win ring-1 ring-inset ring-win/30">Réponse enregistrée : {STATUS_LABELS[status]}</p>}
      {error && <p role="alert" className="rounded-2xl bg-rose/15 p-4 ring-1 ring-inset ring-rose/30">{error}</p>}
    </section>
  )
}
