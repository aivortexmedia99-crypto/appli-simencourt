import { useState } from 'react'
import { sendMagicLink, signInWithGoogle } from './login'

const BLOQUE = "Le serveur de l'appli est bloqué pour le moment. Ça ne vient pas de toi : réessaie plus tard."

/** Connexion sans mot de passe : lien par e-mail ou Google. Revient sur `returnTo`. */
export function LoginButtons({ returnTo }: { returnTo: string }) {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (sent) return <p className="rounded-2xl bg-win/15 p-4 text-center ring-1 ring-inset ring-win/30">C'est envoyé ! Ouvre le lien reçu à <b>{email}</b> sur ce téléphone.</p>

  return (
    <div className="space-y-3">
      <label className="label">
        Ton adresse e-mail
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email"
          className="input mt-1.5" placeholder="prenom@exemple.fr" />
      </label>
      <button className="btn-primary w-full" onClick={async () => {
        setError(null)
        if (!email.includes('@')) { setError('Indique une adresse e-mail valide'); return }
        try { await sendMagicLink(email, returnTo); setSent(true) } catch (e) { setError(/bloqué/.test(String(e)) ? BLOQUE : "L'envoi a échoué, réessaie.") }
      }}>Recevoir un lien par e-mail</button>
      <button className="btn w-full bg-white text-ink hover:bg-white/90" onClick={() => { setError(null); signInWithGoogle(returnTo)?.catch((e) => setError(/bloqué/.test(String(e)) ? BLOQUE : 'La connexion a échoué, réessaie.')) }}>
        Continuer avec Google
      </button>
      {error && <p className="text-sm text-rose">{error}</p>}
    </div>
  )
}
