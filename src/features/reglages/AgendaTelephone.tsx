import { useEffect, useState } from 'react'
import { CalendarPlus, Copy } from 'lucide-react'
import { monJetonAgenda } from './api'

const BASE = (import.meta.env.VITE_SUPABASE_URL || 'http://localhost:54321').replace(/^https?:\/\//, '')

/** Abonnement de l'agenda du téléphone aux matchs et entraînements (mis à jour automatiquement). */
export function AgendaTelephone() {
  const [token, setToken] = useState<string | null>(null)
  const [copie, setCopie] = useState(false)
  useEffect(() => { monJetonAgenda().then(setToken).catch(() => {}) }, [])
  if (!token) return null
  const webcal = `webcal://${BASE}/functions/v1/agenda?t=${token}`
  return (
    <div className="card space-y-3">
      <p className="display flex items-center gap-2 text-xl"><CalendarPlus size={20} className="text-rose" />Agenda du téléphone</p>
      <p className="text-xs text-mist">Les matchs et entraînements arrivent dans ton agenda et se mettent à jour tout seuls. Ce lien est personnel, ne le partage pas.</p>
      <a className="btn-primary w-full" href={'https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(webcal)} target="_blank" rel="noreferrer">Ajouter à Google Agenda</a>
      <a className="btn-ghost w-full" href={webcal}>Ajouter au calendrier de l’iPhone</a>
      <button className="flex w-full items-center justify-center gap-1.5 text-sm text-mist hover:text-white" onClick={() => {
        navigator.clipboard?.writeText(webcal.replace('webcal://', 'https://')).then(() => setCopie(true)).catch(() => {})
      }}><Copy size={14} />{copie ? 'Lien copié' : 'Copier le lien'}</button>
    </div>
  )
}
