import { useCallback, useEffect, useState } from 'react'
import { useSession } from '../auth/AuthProvider'
import * as api from './api'

export const euros = (c: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(c / 100).replace(/ | /g, ' ')
const METHODES: [string, string][] = [['especes', 'Espèces'], ['cheque', 'Chèque'], ['virement', 'Virement'], ['helloasso', 'HelloAsso'], ['autre', 'Autre']]

function Reglages({ teamId, s, onSaved }: { teamId: string; s: api.Settings | null; onSaved: () => void }) {
  const [saison, setSaison] = useState(s?.saison ?? '2026-2027')
  const [montant, setMontant] = useState(s ? String(s.montant_cents / 100) : '')
  const [url, setUrl] = useState(s?.helloasso_url ?? '')
  const [err, setErr] = useState<string | null>(null)
  const input = 'mt-1 w-full rounded-xl bg-white px-3 py-2 text-navy'
  return (
    <details className="rounded-xl bg-navy-light p-3">
      <summary className="font-semibold">Réglages de la cotisation</summary>
      <div className="mt-2 space-y-2">
        <label className="block text-sm">Saison<input className={input} value={saison} maxLength={20} onChange={(e) => setSaison(e.target.value)} /></label>
        <label className="block text-sm">Montant (€)<input className={input} inputMode="decimal" value={montant} onChange={(e) => setMontant(e.target.value)} /></label>
        <label className="block text-sm">Lien HelloAsso (facultatif)<input className={input} value={url} placeholder="https://www.helloasso.com/…" onChange={(e) => setUrl(e.target.value)} /></label>
        {err && <p role="alert" className="text-sm text-rose">{err}</p>}
        <button className="w-full rounded-xl bg-rose py-2 font-semibold" onClick={async () => {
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
  if (!member || s === undefined) return <p className="text-white/60">Chargement…</p>

  if (!isCoach) {
    if (!s) return <p>Le montant de la cotisation n'est pas encore fixé.</p>
    const paye = mine.reduce((n, p) => n + p.montant_cents, 0)
    const reste = Math.max(0, s.montant_cents - paye)
    return (
      <section className="space-y-4">
        <h2 className="text-xl font-bold">Ma cotisation {s.saison}</h2>
        <div className="rounded-2xl bg-navy-light p-4">
          <p>Montant : {euros(s.montant_cents)} · Déjà payé : {euros(paye)}</p>
          <p className={`mt-1 text-lg font-bold ${reste ? 'text-rose' : 'text-emerald-400'}`}>{reste ? `Reste à payer : ${euros(reste)}` : 'Cotisation réglée ✅'}</p>
        </div>
        {reste > 0 && s.helloasso_url && (
          <a href={s.helloasso_url} target="_blank" rel="noreferrer" className="block rounded-xl bg-rose py-3 text-center font-semibold">Payer en ligne avec HelloAsso</a>
        )}
        {mine.length > 0 && (
          <ul className="rounded-xl bg-navy-light p-3 text-sm">
            {mine.map((p) => <li key={p.id}>{new Date(p.paid_on).toLocaleDateString('fr-FR')} · {euros(p.montant_cents)} · {METHODES.find((m) => m[0] === p.methode)?.[1]}</li>)}
          </ul>
        )}
        <p className="text-xs text-white/50">Un paiement en espèces, chèque ou virement apparaît ici dès qu'un dirigeant l'a enregistré.</p>
      </section>
    )
  }

  const totalReste = rows.reduce((n, r) => n + r.reste_cents, 0)
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold">Cotisations {s?.saison ?? ''}</h2>
      <Reglages teamId={member.team_id} s={s} onSaved={load} />
      {s && <p className="text-sm text-white/70">Reste à encaisser : <b>{euros(totalReste)}</b> · {rows.filter((r) => r.reste_cents === 0).length}/{rows.length} à jour</p>}
      {msg && <p role="status" className="text-sm text-emerald-400">{msg}</p>}
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.member_id} className="rounded-xl bg-navy-light p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{r.display_name}</span>
              <span className={r.reste_cents ? 'text-rose' : 'text-emerald-400'}>{r.reste_cents ? `reste ${euros(r.reste_cents)}` : '✅'}</span>
            </div>
            <div className="mt-2 flex gap-2 text-sm">
              <button aria-label={`Paiement reçu de ${r.display_name}`} className="rounded-lg bg-white/10 px-3 py-1" onClick={() => { setPaying(r.member_id); setMontant(String(r.reste_cents / 100 || '')) }}>+ Paiement reçu</button>
              {r.reste_cents > 0 && <button aria-label={`Relancer ${r.display_name}`} className="rounded-lg bg-white/10 px-3 py-1"
                onClick={async () => { await api.relancer(r.member_id); setMsg(`Rappel envoyé à ${r.display_name}`) }}>Relancer</button>}
            </div>
            {paying === r.member_id && (
              <div className="mt-2 space-y-2">
                <label className="block text-sm">Montant reçu (€)<input inputMode="decimal" className="mt-1 w-full rounded-lg bg-white px-3 py-2 text-navy" value={montant} onChange={(e) => setMontant(e.target.value)} /></label>
                <label className="block text-sm">Moyen<select className="mt-1 w-full rounded-lg bg-white px-3 py-2 text-navy" value={methode} onChange={(e) => setMethode(e.target.value)}>
                  {METHODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
                <button className="w-full rounded-lg bg-rose py-2 font-semibold" onClick={async () => {
                  const cents = Math.round(Number(montant.replace(',', '.')) * 100)
                  if (!cents || cents < 1) return
                  await api.addPayment(member.team_id, r.member_id, cents, methode); setPaying(null); setMontant(''); load()
                }}>Enregistrer le paiement</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="text-xs text-white/50">HelloAsso ne prévient pas l'appli automatiquement : quand un paiement en ligne arrive, enregistre-le ici avec « HelloAsso ».</p>
    </section>
  )
}
