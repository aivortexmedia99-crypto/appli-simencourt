import { useEffect, useState } from 'react'
import { useParams, useSearchParams, Link } from 'react-router'
import { CalendarDays, MapPin } from 'lucide-react'
import { formatKickoff } from '../../lib/dates'
import { Empty, Initials, Loading } from '../../ui/PageHeader'
import { Reseaux } from '../club/Reseaux'
import { getPagePublique, laisserMessage, logoUrl, postuler, pronostiquerPublic, type Direct, type MatchPublic, type PagePublic, sAbonner } from './api'
import { POSTES } from '../fiche/MaFiche'
import { currentMinute } from '../match/logic'

/** Page des supporters, sans compte : prochain match, résultats, classement. */
export function PagePublique() {
  const { slug = '' } = useParams()
  const [p, setP] = useState<PagePublic | null | undefined>(undefined)
  useEffect(() => { getPagePublique(slug).then(setP).catch(() => setP(null)) }, [slug])
  const enDirect = !!p?.direct
  const [tousResultats, setTousResultats] = useState(false)
  // Pendant un match, la page se met à jour toute seule toutes les 30 secondes.
  useEffect(() => {
    if (!enDirect) return
    const t = setInterval(() => { getPagePublique(slug).then((x) => { if (x) setP(x) }).catch(() => {}) }, 30000)
    return () => clearInterval(t)
  }, [enDirect, slug])
  if (p === undefined) return <Loading />
  if (p === null) return <Empty>Cette page n'est pas disponible.</Empty>
  const us = p.classement.find((l) => l.is_us)?.name
  return (
    <div className="space-y-8 text-left">
      {p.direct && <ScoreDirect d={p.direct} />}
      {p.prochain && !p.direct && (
        <section className="pitch space-y-4 rounded-[2rem] p-6 ring-1 ring-inset ring-line">
          <p className="eyebrow">Prochain match</p>
          <h2 className="display text-[2.4rem]">{p.prochain.opponent}</h2>
          <p className="chip w-fit">{p.prochain.is_home ? 'À domicile' : 'À l’extérieur'}</p>
          <ul className="space-y-1.5 text-sm text-white/85">
            <li className="flex items-center gap-2"><CalendarDays size={16} className="text-rose" />{formatKickoff(p.prochain.starts_at)}</li>
            {p.prochain.location && <li className="flex items-start gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-rose" />{p.prochain.location}</li>}
          </ul>
        </section>
      )}

      {p.actus && p.actus.length > 0 && (
        <section className="space-y-3">
          <h3 className="eyebrow px-1">Actus du club</h3>
          {p.actus.map((a) => (
            <article key={a.created_at + a.titre} className="card space-y-1.5">
              <p className="text-xs text-mist">{new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long' }).format(new Date(a.created_at))}</p>
              <h2 className="text-lg font-semibold">{a.titre}</h2>
              <p className="whitespace-pre-wrap break-words text-white/85">{a.texte}</p>
            </article>
          ))}
        </section>
      )}
      {p.prochain && !p.direct && <PronoSupporter slug={slug} adversaire={p.prochain.opponent ?? 'Adversaire'} classement={p.pronos ?? []} />}

      {p.a_venir.length > 1 && <Calendrier matchs={p.a_venir.slice(1)} />}

      {p.resultats.length > 0 && (
        <section>
          <h3 className="display mb-3 px-1 text-2xl">Derniers résultats</h3>
          <ul className="list-group">
            {(tousResultats ? p.resultats : p.resultats.slice(0, 5)).map((r, i) => (
              <li key={i} className="flex items-center gap-2 px-4 py-3 text-[13px]">
                <span className={`flex-1 truncate ${r.home === us ? 'font-bold' : 'text-white/80'}`}>{r.home}</span>
                <span className="num shrink-0 rounded-xl bg-white/[0.08] px-3 py-1 text-lg font-bold">{r.home_score} - {r.away_score}</span>
                <span className={`flex-1 truncate text-right ${r.away === us ? 'font-bold' : 'text-white/80'}`}>{r.away}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {p.resultats.length > 5 && !tousResultats && (
        <button className="-mt-5 w-full py-2 text-sm text-mist hover:text-white" onClick={() => setTousResultats(true)}>Voir les {p.resultats.length} résultats</button>
      )}

      {p.classement.length > 0 && (
        <section>
          <h3 className="display mb-1 px-1 text-2xl">Classement</h3>
          {p.poule && <p className="mb-3 px-1 text-xs text-mist">{p.poule}</p>}
          <ul className="list-group">
            {p.classement.map((l) => (
              <li key={l.rang} className={`flex items-center gap-3 px-4 py-2.5 text-sm ${l.is_us ? 'bg-rose/15 font-bold' : ''}`}>
                <span className="num w-6 text-center text-base text-mist">{l.rang}</span>
                <Initials name={l.name} size={28} us={l.is_us} />
                <span className="flex-1 truncate">{l.name}</span>
                <span className="num text-xl font-bold">{l.pts}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {p.videos && p.videos.length > 0 && (
        <section>
          <h3 className="display mb-3 px-1 text-2xl">Temps forts</h3>
          <ul className="space-y-2">
            {p.videos.map((v) => (
              <li key={v.url}><a href={v.url} target="_blank" rel="noopener noreferrer" className="card flex items-center gap-3 !p-4 hover:bg-white/[0.07]">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose text-lg">▶</span>
                <span className="min-w-0"><span className="block truncate font-semibold">{v.titre}</span><span className="block text-xs text-mist">{v.opponent ? `vs ${v.opponent}` : ''}</span></span>
              </a></li>
            ))}
          </ul>
        </section>
      )}

      <LivreOr slug={slug} messages={p.livre_or ?? []} />

      <ViensEssayer slug={slug} />
      <InscriptionLettre slug={slug} />

      {p.sponsors && p.sponsors.length > 0 && (
        <section>
          <p className="eyebrow mb-3 px-1">Nos partenaires</p>
          <ul className="grid grid-cols-3 gap-3">
            {p.sponsors.map((s) => {
              const contenu = s.logo_path
                ? <img src={logoUrl(s.logo_path)} alt={s.nom} className="h-16 w-full object-contain" />
                : <span className="text-center text-sm font-semibold">{s.nom}</span>
              return (
                <li key={s.nom}>
                  {s.url
                    ? <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.nom} className="flex h-24 items-center justify-center rounded-2xl bg-white/95 p-3 text-ink transition-all duration-200 hover:scale-[1.03]">{contenu}</a>
                    : <span className="flex h-24 items-center justify-center rounded-2xl bg-white/95 p-3 text-ink">{contenu}</span>}
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section>
        <p className="eyebrow mb-3 px-1">Suivez le club</p>
        <Reseaux />
      </section>
      <p className="pb-4 text-center text-xs text-mist"><Link to="/confidentialite" className="underline underline-offset-4">Confidentialité</Link></p>
    </div>
  )
}

function ScoreDirect({ d }: { d: Direct }) {
  const fini = d.statut === 'termine'
  const minute = currentMinute({ event_id: '', status: d.statut, period_started_at: d.period_started_at, duree: d.duree, comp_match_id: null }, new Date())
  const adv = d.opponent ?? 'Adversaire'
  const [g, dr] = d.is_home === false ? [{ n: adv, s: d.adverse }, { n: 'Simencourt', s: d.nous }] : [{ n: 'Simencourt', s: d.nous }, { n: adv, s: d.adverse }]
  return (
    <section className="pitch space-y-5 rounded-[2rem] p-6 text-center ring-1 ring-inset ring-rose/40" aria-live="polite">
      <div className="flex items-center justify-center gap-2">
        {!fini && <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose" /></span>}
        <p className="eyebrow">{fini ? 'Score final' : 'En direct'}</p>
        {!fini && <p className="num text-lg font-bold text-rose">{d.statut === 'mi_temps' ? 'Mi-temps' : `${minute}'`}</p>}
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <span className="line-clamp-2 text-sm font-semibold">{g.n}</span>
        <span className="num text-6xl font-bold leading-none" aria-label={`Score : Simencourt ${d.nous}, ${adv} ${d.adverse}`}>{g.s} - {dr.s}</span>
        <span className="line-clamp-2 text-sm font-semibold">{dr.n}</span>
      </div>
      {d.buts.some((b) => b.nous) && (
        <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-white/85">
          {d.buts.filter((b) => b.nous).map((b, i) => <li key={i}>{`⚽ ${b.nom ?? 'But'} ${b.minute}'`}</li>)}
        </ul>
      )}
    </section>
  )
}

const moisDe = (iso: string) => { const m = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', month: 'long', year: 'numeric' }).format(new Date(iso)); return m[0].toUpperCase() + m.slice(1) }
const COMPET: Record<string, string> = { championnat: 'Championnat', coupe: 'Coupe', amical: 'Amical' }

/** Tous les matchs à venir de la saison, mois par mois. */
function Calendrier({ matchs }: { matchs: MatchPublic[] }) {
  const mois: [string, MatchPublic[]][] = []
  for (const m of matchs) { const k = moisDe(m.starts_at); const g = mois.find((x) => x[0] === k); if (g) g[1].push(m); else mois.push([k, [m]]) }
  return (
    <section className="space-y-4">
      <h3 className="display px-1 text-2xl">Calendrier</h3>
      {mois.map(([k, ms]) => (
        <div key={k}>
          <h4 className="eyebrow mb-2 px-1">{k}</h4>
          <ul className="list-group">
            {ms.map((m) => (
              <li key={m.starts_at} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{m.is_home ? 'vs' : '@'} {m.opponent}</span>
                  {m.competition && <span className="block text-xs text-mist">{COMPET[m.competition] ?? m.competition} · {m.is_home ? 'Domicile' : 'Extérieur'}</span>}
                </span>
                <span className="shrink-0 text-right text-mist">{formatKickoff(m.starts_at)}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}

const MESSAGES_ERREUR: Record<string, string> = {
  contact_invalide: 'Indique un numéro de téléphone ou une adresse e-mail valide.',
  trop_de_demandes: 'Beaucoup de demandes en ce moment : réessaie dans une heure.',
  consentement_requis: 'Coche la case pour que le club puisse te recontacter.',
}

/** Formulaire de recrutement, sans compte : la demande arrive au coach. */
function ViensEssayer({ slug }: { slug: string }) {
  const [params] = useSearchParams()
  const m = params.get('marraine')
  const marraine = m && /^[0-9a-f-]{36}$/i.test(m) ? m : null
  const [f, setF] = useState({ prenom: '', nom: '', contact: '', poste: '', message: '', consentement: false })
  const [piege, setPiege] = useState('')
  const [etat, setEtat] = useState<'saisie' | 'envoi' | 'merci'>('saisie')
  const [err, setErr] = useState<string | null>(null)
  if (etat === 'merci') return (
    <section className="card space-y-2 text-center">
      <p className="display text-2xl">Merci {f.prenom} ! 🙌</p>
      <p className="text-sm text-white/85">Le coach a bien reçu ta demande et te recontacte très vite.</p>
    </section>
  )
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  return (
    <section id="viens-essayer" className="card space-y-3">
      <p className="eyebrow">Rejoindre l’équipe</p>
      {marraine && <p className="rounded-xl bg-rose/15 px-3 py-2 text-sm">💜 Une joueuse de l’équipe t’a invitée : on a hâte de te rencontrer !</p>}
      <h3 className="display text-3xl">Viens essayer !</h3>
      <p className="text-sm text-white/85">Débutante ou confirmée, viens t’entraîner avec nous un mercredi ou un vendredi soir.</p>
      <div className="grid grid-cols-2 gap-2">
        <label className="label">Prénom<input className="input mt-1" maxLength={40} autoComplete="given-name" value={f.prenom} onChange={set('prenom')} /></label>
        <label className="label">Nom<input className="input mt-1" maxLength={40} autoComplete="family-name" value={f.nom} onChange={set('nom')} /></label>
      </div>
      <label className="label">Téléphone ou e-mail<input className="input mt-1" maxLength={80} autoComplete="tel" value={f.contact} onChange={set('contact')} /></label>
      <label className="label">Poste
        <select className="input mt-1" value={f.poste} onChange={set('poste')}><option value="">Peu importe</option>{POSTES.map((x) => <option key={x}>{x}</option>)}</select>
      </label>
      <label className="label">Un mot pour le coach (facultatif)<textarea className="input mt-1 resize-y" rows={2} maxLength={600} value={f.message} onChange={set('message')} /></label>
      <input aria-hidden tabIndex={-1} autoComplete="off" className="hidden" value={piege} onChange={(e) => setPiege(e.target.value)} name="site" />
      <label className="flex items-start gap-3 text-sm text-white/85">
        <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-rose" checked={f.consentement} onChange={(e) => setF({ ...f, consentement: e.target.checked })} />
        J’accepte que le club me recontacte. Mes coordonnées ne servent qu’à ça et sont effacées au bout de 6 mois.
      </label>
      {err && <p role="alert" className="text-sm text-rose">{err}</p>}
      <button className="btn-primary w-full" disabled={etat === 'envoi'} onClick={async () => {
        if (piege) { setEtat('merci'); return }
        if (!f.prenom.trim() || !f.contact.trim()) { setErr('Indique ton prénom et un moyen de te contacter.'); return }
        if (!f.consentement) { setErr(MESSAGES_ERREUR.consentement_requis); return }
        setEtat('envoi'); setErr(null)
        try { await postuler(slug, f, marraine); setEtat('merci') }
        catch (e) { setEtat('saisie'); setErr(MESSAGES_ERREUR[(e as Error).message] ?? "L'envoi a échoué, réessaie.") }
      }}>Envoyer ma demande</button>
    </section>
  )
}

const ERREURS_FUN: Record<string, string> = {
  deja_pronostique: 'Ce pseudo a déjà pronostiqué ce match.', pseudo_invalide: 'Choisis un pseudo de 2 à 30 caractères.',
  trop_de_demandes: 'Beaucoup de monde en ce moment : réessaie un peu plus tard.', pas_de_match: 'Pas de match à venir.',
  message_invalide: 'Écris un pseudo et un message (400 caractères max).',
}

/** Prono des supporters sur le prochain match, et classement. */
function PronoSupporter({ slug, adversaire, classement }: { slug: string; adversaire: string; classement: { nom: string; points: number }[] }) {
  const [pseudo, setPseudo] = useState('')
  const [n, setN] = useState(0)
  const [x, setX] = useState(0)
  const [msg, setMsg] = useState<string | null>(null)
  const [ok, setOk] = useState(false)
  const pas = (label: string, v: number, set: (k: number) => void) => (
    <div className="flex flex-col items-center gap-2">
      <span className="line-clamp-1 text-sm font-semibold">{label}</span>
      <div className="flex items-center gap-3">
        <button aria-label={`${label} -1`} className="h-9 w-9 rounded-full bg-white/10" onClick={() => set(Math.max(0, v - 1))}>−</button>
        <span className="num w-8 text-center text-4xl font-bold">{v}</span>
        <button aria-label={`${label} +1`} className="h-9 w-9 rounded-full bg-white/10" onClick={() => set(Math.min(30, v + 1))}>+</button>
      </div>
    </div>
  )
  return (
    <section className="card space-y-4">
      <p className="eyebrow">Jeu des pronos</p>
      <h3 className="display text-2xl">Ton score pour le prochain match ?</h3>
      {ok ? <p className="text-sm">{msg}</p> : <>
        <label className="label">Ton pseudo<input className="input mt-1" maxLength={30} value={pseudo} onChange={(e) => setPseudo(e.target.value)} /></label>
        <div className="grid grid-cols-2 gap-2">{pas('Simencourt', n, setN)}{pas(adversaire, x, setX)}</div>
        {msg && <p role="alert" className="text-sm text-rose">{msg}</p>}
        <button className="btn-primary w-full" onClick={async () => {
          if (pseudo.trim().length < 2) { setMsg(ERREURS_FUN.pseudo_invalide); return }
          try { await pronostiquerPublic(slug, pseudo.trim(), n, x); setOk(true); setMsg(`Prono enregistré : ${n} - ${x}. Bonne chance ! 🍀`) }
          catch (e) { setMsg(ERREURS_FUN[(e as Error).message] ?? "L'envoi a échoué, réessaie.") }
        }}>Envoyer mon prono</button>
      </>}
      {classement.length > 0 && (
        <ol className="space-y-1 border-t border-line pt-3 text-sm">
          {classement.map((c, i) => <li key={c.nom} className="flex justify-between gap-2"><span className="flex gap-2"><span className="text-mist">{i + 1}.</span><span>{c.nom}</span></span><b>{c.points} pts</b></li>)}
        </ol>
      )}
    </section>
  )
}

/** Livre d'or : messages validés par le coach, et formulaire. */
function LivreOr({ slug, messages }: { slug: string; messages: { pseudo: string; message: string; created_at: string }[] }) {
  const [pseudo, setPseudo] = useState('')
  const [texte, setTexte] = useState('')
  const [etat, setEtat] = useState<string | null>(null)
  const [envoye, setEnvoye] = useState(false)
  return (
    <section className="space-y-3">
      <h3 className="display px-1 text-2xl">Livre d’or</h3>
      {messages.length > 0 && (
        <ul className="space-y-2">
          {messages.map((m, i) => (
            <li key={i} className="card !p-4"><p className="whitespace-pre-wrap break-words text-white/90">{m.message}</p><p className="mt-1 text-xs text-mist">— {m.pseudo}</p></li>
          ))}
        </ul>
      )}
      <div className="card space-y-3">
        {envoye ? <p className="text-sm">Merci ! Ton message apparaîtra dès que le club l’aura validé. 💌</p> : <>
          <label className="label">Ton prénom ou pseudo<input className="input mt-1" maxLength={30} value={pseudo} onChange={(e) => setPseudo(e.target.value)} /></label>
          <label className="label">Ton message<textarea className="input mt-1 resize-y" rows={3} maxLength={400} value={texte} onChange={(e) => setTexte(e.target.value)} placeholder="Un mot d’encouragement pour les filles…" /></label>
          {etat && <p role="alert" className="text-sm text-rose">{etat}</p>}
          <button className="btn-ghost w-full" onClick={async () => {
            if (pseudo.trim().length < 2 || texte.trim().length < 2) { setEtat(ERREURS_FUN.message_invalide); return }
            try { await laisserMessage(slug, pseudo.trim(), texte.trim()); setEnvoye(true) } catch (e) { setEtat(ERREURS_FUN[(e as Error).message] ?? "L'envoi a échoué, réessaie.") }
          }}>Laisser mon message</button>
        </>}
      </div>
    </section>
  )
}

/** Inscription à la lettre aux supporters (e-mail, sans compte). */
function InscriptionLettre({ slug }: { slug: string }) {
  const [email, setEmail] = useState('')
  const [ok, setOk] = useState(false)
  const [etat, setEtat] = useState<'saisie' | 'merci'>('saisie')
  const [err, setErr] = useState<string | null>(null)
  if (etat === 'merci') return <section className="card text-center"><p className="font-semibold">Inscription faite 💌 À bientôt dans ta boîte mail !</p></section>
  return (
    <section className="card space-y-3">
      <p className="eyebrow">Lettre du club</p>
      <h3 className="display text-2xl">Les nouvelles par e-mail</h3>
      <label className="label">Ton e-mail<input type="email" className="input mt-1" maxLength={120} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="flex items-start gap-3 text-sm text-white/85">
        <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-rose" checked={ok} onChange={(e) => setOk(e.target.checked)} />
        J’accepte de recevoir la lettre du club. Désinscription en un clic dans chaque e-mail.
      </label>
      {err && <p role="alert" className="text-sm text-rose">{err}</p>}
      <button className="btn-primary w-full" onClick={async () => {
        if (!ok) { setErr('Coche la case pour t’inscrire.'); return }
        try { await sAbonner(slug, email.trim(), true); setEtat('merci') }
        catch (e) { setErr((e as Error).message === 'email_invalide' ? 'Cette adresse e-mail n’est pas valide.' : 'L’inscription a échoué, réessaie.') }
      }}>Je m’inscris</button>
    </section>
  )
}
