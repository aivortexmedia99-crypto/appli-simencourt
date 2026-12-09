import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useSession } from '../auth/AuthProvider'
import { LoginButtons } from '../auth/LoginButtons'
import { acceptInvite } from './api'

const MESSAGES: Record<string, string> = {
  invite_invalide: "Ce lien d'invitation n'est plus valide. Demande un nouveau lien au coach.",
}

export function RejoindrePage() {
  const { token = '' } = useParams()
  const { session, refresh } = useSession()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const meta = session?.user.user_metadata as { full_name?: string } | undefined
    if (meta?.full_name) setName((n) => n || meta.full_name!)
  }, [session])

  if (!session) {
    return (
      <section className="space-y-4">
        <h2 className="display text-center text-3xl">Rejoins l'équipe</h2>
        <p className="text-center text-mist">Connecte-toi pour rejoindre l'équipe. Tu n'auras pas de mot de passe à retenir.</p>
        <LoginButtons returnTo={window.location.href} />
      </section>
    )
  }

  return (
    <form className="space-y-4" onSubmit={async (e) => {
      e.preventDefault()
      if (!name.trim()) { setError('Indique ton prénom et ton nom'); return }
      setBusy(true); setError(null)
      try {
        await acceptInvite(token, name.trim())
        await refresh()
        navigate('/', { replace: true })
      } catch (err) {
        setError(MESSAGES[(err as Error).message] ?? 'Une erreur est survenue, réessaie.')
      } finally { setBusy(false) }
    }}>
      <h2 className="display text-center text-3xl">Rejoins l'équipe</h2>
      <label className="label">
        Ton prénom et ton nom
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name"
          className="input mt-1.5" />
      </label>
      <button disabled={busy} className="btn-primary w-full">Rejoindre l'équipe</button>
      {error && <p role="alert" className="rounded-2xl bg-rose/15 p-4 text-sm ring-1 ring-inset ring-rose/30">{error}</p>}
    </form>
  )
}
