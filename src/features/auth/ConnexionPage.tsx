import { Link, Navigate } from 'react-router'
import { useSession } from './AuthProvider'
import { LoginButtons } from './LoginButtons'

export function ConnexionPage() {
  const { session } = useSession()
  if (session) return <Navigate to="/" replace />
  return (
    <section className="card space-y-5 !p-6">
      <div className="text-center">
        <h2 className="display text-3xl">Connexion</h2>
        <p className="mt-2 text-mist">Pas de mot de passe : on t'envoie un lien, ou tu passes par Google.</p>
      </div>
      <LoginButtons returnTo={window.location.origin + '/'} />
      <p className="text-center text-xs text-mist">En te connectant, tu pourras lire et accepter notre <Link to="/confidentialite" className="underline underline-offset-4">politique de confidentialité</Link>.</p>
    </section>
  )
}
