import { useCallback, useEffect, useState } from 'react'
import { Download, Plus, X } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { Empty, Loading, PageHeader } from '../../ui/PageHeader'
import { euros } from '../cotisations/CotisationsPage'
import { listMembers } from '../members/api'
import * as api from './api'
import { recap, TAILLES, toCsvCommandes, type Commande } from './logic'
import { aujourdhui } from '../licences/logic'

/** Commandes groupées de tenues : le coach lance, chacune choisit sa taille, le coach exporte pour le fournisseur. */
export function TenuesPage() {
  const { member } = useSession()
  const [camps, setCamps] = useState<api.Campagne[] | null>(null)
  const [cmds, setCmds] = useState<Commande[]>([])
  const [noms, setNoms] = useState<Map<string, string>>(new Map())
  const [form, setForm] = useState(false)
  const isCoach = member?.role === 'coach'
  const load = useCallback(() => {
    if (!member) return
    api.listCampagnes(member.team_id).then(setCamps)
    api.listCommandes().then(setCmds)
  }, [member])
  useEffect(() => { load(); if (member) listMembers(member.team_id).then((l) => setNoms(new Map(l.map((m) => [m.id, m.display_name])))).catch(() => {}) }, [load, member])
  if (!member) return null
  if (!camps) return <Loading />
  const t = aujourdhui()

  return (
    <section className="space-y-5">
      <PageHeader title="Tenues" kicker="Commandes groupées" back="/equipe"
        action={isCoach && !form ? <button className="btn-primary btn-sm" onClick={() => setForm(true)}><Plus size={16} />Nouvelle commande</button> : undefined} />
      {form && <NouvelleCampagne teamId={member.team_id} onDone={() => { setForm(false); load() }} />}
      {camps.length === 0 && !form && <Empty>Aucune commande en cours.</Empty>}
      {camps.map((c) => {
        const ouverte = c.date_limite >= t
        const ids = new Set(c.articles.map((a) => a.id))
        const miennes = cmds.filter((x) => ids.has(x.article_id) && x.member_id === member.id)
        const toutes = cmds.filter((x) => ids.has(x.article_id))
        const r = recap(c.articles, toutes)
        return (
          <article key={c.id} className="card space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="display text-2xl">{c.titre}</h2>
                <p className={`text-sm ${ouverte ? 'text-mist' : 'text-loss'}`}>{ouverte ? `Commandes jusqu’au ${c.date_limite.split('-').reverse().join('/')}` : 'Commandes closes'}</p>
              </div>
              {isCoach && <button aria-label={`Supprimer ${c.titre}`} className="rounded-full p-1.5 text-mist hover:bg-white/10 hover:text-white"
                onClick={async () => { if (window.confirm('Supprimer cette commande et toutes les tailles saisies ?')) { await api.supprimerCampagne(c.id); load() } }}><X size={17} /></button>}
            </div>
            {member.role !== 'parent' && c.articles.map((a) => <ArticleForm key={a.id} a={a} ouverte={ouverte} memberId={member.id} onDone={load} />)}
            {miennes.length > 0 && (
              <div>
                <p className="eyebrow mb-2">Ma commande</p>
                <ul className="space-y-1.5">
                  {miennes.map((x) => {
                    const a = c.articles.find((y) => y.id === x.article_id)!
                    return (
                      <li key={x.id} className="flex items-center justify-between gap-2 rounded-xl bg-ink/40 px-3 py-2 text-sm">
                        <span className="min-w-0 truncate">{x.quantite} × {a.nom} · {x.taille}{x.flocage ? ` · « ${x.flocage} »` : ''}</span>
                        {ouverte && <button className="text-xs text-mist hover:text-white" onClick={async () => { await api.annulerCommande(x.id); load() }}>Annuler</button>}
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
            {isCoach && (
              <div className="space-y-2 border-t border-line pt-4">
                <p className="eyebrow">Récap fournisseur · {toutes.length} commande{toutes.length > 1 ? 's' : ''}</p>
                {r.lignes.length === 0 ? <p className="text-sm text-mist">Pas encore de commande.</p> : (
                  <ul className="text-sm">{r.lignes.map((l) => <li key={l.article + l.taille} className="flex justify-between py-0.5"><span>{l.article} · {l.taille}</span><b className="num text-base">{l.quantite}</b></li>)}</ul>
                )}
                <p className="text-sm">Total : <b>{euros(r.totalCents)}</b></p>
                {toutes.length > 0 && (
                  <button className="btn-ghost btn-sm" onClick={() => {
                    const el = document.createElement('a')
                    el.href = URL.createObjectURL(new Blob(['﻿' + toCsvCommandes(c.articles, toutes, noms)], { type: 'text/csv;charset=utf-8' }))
                    el.download = `${c.titre}.csv`; el.click()
                  }}><Download size={15} />Exporter pour le fournisseur</button>
                )}
              </div>
            )}
          </article>
        )
      })}
    </section>
  )
}

function ArticleForm({ a, ouverte, memberId, onDone }: { a: { id: string; nom: string; prix_cents: number }; ouverte: boolean; memberId: string; onDone: () => void }) {
  const [taille, setTaille] = useState('')
  const [qte, setQte] = useState(1)
  const [floc, setFloc] = useState('')
  const [err, setErr] = useState<string | null>(null)
  return (
    <div className="space-y-2 rounded-2xl bg-ink/40 p-4 ring-1 ring-inset ring-line">
      <p className="flex justify-between font-semibold"><span>{a.nom}</span><span className="text-mist">{euros(a.prix_cents)}</span></p>
      {ouverte && <>
        <div className="grid grid-cols-[1fr_5rem] gap-2">
          <label className="label">Taille<select aria-label={`Taille — ${a.nom}`} className="input mt-1" value={taille} onChange={(e) => setTaille(e.target.value)}>
            <option value="">Choisir</option>{TAILLES.map((x) => <option key={x}>{x}</option>)}
          </select></label>
          <label className="label">Qté<input aria-label={`Quantité — ${a.nom}`} className="input mt-1" inputMode="numeric" value={qte} onChange={(e) => setQte(Math.min(10, Math.max(1, Number(e.target.value.replace(/\D/g, '')) || 1)))} /></label>
        </div>
        <label className="label">Flocage (facultatif)<input aria-label={`Flocage — ${a.nom}`} className="input mt-1" maxLength={20} value={floc} onChange={(e) => setFloc(e.target.value)} placeholder="Nom ou numéro" /></label>
        {err && <p role="alert" className="text-sm text-rose">{err}</p>}
        <button className="btn-primary btn-sm w-full" aria-label={`Commander ${a.nom}`} onClick={async () => {
          if (!taille) { setErr('Choisis une taille'); return }
          try { await api.commander({ article_id: a.id, member_id: memberId, taille, quantite: qte, flocage: floc.trim() || null }); setTaille(''); setQte(1); setFloc(''); setErr(null); onDone() }
          catch { setErr("La commande n'est pas passée, réessaie.") }
        }}>Commander</button>
      </>}
    </div>
  )
}

function NouvelleCampagne({ teamId, onDone }: { teamId: string; onDone: () => void }) {
  const [titre, setTitre] = useState('')
  const [date, setDate] = useState('')
  const [arts, setArts] = useState([{ nom: '', prix: '' }])
  const [err, setErr] = useState<string | null>(null)
  return (
    <div className="card space-y-3">
      <p className="display text-xl">Nouvelle commande groupée</p>
      <label className="label">Titre<input className="input mt-1.5" maxLength={60} value={titre} onChange={(e) => setTitre(e.target.value)} placeholder="Survêtements saison 2027" /></label>
      <label className="label">Date limite<input type="date" className="input mt-1.5" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      {arts.map((x, i) => (
        <div key={i} className="grid grid-cols-[1fr_6rem] gap-2">
          <label className="label">{`Article ${i + 1}`}<input className="input mt-1.5" maxLength={40} value={x.nom} onChange={(e) => setArts(arts.map((y, j) => (j === i ? { ...y, nom: e.target.value } : y)))} /></label>
          <label className="label">{`Prix ${i + 1} (€)`}<input className="input mt-1.5" inputMode="decimal" value={x.prix} onChange={(e) => setArts(arts.map((y, j) => (j === i ? { ...y, prix: e.target.value } : y)))} /></label>
        </div>
      ))}
      <button className="btn-ghost btn-sm" onClick={() => setArts([...arts, { nom: '', prix: '' }])}><Plus size={15} />Autre article</button>
      {err && <p role="alert" className="text-sm text-rose">{err}</p>}
      <div className="flex gap-2">
        <button className="btn-ghost flex-1" onClick={onDone}>Annuler</button>
        <button className="btn-primary flex-1" onClick={async () => {
          const articles = arts.filter((a) => a.nom.trim()).map((a) => ({ nom: a.nom.trim(), prix_cents: Math.round(Number(a.prix.replace(',', '.') || 0) * 100) }))
          if (!titre.trim() || !date || articles.length === 0 || articles.some((a) => !Number.isFinite(a.prix_cents) || a.prix_cents < 0)) { setErr('Indique un titre, une date limite et au moins un article avec son prix'); return }
          try { await api.creerCampagne(teamId, { titre: titre.trim(), date_limite: date, articles }); onDone() } catch { setErr("La création a échoué, réessaie.") }
        }}>Lancer la commande</button>
      </div>
    </div>
  )
}
