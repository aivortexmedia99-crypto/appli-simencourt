import { useCallback, useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { Empty, Loading, PageHeader } from '../../ui/PageHeader'
import { euros } from '../cotisations/CotisationsPage'
import * as api from './api'
import { voitTresorerie } from '../../lib/bureau'
import { CATEGORIES, catLabel, toCsv, totaux, type Ligne } from './logic'

/** Trésorerie du club : recettes et dépenses, cotisations comprises (coach / dirigeants). */
export function TresoreriePage() {
  const { member } = useSession()
  const [lignes, setLignes] = useState<Ligne[] | null>(null)
  const [cotis, setCotis] = useState(0)
  const [sens, setSens] = useState<'recette' | 'depense'>('recette')
  const [libelle, setLibelle] = useState('')
  const [montant, setMontant] = useState('')
  const [categorie, setCategorie] = useState('buvette')
  const [jour, setJour] = useState(new Date().toISOString().slice(0, 10))
  const [err, setErr] = useState<string | null>(null)
  const autorise = voitTresorerie(member)
  const load = useCallback(() => {
    if (!member || !autorise) return
    api.listFinances(member.team_id).then(setLignes)
    api.totalCotisations(member.team_id).then(setCotis).catch(() => {})
  }, [member, autorise])
  useEffect(load, [load])

  if (!member) return null
  if (!autorise) return <><PageHeader title="Trésorerie" back="/equipe" /><Empty>Réservé au président, au vice-président et à la trésorière.</Empty></>
  if (!lignes) return <Loading />
  const t = totaux(lignes, cotis)

  return (
    <section className="space-y-5">
      <PageHeader title="Trésorerie" kicker="Saison en cours" back="/equipe" />
      <div className="pitch space-y-3 rounded-[2rem] p-6 ring-1 ring-inset ring-line">
        <p className="text-sm text-mist">Solde</p>
        <p className={`num text-5xl font-bold leading-none ${t.solde < 0 ? 'text-loss' : ''}`}>{euros(t.solde)}</p>
        <p className="text-sm text-mist">Recettes <span className="text-win">{euros(t.recettes)}</span> · dépenses <span className="text-white">{euros(t.depenses)}</span></p>
      </div>

      <div className="card space-y-3">
        <p className="display text-xl">Nouvelle opération</p>
        <div className="flex gap-1 rounded-2xl bg-ink/60 p-1 ring-1 ring-inset ring-line">
          {([['recette', 'Recette'], ['depense', 'Dépense']] as const).map(([v, l]) => (
            <button key={v} type="button" aria-pressed={sens === v} onClick={() => setSens(v)}
              className={`flex-1 rounded-xl py-2 text-sm font-semibold transition-all duration-200 ${sens === v ? 'bg-rose text-white' : 'text-mist hover:text-white'}`}>{l}</button>
          ))}
        </div>
        <label className="label">Libellé<input className="input mt-1.5" maxLength={80} value={libelle} onChange={(e) => setLibelle(e.target.value)} placeholder="Buvette du match, ballons…" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="label">Montant (€)<input className="input mt-1.5" inputMode="decimal" value={montant} onChange={(e) => setMontant(e.target.value)} /></label>
          <label className="label">Date<input type="date" className="input mt-1.5" value={jour} onChange={(e) => setJour(e.target.value)} /></label>
        </div>
        <label className="label">Catégorie
          <select className="input mt-1.5" value={categorie} onChange={(e) => setCategorie(e.target.value)}>
            {CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        {err && <p role="alert" className="text-sm text-rose">{err}</p>}
        <button className="btn-primary w-full" onClick={async () => {
          const cents = Math.round(Number(montant.replace(',', '.')) * 100)
          if (!libelle.trim() || !Number.isFinite(cents) || cents < 1) { setErr('Indique un libellé et un montant'); return }
          try {
            await api.addFinance({ team_id: member.team_id, jour, libelle: libelle.trim(), categorie, sens, montant_cents: cents })
            setLibelle(''); setMontant(''); setErr(null); load()
          } catch { setErr("L'enregistrement a échoué, réessaie.") }
        }}>Ajouter</button>
      </div>

      <div>
        <h3 className="eyebrow mb-2 px-1">Par catégorie</h3>
        <ul className="list-group">
          {t.parCategorie.map(([c, v]) => (
            <li key={c} className="flex justify-between px-5 py-3 text-sm"><span>{catLabel(c)}</span><span className={`num text-base font-bold ${v < 0 ? 'text-white/80' : 'text-win'}`}>{euros(v)}</span></li>
          ))}
        </ul>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between px-1">
          <h3 className="eyebrow">Opérations</h3>
          {lignes.length > 0 && (
            <button className="flex items-center gap-1 text-sm text-mist hover:text-white" onClick={() => {
              const a = document.createElement('a')
              a.href = URL.createObjectURL(new Blob(['﻿' + toCsv(lignes)], { type: 'text/csv;charset=utf-8' }))
              a.download = 'tresorerie-simencourt.csv'; a.click()
            }}><Download size={15} />Exporter</button>
          )}
        </div>
        {lignes.length === 0 ? <Empty>Aucune opération pour l'instant.</Empty> : (
          <ul className="list-group">
            {lignes.map((l) => (
              <li key={l.id} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{l.libelle}</span>
                  <span className="text-xs text-mist">{l.jour.split('-').reverse().join('/')} · {catLabel(l.categorie)}</span>
                </span>
                <span className={`num text-base font-bold ${l.sens === 'recette' ? 'text-win' : ''}`}>{l.sens === 'recette' ? '+' : '−'}{euros(l.montant_cents)}</span>
                <button aria-label={`Supprimer ${l.libelle}`} className="rounded-full p-1.5 text-mist hover:bg-white/10 hover:text-white"
                  onClick={async () => { if (window.confirm('Supprimer cette opération ?')) { await api.deleteFinance(l.id); load() } }}><X size={16} /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="px-1 text-xs text-mist">Les cotisations enregistrées dans « Cotisations » sont comptées automatiquement.</p>
    </section>
  )
}
