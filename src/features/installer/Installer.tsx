import { useState } from 'react'
import { Link } from 'react-router'
import { Download, MoreVertical, Share, SquarePlus, X } from 'lucide-react'
import { PageHeader } from '../../ui/PageHeader'
import { estInstallee, installer, peutInstallerDirectement, plateforme } from '../../lib/install'

const Etape = ({ n, children }: { n: number; children: React.ReactNode }) => (
  <li className="flex gap-4"><span className="num flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose text-lg font-bold text-white">{n}</span><span className="pt-1.5">{children}</span></li>
)

/** Guide pas à pas pour installer l'appli sur le téléphone. */
export function InstallerPage() {
  const p = plateforme()
  const [msg, setMsg] = useState<string | null>(null)
  const deja = estInstallee()
  return (
    <section className="space-y-5">
      <PageHeader title="Installer l'appli" kicker="Sur ton téléphone" back />
      {deja && <p className="card text-sm">✅ L’appli est déjà installée sur ce téléphone.</p>}
      <div className="card space-y-2 text-sm text-white/85">
        <p className="font-semibold text-white">Pourquoi l’installer ?</p>
        <p>Elle s’ouvre en plein écran comme une vraie appli, depuis une icône sur ton écran d’accueil, et tu reçois les notifications (convocations, rappels, buts en direct). Sur iPhone, les notifications ne marchent qu’une fois l’appli installée.</p>
      </div>
      {p === 'ios' && (
        <ol className="card space-y-4">
          <Etape n={1}>Ouvre ce site dans <b>Safari</b> (pas dans Instagram ou WhatsApp).</Etape>
          <Etape n={2}>Touche le bouton <b>Partager</b> <Share size={16} className="inline align-text-bottom text-rose" /> en bas de l’écran.</Etape>
          <Etape n={3}>Choisis <b>Sur l’écran d’accueil</b> <SquarePlus size={16} className="inline align-text-bottom text-rose" />, puis <b>Ajouter</b>.</Etape>
          <Etape n={4}>Ouvre l’appli depuis la nouvelle icône, puis active les notifications dans Réglages.</Etape>
        </ol>
      )}
      {p === 'android' && (peutInstallerDirectement() ? (
        <div className="card space-y-3">
          <p className="text-sm">Un seul bouton suffit :</p>
          <button className="btn-primary w-full" onClick={async () => setMsg((await installer()) ? 'Installée ✅ Tu la trouves sur ton écran d’accueil.' : 'Installation annulée.')}><Download size={18} />Installer l’appli</button>
          {msg && <p role="status" className="text-sm">{msg}</p>}
        </div>
      ) : (
        <ol className="card space-y-4">
          <Etape n={1}>Ouvre ce site dans <b>Chrome</b>.</Etape>
          <Etape n={2}>Touche le menu <MoreVertical size={16} className="inline align-text-bottom text-rose" /> en haut à droite.</Etape>
          <Etape n={3}>Choisis <b>Installer l’application</b> (ou <b>Ajouter à l’écran d’accueil</b>).</Etape>
        </ol>
      ))}
      {p === 'ordinateur' && (
        <ol className="card space-y-4">
          <Etape n={1}>Sur ton téléphone, ouvre l’adresse de l’appli (ou scanne un QR code d’invitation).</Etape>
          <Etape n={2}>Sur ordinateur, Chrome et Edge proposent aussi l’icône <Download size={16} className="inline align-text-bottom text-rose" /> dans la barre d’adresse.</Etape>
        </ol>
      )}
    </section>
  )
}

/** Petit bandeau sur l'accueil tant que l'appli n'est pas installée (masquable). */
export function BandeauInstallation() {
  const [masque, setMasque] = useState(() => { try { return localStorage.getItem('bandeau-installation') === 'masque' } catch { return false } })
  if (masque || estInstallee()) return null
  return (
    <div className="flex items-center gap-3 rounded-3xl bg-rose/15 p-4 ring-1 ring-inset ring-rose/30">
      <Download size={20} className="shrink-0 text-rose" />
      <Link to="/installer" className="min-w-0 flex-1 text-sm"><b>Installe l’appli</b> sur ton téléphone pour les notifications.</Link>
      <button aria-label="Masquer" className="shrink-0 rounded-full p-1 text-mist hover:text-white" onClick={() => { try { localStorage.setItem('bandeau-installation', 'masque') } catch { /* rien */ } setMasque(true) }}><X size={16} /></button>
    </div>
  )
}
