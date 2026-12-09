import { useEffect, useState } from 'react'
import { useSession } from '../auth/AuthProvider'
import { signOut } from '../auth/login'
import { currentPushSupport, isSubscribed, enablePush, disablePush } from '../../lib/push'
import { CHANNELS, canRead } from '../messages/channels'
import { getPrefs, savePrefs, type Prefs } from './api'
import { MaFiche } from '../fiche/MaFiche'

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
      <h2 className="text-xl font-bold">Réglages</h2>
      <div className="space-y-2 rounded-xl bg-navy-light p-4">
        <p className="font-semibold">Notifications sur ce téléphone</p>
        {support === 'ios_installer' && (
          <p className="text-sm text-white/80">Sur iPhone, installe d'abord l'appli : dans Safari, bouton Partager puis « Sur l'écran d'accueil ». Ouvre-la ensuite depuis son icône et reviens ici.</p>
        )}
        {support === 'non_supporte' && <p className="text-sm text-white/80">Ce navigateur ne gère pas les notifications. Essaie avec Chrome ou Safari à jour.</p>}
        {support === 'ok' && (on ? (
          <>
            <p className="text-sm">Notifications activées sur ce téléphone ✅</p>
            <button className="text-sm text-white/60 underline" onClick={async () => { await disablePush(); setOn(false) }}>Désactiver</button>
          </>
        ) : (
          <button className="w-full rounded-xl bg-rose py-3 font-semibold" onClick={async () => {
            const r = await enablePush()
            if (r === 'ok') setOn(true)
            else setMsg(r === 'refuse' ? 'Tu as refusé les notifications. Autorise-les dans les réglages du navigateur pour ce site.' : "L'activation a échoué, réessaie.")
          }}>Activer les notifications</button>
        ))}
        {msg && <p role="alert" className="text-sm text-rose">{msg}</p>}
      </div>

      {prefs && (
        <div className="space-y-2 rounded-xl bg-navy-light p-4">
          <p className="font-semibold">Recevoir</p>
          {CHANNELS.filter((c) => canRead(member.role, c.id)).map((c) => (
            <label key={c.id} className="flex items-center justify-between py-1">
              <span>Messages · {c.label}</span>
              <input type="checkbox" aria-label={`Salon ${c.label}`} className="h-5 w-5 accent-rose" checked={!prefs.muted_channels.includes(c.id)}
                onChange={(e) => update({ ...prefs, muted_channels: e.target.checked ? prefs.muted_channels.filter((x) => x !== c.id) : [...prefs.muted_channels, c.id] })} />
            </label>
          ))}
          <label className="flex items-center justify-between py-1">
            <span>Buts en direct</span>
            <input type="checkbox" aria-label="Buts en direct" className="h-5 w-5 accent-rose" checked={prefs.notif_buts}
              onChange={(e) => update({ ...prefs, notif_buts: e.target.checked })} />
          </label>
          <p className="text-xs text-white/50">Les convocations, changements d'horaire et rappels arrivent toujours.</p>
        </div>
      )}
      <MaFiche />
      <button className="w-full rounded-xl bg-white/10 py-3" onClick={() => signOut().then(() => window.location.assign('/connexion'))}>Se déconnecter</button>
    </section>
  )
}
