import { Link } from 'react-router'
import { useCallback, useEffect, useState } from 'react'
import { BellRing, ChevronDown, Plus, SlidersHorizontal } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { Empty, Initials, Loading, PageHeader } from '../../ui/PageHeader'
import * as api from './api'

export const euros = (c: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(c / 100).replace(/ | /g, ' ')
const METHODES: [string, string][] = [['especes', 'Espèces'], ['cheque', 'Chèque'], ['virement', 'Virement'], ['helloasso', 'HelloAsso'], ['autre', 'Autre']]

function Reglages({ teamId, s, onSaved }: { teamId: string; s: api.Settings | null; onSaved: () => void }) {
  const [saison, setSaison] = useState(s?.saison ?? '2026-2027')
  const [montant, setMontant] = useState(s ? String(s.montant_cents / 100) : '')
  const [url, setUrl] = useState(s?.helloasso_url ?? '')
  const [err, setErr] = useState<string | null>(null)
  const input = 'input mt-1.5'
  return (
    <details className="card group">
      <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
        <span className="flex items-center gap-2"><SlidersHorizontal size={17} className="text-rose" />Réglages de la cotisation</span>
        <ChevronDown size={18} className="text-mist transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="mt-4 space-y-3">
        <label className="label">Saison<input className={input} value={saison} maxLength={20} onChange={(e) => setSaison(e.target.value)} /></label>
        <label className="label">Montant (€)<input className={input} inputMode="decimal" value={montant} onChange={(e) => setMontant(e.target.value)} /></label>
        <label className="label">Lien HelloAsso (facultatif)<input className={input} value={url} placeholder="https://www.helloasso.com/…" onChange={(e) => setUrl(e.target.value)} /></label>
        {err && <p role="alert" className="text-sm text-rose">{err}</p>}
        <button className="btn-primary w-full" onClick={async () => {
          const cents = Math.round(Number(montant.replace(',', '.')) * 100)
          if (!Number.isFinite(cents) || cents < 0) { setErr('Montant invalide'); return }
          if (url && !/^https:\/\/(www\.)?helloasso\.com\//.test(url)) { setErr('Le lien doit être une page helloasso.com'); return }
          try { await api.saveSettings(teamId, { saison, montant_cents: cents, helloasso_url: url || null }); onSaved() } catch { setErr("L'enregistrement a échoué.") }
        }}>Enregistrer</button>
      </div>
    </details>
  )
}

export function CotisationsPage() {
  const { member } = useSession()
  const [s, setS] = useState<api.Settings | null | undefined>(undefined)
  const [mine, setMine] = useState<api.Payment[]>([])
  const [rows, setRows] = useState<api.Ligne[]>([])
  const [paying, setPaying] = useState<string | null>(null)
  const [montant, setMontant] = useState('')
  const [methode, setMethode] = useState('especes')
  const [msg, setMsg] = useState<string | null>(null)
  const isCoach = member?.role === 'coach'

  const load = useCallback(() => {
    if (!member) return
    api.getSettings(member.team_id).then(setS)
    if (member.role === 'coach') api.bilan(member.team_id).then(setRows)
    else api.myPayments(member.id).then(setMine)
  }, [member])
  useEffect(load, [load])
  if (!member || s === undefined) return <Loading />

  if (!isCoach) {
    if (!s) return <><PageHeader title="Ma cotisation" back="/equipe" /><Empty>Le montant de la cotisation n'est pas encore fixé.</Empty></>
    const paye = mine.reduce((n, p) => n + p.montant_cents, 0)
    const reste = Math.max(0, s.montant_cents - paye)
    return (
      <section className="space-y-4">
        <PageHeader title="Ma cotisation" kicker={`Saison ${s.saison}`} back="/equipe" />
        <div className="pitch space-y-4 rounded-[2rem] p-6 ring-1 ring-inset ring-line">
          <p className={`display text-3xl ${reste ? 'text-white' : 'text-win'}`}>{reste ? `Reste à payer : ${euros(reste)}` : 'Cotisation réglée ✅'}</p>
          <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-win" style={{ width: `${Math.min(100, (paye / Math.max(1, s.montant_cents)) * 100)}%` }} /></div>
          <p className="text-sm text-mist">Montant {euros(s.montant_cents)} · déjà payé {euros(paye)}</p>
        </div>
        {reste > 0 && s.helloasso_url && (
          <a href={s.helloasso_url} target="_blank" rel="noreferrer" className="btn-primary w-full">Payer en ligne avec HelloAsso</a>
        )}
        {mine.length > 0 && (
          <ul className="list-group text-sm">
            {mine.map((p) => <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3"><span>{new Date(p.paid_on).toLocaleDateString('fr-FR')} · {euros(p.montant_cents)} · {METHODES.find((m) => m[0] === p.methode)?.[1]}</span><Link to={`/recu/${p.id}`} className="shrink-0 text-sm font-semibold text-rose underline underline-offset-4">Reçu</Link></li>)}
          </ul>
        )}
        <p className="px-1 text-xs leading-relaxed text-mist">Un paiement en espèces, chèque ou virement apparaît ici dès qu'un dirigeant l'a enregistré.</p>
      </section>
    )
  }

  const totalReste = rows.reduce((n, r) => n + r.reste_cents, 0)
  return (
    <section className="space-y-4">
      <PageHeader title="Cotisations" kicker={s ? `Saison ${s.saison}` : undefined} back="/equipe" />
      {s && (() => {
        const ok = rows.filter((r) => r.reste_cents === 0).length
        return (
          <div className="pitch space-y-4 rounded-[2rem] p-6 ring-1 ring-inset ring-line">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-sm text-mist">Reste à encaisser</p>
                <p className="num text-5xl font-bold leading-none">{euros(totalReste)}</p>
              </div>
              <p className="text-right text-sm text-mist"><span className="num block text-3xl font-bold leading-none text-win">{ok}/{rows.length}</span>à jour</p>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-win" style={{ width: `${rows.length ? (ok / rows.length) * 100 : 0}%` }} /></div>
          </div>
        )
      })()}
      <Reglages teamId={member.team_id} s={s} onSaved={load} />
      {msg && <p role="status" className="rounded-2xl bg-win/15 p-3 text-sm text-win ring-1 ring-inset ring-win/30">{msg}</p>}
      <ul className="list-group">
        {[...rows].sort((a, b) => b.reste_cents - a.reste_cents).map((r) => (
          <li key={r.member_id} className="px-4 py-3.5">
            <div className="flex items-center gap-3">
              <Initials name={r.display_name} size={36} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{r.display_name}</span>
                <span className={`text-xs font-semibold ${r.reste_cents ? 'text-rose' : 'text-win'}`}>{r.reste_cents ? `reste ${euros(r.reste_cents)}` : 'À jour ✓'}</span>
              </span>
              {r.reste_cents > 0 && <button aria-label={`Relancer ${r.display_name}`} title="Relancer" className="rounded-full p-2.5 text-mist ring-1 ring-inset ring-line hover:bg-white/10 hover:text-white"
                onClick={async () => { await api.relancer(r.member_id); setMsg(`Rappel envoyé à ${r.display_name}`) }}><BellRing size={16} /></button>}
              <button aria-label={`Paiement reçu de ${r.display_name}`} title="Paiement reçu" className="rounded-full p-2.5 text-mist ring-1 ring-inset ring-line hover:bg-white/10 hover:text-white"
                onClick={() => { setPaying(paying === r.member_id ? null : r.member_id); setMontant(String(r.reste_cents / 100 || '')) }}><Plus size={16} /></button>
            </div>
            {paying === r.member_id && (
              <div className="mt-3 space-y-3 rounded-2xl bg-ink/50 p-4 ring-1 ring-inset ring-line">
                <label className="label">Montant reçu (€)<input inputMode="decimal" className="input mt-1.5" value={montant} onChange={(e) => setMontant(e.target.value)} /></label>
                <label className="label">Moyen<select className="input mt-1.5" value={methode} onChange={(e) => setMethode(e.target.value)}>
                  {METHODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
                <button className="btn-primary w-full" onClick={async () => {
                  const cents = Math.round(Number(montant.replace(',', '.')) * 100)
                  if (!cents || cents < 1) return
                  await api.addPayment(member.team_id, r.member_id, cents, methode); setPaying(null); setMontant(''); load()
                }}>Enregistrer le paiement</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="px-1 text-xs leading-relaxed text-mist">HelloAsso ne prévient pas l'appli automatiquement : quand un paiement en ligne arrive, enregistre-le ici avec « HelloAsso ».</p>
    </section>
  )
}
