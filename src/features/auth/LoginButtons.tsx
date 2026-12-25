import { useState } from 'react'
import { sendMagicLink, signInWithGoogle } from './login'
import { demanderCode, entrerCode } from '../../lib/supabase'

const BLOQUE = "Le serveur de l'appli est bloqué pour le moment. Ça ne vient pas de toi : réessaie plus tard."

/** Connexion sans mot de passe : lien par e-mail ou Google. Revient sur `returnTo`. */
export function LoginButtons({ returnTo }: { returnTo: string }) {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [code, setCode] = useState<string | null>(null)

  /** Serveur principal bloqué : connexion par code, via le serveur de secours. */
  async function secourir() {
    try { await demanderCode(email); setCode('') } catch (e) { setError(BLOQUE + ' ' + (e as Error).message) }
  }

  if (code !== null) return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setError(null)
      try { await entrerCode(email, code); window.location.assign(returnTo) } catch (x) { setError((x as Error).message) }
    }}>
      <p className="text-sm text-mist">Le serveur principal est bloqué, tu passes par le serveur de secours. Si <b>{email}</b> est inscrite, elle vient de recevoir un code (regarde aussi les spams).</p>
      <label className="label">
        Code à 6 chiffres
        <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" className="input mt-1.5 text-center text-2xl tracking-[0.4em]" />
      </label>
      <button className="btn-primary w-full" disabled={code.length !== 6}>Entrer</button>
      <button type="button" className="btn-ghost w-full" onClick={() => { setCode(null); setError(null) }}>Changer d'adresse</button>
      {error && <p role="alert" className="text-sm text-rose">{error}</p>}
    </form>
  )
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
        try { await sendMagicLink(email, returnTo); setSent(true) } catch (e) { if (/bloqué/.test(String(e))) await secourir(); else setError("L'envoi a échoué, réessaie.") }
      }}>Recevoir un lien par e-mail</button>
      <button className="btn w-full bg-white text-ink hover:bg-white/90" onClick={() => { setError(null); signInWithGoogle(returnTo)?.catch((e) => setError(/bloqué/.test(String(e)) ? 'Google ne marche pas pendant la panne. Indique ton e-mail au-dessus et touche « Recevoir un lien ».' : 'La connexion a échoué, réessaie.')) }}>
        Continuer avec Google
      </button>
      {error && <p className="text-sm text-rose">{error}</p>}
    </div>
  )
}
