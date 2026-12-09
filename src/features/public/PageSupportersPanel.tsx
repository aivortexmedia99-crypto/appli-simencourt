import { useEffect, useState } from 'react'
import { Copy, Globe } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { QrCode } from '../../ui/QrCode'
import { fermerPage, getPageState, ouvrirPage } from './api'

const SLUG = 'simencourt-feminin'

/** Coach : ouvre ou ferme la page publique des supporters, avec lien et QR code. */
export function PageSupportersPanel() {
  const { member } = useSession()
  const [state, setState] = useState<{ public_page: boolean; public_slug: string | null } | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => { if (member?.role === 'coach') getPageState(member.team_id).then(setState).catch(() => {}) }, [member])
  if (!member || member.role !== 'coach' || !state) return null
  const url = `${window.location.origin}/club/${state.public_slug ?? SLUG}`

  return (
    <div className="card space-y-3">
      <p className="display flex items-center gap-2 text-xl"><Globe size={20} className="text-rose" />Page supporters</p>
      <p className="text-xs text-mist">Une page à partager sans compte : prochain match, résultats et classement. Aucun nom de joueuse n'y apparaît.</p>
      {state.public_page ? (
        <>
          <p className="break-all rounded-2xl bg-ink/60 px-4 py-3 text-sm ring-1 ring-inset ring-line">{url}</p>
          <div className="flex justify-center"><QrCode value={url} label="QR code de la page supporters" /></div>
          <div className="flex gap-2">
            <button className="btn-ghost flex-1" onClick={() => navigator.clipboard?.writeText(url).then(() => setMsg('Lien copié')).catch(() => {})}><Copy size={15} />Copier</button>
            <button className="btn-ghost flex-1" onClick={async () => { await fermerPage(member.team_id); setState({ ...state, public_page: false }) }}>Fermer la page</button>
          </div>
          {msg && <p role="status" className="text-center text-sm text-win">{msg}</p>}
        </>
      ) : (
        <button className="btn-primary w-full" onClick={async () => {
          try { await ouvrirPage(member.team_id, state.public_slug ?? SLUG); setState({ public_page: true, public_slug: state.public_slug ?? SLUG }) }
          catch { setMsg("L'ouverture a échoué, réessaie.") }
        }}>Ouvrir la page supporters</button>
      )}
    </div>
  )
}
