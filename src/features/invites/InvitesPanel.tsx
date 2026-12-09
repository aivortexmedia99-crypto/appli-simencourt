import { Copy, Share2 } from 'lucide-react'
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
      <div className="px-1">
        <h2 className="display text-2xl">Inviter dans l'équipe</h2>
        <p className="mt-1 text-sm text-mist">Un lien par rôle : la personne choisit son nom et arrive directement dans l'appli.</p>
      </div>
      <div className="list-group">
      {ROLES.map((r) => {
        const t = tokens[r]
        const url = t ? inviteUrl(t) : ''
        return (
          <div key={r} className="flex items-center justify-between gap-3 px-5 py-3.5">
            <span className="font-semibold">{ROLE_LABELS[r]}</span>
            {t ? (
              <span className="flex gap-2">
                <button className="btn-ghost btn-sm" onClick={() => navigator.clipboard?.writeText(url)}><Copy size={15} />Copier</button>
                <a href={whatsappHref(r, url)} target="_blank" rel="noreferrer" className="btn btn-sm bg-[#25D366] text-ink hover:brightness-110"><Share2 size={15} />WhatsApp</a>
              </span>
            ) : <span className="text-sm text-mist">…</span>}
          </div>
        )
      })}
      </div>
    </section>
  )
}
