import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ShieldCheck } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { Loading } from '../../ui/PageHeader'
import { accepter, maVersion } from './api'

export const VERSION_CONFIDENTIALITE = 1

/** Demande l'accord (données de santé comprises) avant d'entrer dans l'appli, une fois par version du texte. */
export function AccordConfidentialite({ children }: { children: React.ReactNode }) {
  const { session } = useSession()
  const uid = session?.user.id
  const cle = `confidentialite-${uid}`
  const [ok, setOk] = useState<boolean | null>(() => (localStorage.getItem(cle) === String(VERSION_CONFIDENTIALITE) ? true : null))
  const [coche, setCoche] = useState(false)
  const [err, setErr] = useState(false)
  useEffect(() => {
    if (!uid) return
    maVersion().then((v) => {
      const bon = v !== null && v >= VERSION_CONFIDENTIALITE
      if (bon) localStorage.setItem(cle, String(VERSION_CONFIDENTIALITE)); else localStorage.removeItem(cle)
      setOk(bon)
    }).catch(() => setOk((o) => o ?? true))
  }, [uid, cle])
  if (ok === null) return <div className="mx-auto max-w-md px-5 pt-10"><Loading /></div>
  if (ok) return <>{children}</>
  return (
    <div className="mx-auto max-w-md space-y-5 px-5 pt-[max(2rem,env(safe-area-inset-top))]">
      <ShieldCheck size={44} className="text-rose" />
      <h1 className="display text-4xl">Tes données, ton accord</h1>
      <div className="card space-y-2 text-sm text-white/85">
        <p>L’appli du club enregistre ce qu’il faut pour organiser l’équipe : convocations, présences, messages, cotisations…</p>
        <p>Si tu les indiques, elle garde aussi des <b>données de santé</b> (blessures, contact d’urgence, allergies…), visibles seulement par toi et les coachs, pour ta sécurité.</p>
        <p>Tes données sont hébergées en France. Tu peux tout effacer à tout moment depuis les Réglages.</p>
      </div>
      <Link to="/confidentialite" className="block text-sm font-semibold text-rose underline underline-offset-4">Lire la politique de confidentialité</Link>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-rose" checked={coche} onChange={(e) => setCoche(e.target.checked)} />
        <span>J’accepte que le club utilise mes données comme expliqué, y compris les données de santé que je choisis d’indiquer.</span>
      </label>
      {err && <p role="alert" className="text-sm text-rose">Ça n’a pas marché, réessaie.</p>}
      <button className="btn-primary w-full py-4" disabled={!coche} onClick={async () => {
        try { await accepter(VERSION_CONFIDENTIALITE); localStorage.setItem(cle, String(VERSION_CONFIDENTIALITE)); setOk(true) } catch { setErr(true) }
      }}>Continuer</button>
    </div>
  )
}
