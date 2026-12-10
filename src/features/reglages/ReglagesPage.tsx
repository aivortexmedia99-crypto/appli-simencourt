import { MesDonnees } from '../rgpd/MesDonnees'
import { Link } from 'react-router'
import { useEffect, useState } from 'react'
import { Bell } from 'lucide-react'
import { PageHeader } from '../../ui/PageHeader'
import { useSession } from '../auth/AuthProvider'
import { signOut } from '../auth/login'
import { currentPushSupport, isSubscribed, enablePush, disablePush } from '../../lib/push'
import { CHANNELS, canRead } from '../messages/channels'
import { getPrefs, savePrefs, type Prefs, KINDS } from './api'
import { MaFiche } from '../fiche/MaFiche'
import { MaLicence } from '../licences/MaLicence'
import { Apparence } from './Apparence'
import { MaPhoto } from '../visuels/MaPhoto'
import { AbsencesPanel } from '../absences/AbsencesPanel'
import { AgendaTelephone } from './AgendaTelephone'
import { UrgenceCard } from '../sante/UrgenceCard'

export function ReglagesPage() {
  const { member } = useSession()
  const [support] = useState(currentPushSupport)
  const [on, setOn] = useState<boolean | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [prefs, setPrefs] = useState<Prefs | null>(null)

  useEffect(() => { isSubscribed().then(setOn).catch(() => setOn(false)) }, [])
  useEffect(() => { if (member) getPrefs(member.id).then(setPrefs) }, [member])
  if (!member) return null

  const update = (p: Prefs) => { setPrefs(p); savePrefs(member.id, p).catch(() => setMsg("Le réglage n'est pas enregistré, réessaie.")) }

  return (
    <section className="space-y-5">
      <PageHeader title="Réglages" kicker={member.display_name} back="/equipe" />
      <div className="card space-y-3">
        <p className="flex items-center gap-2 font-semibold"><Bell size={18} className="text-rose" />Notifications sur ce téléphone</p>
        {support === 'ios_installer' && (
          <p className="text-sm text-white/80">Sur iPhone, installe d'abord l'appli : dans Safari, bouton Partager puis « Sur l'écran d'accueil ». Ouvre-la ensuite depuis son icône et reviens ici.</p>
        )}
        {support === 'non_supporte' && <p className="text-sm text-white/80">Ce navigateur ne gère pas les notifications. Essaie avec Chrome ou Safari à jour.</p>}
        {support === 'ok' && (on ? (
          <>
            <p className="text-sm">Notifications activées sur ce téléphone ✅</p>
            <button className="text-sm text-mist underline underline-offset-4 hover:text-white" onClick={async () => { await disablePush(); setOn(false) }}>Désactiver</button>
          </>
        ) : (
          <button className="btn-primary w-full" onClick={async () => {
            const r = await enablePush()
            if (r === 'ok') setOn(true)
            else setMsg(r === 'refuse' ? 'Tu as refusé les notifications. Autorise-les dans les réglages du navigateur pour ce site.' : "L'activation a échoué, réessaie.")
          }}>Activer les notifications</button>
        ))}
        {msg && <p role="alert" className="text-sm text-rose">{msg}</p>}
      </div>

      {prefs && (
        <div className="card space-y-3">
          <p className="display text-xl">Recevoir</p>
          {CHANNELS.filter((c) => canRead(member.role, c.id)).map((c) => (
            <label key={c.id} className="flex items-center justify-between py-1">
              <span>Messages · {c.label}</span>
              <input type="checkbox" aria-label={`Salon ${c.label}`} className="switch" checked={!prefs.muted_channels.includes(c.id)}
                onChange={(e) => update({ ...prefs, muted_channels: e.target.checked ? prefs.muted_channels.filter((x) => x !== c.id) : [...prefs.muted_channels, c.id] })} />
            </label>
          ))}
          <label className="flex items-center justify-between py-1">
            <span>Buts en direct</span>
            <input type="checkbox" aria-label="Buts en direct" className="switch" checked={prefs.notif_buts}
              onChange={(e) => update({ ...prefs, notif_buts: e.target.checked })} />
          </label>
          {KINDS.map(([k, l]) => (
            <label key={k} className="flex items-center justify-between py-1">
              <span>{l}</span>
              <input type="checkbox" aria-label={l} className="switch" checked={!prefs.muted_kinds.includes(k)}
                onChange={(e) => update({ ...prefs, muted_kinds: e.target.checked ? prefs.muted_kinds.filter((x) => x !== k) : [...prefs.muted_kinds, k] })} />
            </label>
          ))}
          <p className="text-xs text-mist">Les convocations, changements d'horaire, relances et rappels de certificat arrivent toujours.</p>
        </div>
      )}
      <Apparence />
      <Link to="/installer" className="card flex items-center justify-between"><span className="font-semibold">Installer l'appli sur le téléphone</span><span className="text-mist">›</span></Link>
      <AbsencesPanel />
      <AgendaTelephone />
      <MaPhoto />
      <MaFiche />
      <MaLicence />
      <UrgenceCard />
      <MesDonnees />
      <button className="btn-ghost w-full text-mist hover:text-white" onClick={() => signOut().then(() => window.location.assign('/connexion'))}>Se déconnecter</button>
    </section>
  )
}
