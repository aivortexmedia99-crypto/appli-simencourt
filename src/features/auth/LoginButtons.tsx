import { useState } from 'react'
import { sendMagicLink, signInWithGoogle } from './login'

/** Connexion sans mot de passe : lien par e-mail ou Google. Revient sur `returnTo`. */
export function LoginButtons({ returnTo }: { returnTo: string }) {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (sent) return <p className="rounded-xl bg-navy-light p-4">C'est envoyé ! Ouvre le lien reçu à <b>{email}</b> sur ce téléphone.</p>

  return (
    <div className="space-y-3">
      <label className="block text-sm">
        Ton adresse e-mail
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email"
          className="mt-1 w-full rounded-xl bg-white px-3 py-3 text-navy" placeholder="prenom@exemple.fr" />
      </label>
      <button className="w-full rounded-xl bg-rose py-3 font-semibold" onClick={async () => {
        setError(null)
        if (!email.includes('@')) { setError('Indique une adresse e-mail valide'); return }
        try { await sendMagicLink(email, returnTo); setSent(true) } catch { setError("L'envoi a échoué, réessaie.") }
      }}>Recevoir un lien par e-mail</button>
      <button className="w-full rounded-xl bg-white py-3 font-semibold text-navy" onClick={() => signInWithGoogle(returnTo)}>
        Continuer avec Google
      </button>
      {error && <p className="text-sm text-rose">{error}</p>}
    </div>
  )
}
