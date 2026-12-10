import { useState } from 'react'
import { Lock } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { PageHeader } from '../../ui/PageHeader'

type Cycle = { debut: string; duree: number; regles: number }
type Phase = { cle: 'regles' | 'folliculaire' | 'ovulation' | 'luteale'; nom: string; emoji: string; conseils: string[] }

const PHASES: Record<Phase['cle'], Omit<Phase, 'cle'>> = {
  regles: { nom: 'Règles', emoji: '🌙', conseils: [
    'Écoute ton corps : si tu es fatiguée, baisse un peu l’intensité, mais bouger aide souvent contre les crampes.',
    'Bois bien et pense aux aliments riches en fer (lentilles, viande rouge, épinards).',
    'Une protection adaptée et un short foncé en match, c’est un souci de moins.',
  ] },
  folliculaire: { nom: 'Après les règles', emoji: '🌱', conseils: [
    'L’énergie remonte souvent : bon moment pour les séances intenses et le travail de vitesse.',
    'Profites-en pour progresser sur ce qui te demande le plus d’effort.',
  ] },
  ovulation: { nom: 'Milieu de cycle', emoji: '☀️', conseils: [
    'Tu te sens peut-être au top : garde quand même un bon échauffement.',
    'Certaines études voient un peu plus de risque pour les ligaments du genou à cette période : soigne tes réceptions et tes appuis.',
  ] },
  luteale: { nom: 'Avant les règles', emoji: '🍂', conseils: [
    'Fatigue, jambes lourdes ou humeur en dents de scie sont fréquentes : dors bien et récupère.',
    'Mange régulièrement pour éviter les coups de barre pendant l’entraînement.',
    'Si les symptômes te gênent vraiment, parles-en à ton médecin.',
  ] },
}

/** Phase du cycle pour un jour donné (1 = premier jour des règles). Repères indicatifs. */
export function phaseDuJour(jour: number, duree: number, regles: number): Phase {
  const ovulation = duree - 14
  const cle: Phase['cle'] = jour <= regles ? 'regles' : jour < ovulation - 1 ? 'folliculaire' : jour <= ovulation + 1 ? 'ovulation' : 'luteale'
  return { cle, ...PHASES[cle] }
}

const jour0 = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d) }
const fmt = (d: Date) => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(d)
const lire = (k: string): Cycle | null => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') } catch { return null } }

/** Suivi du cycle : tout reste dans le téléphone, rien n'est envoyé au club. */
export function CyclePage() {
  const { member } = useSession()
  const cle = `cycle-${member?.id}`
  const [c, setC] = useState<Cycle | null>(() => lire(cle))
  const [f, setF] = useState<Cycle>(() => c ?? { debut: '', duree: 28, regles: 5 })
  const [edit, setEdit] = useState(!c)
  if (!member) return null

  let suivi = null
  if (c && !edit) {
    const ecart = Math.floor((new Date().setHours(0, 0, 0, 0) - jour0(c.debut).getTime()) / 86400000)
    const jour = ((ecart % c.duree) + c.duree) % c.duree + 1
    const p = phaseDuJour(jour, c.duree, c.regles)
    const prochaines = new Date(); prochaines.setHours(0, 0, 0, 0); prochaines.setDate(prochaines.getDate() + (c.duree - jour + 1))
    suivi = (
      <>
        <div className="pitch rounded-[2rem] p-6 text-center ring-1 ring-inset ring-line">
          <p className="text-5xl" aria-hidden>{p.emoji}</p>
          <p className="display mt-2 text-4xl">{p.nom}</p>
          <p className="mt-1 text-white/85">Jour {jour} sur {c.duree}</p>
          <p className="mt-3 text-sm text-mist">Prochaines règles vers le {fmt(prochaines)}</p>
        </div>
        <div className="card space-y-2">
          <p className="font-semibold">Pour le foot en ce moment</p>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-white/85">{p.conseils.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-ghost" onClick={() => setEdit(true)}>Mettre à jour</button>
          <button className="btn-ghost" onClick={() => { localStorage.removeItem(cle); setC(null); setF({ debut: '', duree: 28, regles: 5 }); setEdit(true) }}>Effacer mes données</button>
        </div>
      </>
    )
  }

  return (
    <section className="space-y-5">
      <PageHeader title="Mon cycle" kicker="Privé" back="/equipe" />
      <p className="flex items-start gap-2 px-1 text-sm text-white/85"><Lock size={16} className="mt-0.5 shrink-0 text-rose" />Tes données ne quittent jamais ton téléphone : ni le coach ni le club ne les voient.</p>
      {suivi}
      {edit && (
        <div className="card space-y-3">
          <label className="label">Premier jour de mes dernières règles<input type="date" className="input mt-1.5" max={new Date().toISOString().slice(0, 10)} value={f.debut} onChange={(e) => setF({ ...f, debut: e.target.value })} /></label>
          <div className="grid grid-cols-2 gap-2">
            <label className="label">Durée du cycle (jours)<input type="number" min={21} max={40} className="input mt-1.5" value={f.duree} onChange={(e) => setF({ ...f, duree: Number(e.target.value) })} /></label>
            <label className="label">Durée des règles<input type="number" min={2} max={10} className="input mt-1.5" value={f.regles} onChange={(e) => setF({ ...f, regles: Number(e.target.value) })} /></label>
          </div>
          <button className="btn-primary w-full" disabled={!f.debut} onClick={() => {
            const ok = { debut: f.debut, duree: Math.min(40, Math.max(21, f.duree || 28)), regles: Math.min(10, Math.max(2, f.regles || 5)) }
            localStorage.setItem(cle, JSON.stringify(ok)); setC(ok); setEdit(false)
          }}>Enregistrer</button>
        </div>
      )}
      <p className="px-1 text-xs text-mist">Repères indicatifs, chaque corps est différent. Ce n’est ni une méthode de contraception ni un avis médical : en cas de douleurs fortes ou de cycle très irrégulier, consulte un médecin.</p>
    </section>
  )
}
