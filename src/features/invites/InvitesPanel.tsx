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
  const [tokens, setTokens] = useState<Partial<Record<Role, string>>>({})
  const allowed = member && can(member.role, 'inviter')

  useEffect(() => {
    if (!allowed) return
    ROLES.forEach((r) => getOrCreateInvite(member!.team_id, r).then((t) => setTokens((p) => ({ ...p, [r]: t }))))
  }, [allowed, member])

  if (!allowed) return null
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold">Inviter dans l'équipe</h2>
      {ROLES.map((r) => {
        const t = tokens[r]
        const url = t ? inviteUrl(t) : ''
        return (
          <div key={r} className="flex items-center justify-between rounded-xl bg-navy-light p-3">
            <span className="font-semibold">{ROLE_LABELS[r]}</span>
            {t ? (
              <span className="flex gap-2">
                <button className="rounded-lg bg-white/10 px-3 py-2 text-sm" onClick={() => navigator.clipboard?.writeText(url)}>Copier</button>
                <a href={whatsappHref(r, url)} target="_blank" rel="noreferrer" className="rounded-lg bg-[#25D366] px-3 py-2 text-sm font-semibold text-navy">Partager sur WhatsApp</a>
              </span>
            ) : <span className="text-sm text-white/60">…</span>}
          </div>
        )
      })}
    </section>
  )
}
