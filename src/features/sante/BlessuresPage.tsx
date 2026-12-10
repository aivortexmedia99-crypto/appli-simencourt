import { useCallback, useEffect, useState } from 'react'
import { Phone } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { Empty, Initials, Loading, PageHeader } from '../../ui/PageHeader'
import { listMembers } from '../members/api'
import { declarerBlessure, ETAPES, listBlessures, listUrgences, majBlessure, ZONES, zoneLabel, type Blessure, type UrgenceLigne } from './api'

const jm = (d: string) => d.split('-').reverse().join('/')

/** Blessures et étapes de reprise. La joueuse déclare, le staff suit ; contacts d'urgence pour le staff. */
export function BlessuresPage() {
  const { member } = useSession()
  const [list, setList] = useState<Blessure[] | null>(null)
  const [noms, setNoms] = useState<Map<string, string>>(new Map())
  const [urg, setUrg] = useState<UrgenceLigne[]>([])
  const [zone, setZone] = useState('cheville')
  const [desc, setDesc] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const coach = member?.role === 'coach'
  const load = useCallback(() => { listBlessures().then(setList).catch(() => setList([])) }, [])
  useEffect(() => {
    load()
    if (member) listMembers(member.team_id).then((l) => setNoms(new Map(l.map((m) => [m.id, m.display_name])))).catch(() => {})
    if (coach) listUrgences().then(setUrg).catch(() => {})
  }, [load, member, coach])
  if (!member) return null
  if (!list) return <Loading />
  const actives = list.filter((b) => b.etape !== 'apte')

  return (
    <section className="space-y-5">
      <PageHeader title="Santé" kicker={coach ? `${actives.length} blessée${actives.length > 1 ? 's' : ''} en ce moment` : 'Blessures et reprise'} back="/equipe" />
      {actives.length === 0 && <Empty>Personne n’est blessée. 💪</Empty>}
      {actives.length > 0 && (
        <ul className="space-y-3">
          {actives.map((b) => (
            <li key={b.id} className="card space-y-2">
              <div className="flex items-center gap-3">
                <Initials name={noms.get(b.member_id) ?? '?'} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{noms.get(b.member_id) ?? 'Moi'}</span>
                  <span className="block text-xs text-mist">{zoneLabel(b.zone)} · depuis le {jm(b.debut)}</span>
                </span>
              </div>
              {b.description && <p className="text-sm text-white/85">{b.description}</p>}
              {coach ? (
                <div className="grid grid-cols-2 gap-2">
                  <label className="label">Étape<select aria-label={`Étape — ${noms.get(b.member_id) ?? '?'}`} className="input mt-1" value={b.etape}
                    onChange={async (e) => { await majBlessure(b.id, { etape: e.target.value }); load() }}>{ETAPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
                  <label className="label">Retour prévu<input type="date" className="input mt-1" value={b.retour_prevu ?? ''} onChange={async (e) => { await majBlessure(b.id, { retour_prevu: e.target.value || null }); load() }} /></label>
                </div>
              ) : <p className="text-sm"><b>{ETAPES.find((x) => x[0] === b.etape)?.[1]}</b>{b.retour_prevu ? ` · retour prévu le ${jm(b.retour_prevu)}` : ''}</p>}
            </li>
          ))}
        </ul>
      )}

      {member.role !== 'parent' && (
        <div className="card space-y-3">
          <p className="display text-xl">Je suis blessée</p>
          <label className="label">Zone<select className="input mt-1.5" value={zone} onChange={(e) => setZone(e.target.value)}>{ZONES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label className="label">Que s’est-il passé ? (facultatif)<textarea className="input mt-1.5 resize-y" rows={2} maxLength={300} value={desc} onChange={(e) => setDesc(e.target.value)} /></label>
          {msg && <p role="status" className="text-sm">{msg}</p>}
          <button className="btn-primary w-full" onClick={async () => {
            try { await declarerBlessure(member.id, zone, desc.trim()); setDesc(''); setMsg('Le staff est au courant. Prends soin de toi 🙏'); load() } catch { setMsg("La déclaration n'est pas passée, réessaie.") }
          }}>Déclarer ma blessure</button>
          <p className="text-xs text-mist">Visible seulement par toi et le staff. En cas de choc à la tête, pas de reprise sans avis médical.</p>
        </div>
      )}

      {coach && urg.length > 0 && (
        <div>
          <h3 className="eyebrow mb-2 px-1">Contacts d’urgence</h3>
          <ul className="list-group">
            {urg.filter((u) => u.contact_tel).map((u) => (
              <li key={u.member_id} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{noms.get(u.member_id) ?? '?'}</span>
                  <span className="block truncate text-xs text-mist">{u.contact_nom}{u.lien ? ` (${u.lien})` : ''}{u.infos ? ` · ${u.infos}` : ''}</span>
                </span>
                <a href={`tel:${u.contact_tel.replace(/[^0-9+]/g, '')}`} aria-label={`Appeler le contact de ${noms.get(u.member_id) ?? '?'}`} className="btn-primary btn-sm !px-3"><Phone size={15} /></a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
