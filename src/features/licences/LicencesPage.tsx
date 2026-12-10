import { useEffect, useState } from 'react'
import { useSession } from '../auth/AuthProvider'
import { Empty, Initials, Loading, PageHeader } from '../../ui/PageHeader'
import { listLicences, validerLicence, type LigneLicence } from './api'
import { aujourdhui, statutCertificat, STATUT_CLASSES } from './logic'

/** Coach : suivi des licences et des certificats médicaux de l'effectif. */
export function LicencesPage() {
  const { member } = useSession()
  const [list, setList] = useState<LigneLicence[] | null>(null)
  const isCoach = member?.role === 'coach'
  useEffect(() => { if (member && isCoach) listLicences(member.team_id).then(setList) }, [member, isCoach])
  if (!member) return null
  if (!isCoach) return <><PageHeader title="Licences" back="/equipe" /><Empty>Réservé aux coachs et dirigeants.</Empty></>
  if (!list) return <Loading />
  const t = aujourdhui()
  const ordre = { expire: 0, manquant: 1, bientot: 2, ok: 3 }
  const tri = [...list].sort((a, b) => ordre[statutCertificat(a.certificat_jusquau, t).code] - ordre[statutCertificat(b.certificat_jusquau, t).code])
  return (
    <section className="space-y-5">
      <PageHeader title="Licences" kicker={`${list.filter((l) => l.validee).length} / ${list.length} licences validées`} back="/equipe" />
      {list.length === 0 ? <Empty>Aucune joueuse pour l'instant.</Empty> : (
        <ul className="list-group">
          {tri.map((l) => {
            const s = statutCertificat(l.certificat_jusquau, t)
            return (
              <li key={l.member_id} className="flex items-center gap-3 px-4 py-3">
                <Initials name={l.display_name} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{l.display_name}</span>
                  <span className="block truncate text-xs text-mist">{l.numero ? `Licence ${l.numero}` : 'N° de licence non renseigné'}</span>
                  <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${STATUT_CLASSES[s.code]}`}>{s.label}</span>
                </span>
                <label className="flex shrink-0 flex-col items-center gap-1 text-[11px] text-mist">
                  <input type="checkbox" className="switch" aria-label={`Licence validée — ${l.display_name}`} checked={l.validee}
                    onChange={async (e) => {
                      const v = e.target.checked
                      setList((x) => x!.map((y) => (y.member_id === l.member_id ? { ...y, validee: v } : y)))
                      await validerLicence(l.member_id, v).catch(() => setList((x) => x!.map((y) => (y.member_id === l.member_id ? { ...y, validee: !v } : y))))
                    }} />
                  Validée
                </label>
              </li>
            )
          })}
        </ul>
      )}
      <p className="px-1 text-xs text-mist">Chaque joueuse renseigne sa licence et son certificat dans Réglages. Rappels automatiques à J-30, J-7 et le jour J.</p>
    </section>
  )
}
