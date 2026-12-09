import { Navigate } from 'react-router'
import { useSession } from './AuthProvider'
import { LoginButtons } from './LoginButtons'

export function ConnexionPage() {
  const { session } = useSession()
  if (session) return <Navigate to="/" replace />
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold">Connexion</h2>
      <p className="text-white/70">Pas de mot de passe : on t'envoie un lien, ou tu passes par Google.</p>
      <LoginButtons returnTo={window.location.origin + '/'} />
    </section>
  )
}
