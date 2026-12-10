import { Check, Copy, QrCode as QrIcon, Share2 } from 'lucide-react'
import { QrCode } from '../../ui/QrCode'
import { useEffect, useState } from 'react'
import { useSession } from '../auth/AuthProvider'
import { can, ROLE_LABELS, type Role } from '../../lib/roles'
import { CLUB_NAME } from '../../lib/club'
import { getOrCreateInvite } from './api'

const ROLES: Role[] = ['joueuse', 'parent', 'arbitre']

export function inviteUrl(token: string): string {
  return `${window.location.origin}/rejoindre/${token}`
}

export function whatsappHref(role: Role, url: string): string {
  const text = `Rejoins ${CLUB_NAME} sur l'appli de l'équipe (${ROLE_LABELS[role].toLowerCase()}) : ${url}`
  return 'https://wa.me/?text=' + encodeURIComponent(text)
}

/** Panneau du coach : un lien d'invitation par rôle, à partager sur WhatsApp. */
export function InvitesPanel() {
  const { member } = useSession()
  const [qr, setQr] = useState<Role | null>(null)
  const [copie, setCopie] = useState<Role | null>(null)
  const [tokens, setTokens] = useState<Partial<Record<Role, string>>>({})
  const allowed = member && can(member.role, 'inviter')

  useEffect(() => {
    if (!allowed) return
    ROLES.forEach((r) => getOrCreateInvite(member!.team_id, r).then((t) => setTokens((p) => ({ ...p, [r]: t }))))
  }, [allowed, member])

  if (!allowed) return null
  return (
    <section className="space-y-3">
      <div className="px-1">
        <h2 className="display text-2xl">Inviter dans l'équipe</h2>
        <p className="mt-1 text-sm text-mist">Un lien par rôle : la personne choisit son nom et arrive directement dans l'appli.</p>
      </div>
      <div className="list-group">
      {ROLES.map((r) => {
        const t = tokens[r]
        const url = t ? inviteUrl(t) : ''
        return (
          <div key={r}>
          <div className="space-y-2.5 px-5 py-4">
            <span className="block font-semibold">{ROLE_LABELS[r]}</span>
            {t ? (
              <span className="grid grid-cols-[auto_1fr_1fr] gap-2">
                <button className="btn-ghost btn-sm !px-3" aria-label={`QR code ${ROLE_LABELS[r]}`} aria-pressed={qr === r} onClick={() => setQr(qr === r ? null : r)}><QrIcon size={16} /></button>
                <button className="btn-ghost btn-sm min-w-0" onClick={() => { navigator.clipboard?.writeText(url); setCopie(r); setTimeout(() => setCopie(null), 1800) }}>
                  {copie === r ? <><Check size={15} />Copié</> : <><Copy size={15} />Copier</>}
                </button>
                <a href={whatsappHref(r, url)} target="_blank" rel="noreferrer" className="btn btn-sm min-w-0 bg-[#25D366] text-ink hover:brightness-110"><Share2 size={15} />WhatsApp</a>
              </span>
            ) : <span className="text-sm text-mist">…</span>}
          </div>
          {qr === r && t && (
            <div className="flex flex-col items-center gap-2 px-5 pb-5">
              <QrCode value={url} label={`QR code d’invitation ${ROLE_LABELS[r]}`} size={220} />
              <p className="text-center text-xs text-mist">À scanner avec l'appareil photo du téléphone.</p>
            </div>
          )}
          </div>
        )
      })}
      </div>
    </section>
  )
}
