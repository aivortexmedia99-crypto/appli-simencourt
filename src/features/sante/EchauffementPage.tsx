import { useEffect, useState } from 'react'
import { Pause, Play, SkipForward } from 'lucide-react'
import { PageHeader } from '../../ui/PageHeader'

type Ex = { partie: string; titre: string; consigne: string; secondes: number }
/** Échauffement de prévention en 3 parties (~20 min), inspiré des programmes FIFA 11+ et de l'échauffement préventif de la FFF. */
const PROGRAMME: Ex[] = [
  { partie: 'Partie 1 · Courses', titre: 'Course en ligne droite', consigne: 'Aller-retour à allure tranquille sur 20 à 30 m, en restant bien droite.', secondes: 60 },
  { partie: 'Partie 1 · Courses', titre: 'Ouverture de hanche', consigne: 'En trottinant, monte le genou devant toi puis ouvre-le vers l’extérieur. Alterne les jambes.', secondes: 60 },
  { partie: 'Partie 1 · Courses', titre: 'Fermeture de hanche', consigne: 'Monte le genou sur le côté puis ramène-le devant toi. Alterne les jambes.', secondes: 60 },
  { partie: 'Partie 1 · Courses', titre: 'Pas chassés autour d’une partenaire', consigne: 'Face à face, tournez l’une autour de l’autre en pas chassés, genoux légèrement fléchis.', secondes: 60 },
  { partie: 'Partie 1 · Courses', titre: 'Sauts épaule contre épaule', consigne: 'En courant côte à côte, sautez et touchez-vous de l’épaule. Atterris jambes fléchies, genoux bien au-dessus des pieds.', secondes: 60 },
  { partie: 'Partie 1 · Courses', titre: 'Sprints avant-arrière', consigne: 'Sprint court vers l’avant, retour en courant en arrière à petits pas.', secondes: 60 },
  { partie: 'Partie 2 · Force, équilibre, sauts', titre: 'Gainage ventral', consigne: 'Sur les avant-bras et la pointe des pieds, corps bien aligné. Tiens sans creuser le dos.', secondes: 60 },
  { partie: 'Partie 2 · Force, équilibre, sauts', titre: 'Gainage latéral', consigne: 'Sur un avant-bras, bassin haut, corps aligné. 30 s de chaque côté.', secondes: 60 },
  { partie: 'Partie 2 · Force, équilibre, sauts', titre: 'Ischios à deux (nordique)', consigne: 'À genoux, une partenaire tient tes chevilles. Descends lentement vers l’avant le plus loin possible, amortis avec les mains. 3 à 5 fois.', secondes: 60 },
  { partie: 'Partie 2 · Force, équilibre, sauts', titre: 'Équilibre sur une jambe', consigne: 'Sur une jambe, genou légèrement plié, passe-toi le ballon avec une partenaire. Change de jambe à mi-temps.', secondes: 60 },
  { partie: 'Partie 2 · Force, équilibre, sauts', titre: 'Squats', consigne: 'Descends comme pour t’asseoir, genoux alignés avec les pieds : ils ne doivent jamais rentrer vers l’intérieur.', secondes: 60 },
  { partie: 'Partie 2 · Force, équilibre, sauts', titre: 'Sauts et réceptions', consigne: 'Sauts sur place puis de côté. Atterris en douceur sur l’avant du pied, genoux fléchis et bien alignés.', secondes: 60 },
  { partie: 'Partie 3 · Courses rapides', titre: 'Course rapide', consigne: 'Traverse le terrain à 75–80 % de ta vitesse, retour en trottinant.', secondes: 45 },
  { partie: 'Partie 3 · Courses rapides', titre: 'Foulées bondissantes', consigne: 'Grandes foulées en montant bien le genou, réception souple.', secondes: 45 },
  { partie: 'Partie 3 · Courses rapides', titre: 'Changements d’appui', consigne: 'Quelques foulées, appui ferme sur le pied extérieur et repars dans une autre direction. Genou au-dessus du pied.', secondes: 45 },
]

/** Échauffement anti-blessures guidé, avec minuteur. */
export function EchauffementPage() {
  const [i, setI] = useState<number | null>(null)
  const [reste, setReste] = useState(0)
  const [pause, setPause] = useState(false)
  useEffect(() => {
    if (i === null || pause) return
    const t = setInterval(() => setReste((r) => {
      if (r > 1) return r - 1
      navigator.vibrate?.(200)
      setI((x) => (x !== null && x < PROGRAMME.length - 1 ? x + 1 : null))
      return 0
    }), 1000)
    return () => clearInterval(t)
  }, [i, pause])
  useEffect(() => { if (i !== null) setReste(PROGRAMME[i].secondes) }, [i])
  const total = Math.round(PROGRAMME.reduce((n, e) => n + e.secondes, 0) / 60)

  if (i === null) return (
    <section className="space-y-5">
      <PageHeader title="Échauffement" kicker={`Anti-blessures · ${total} min`} back />
      <div className="card space-y-2 text-sm text-white/85">
        <p>15 exercices en 3 parties, à faire au moins 2 fois par semaine avant l’entraînement. Les programmes de ce type réduisent nettement les blessures, en particulier aux genoux et aux chevilles.</p>
        <p className="text-white"><b>Le point clé :</b> genoux toujours alignés avec les pieds, jamais vers l’intérieur.</p>
      </div>
      {[...new Set(PROGRAMME.map((e) => e.partie))].map((p) => (
        <div key={p}>
          <h3 className="eyebrow mb-2 px-1">{p}</h3>
          <ol className="list-group">{PROGRAMME.filter((e) => e.partie === p).map((e) => <li key={e.titre} className="flex justify-between px-5 py-3 text-sm"><span>{e.titre}</span><span className="text-mist">{e.secondes} s</span></li>)}</ol>
        </div>
      ))}
      <button className="btn-primary w-full py-4 text-lg" onClick={() => { setPause(false); setI(0) }}><Play size={20} />Commencer</button>
      <p className="px-1 text-xs text-mist">Inspiré du programme FIFA 11+ et de l’échauffement structuré à visée préventive de la FFF. En cas de douleur, arrête et parles-en au staff.</p>
    </section>
  )
  const e = PROGRAMME[i]
  return (
    <section className="space-y-5">
      <PageHeader kicker={`${e.partie} · ${i + 1}/${PROGRAMME.length}`} back />
      <div className="pitch space-y-4 rounded-[2rem] p-6 text-center ring-1 ring-inset ring-line">
        <h2 className="display text-4xl">{e.titre}</h2>
        <p className="num text-8xl font-bold tabular-nums leading-none">{reste}</p>
        <p className="text-white/90">{e.consigne}</p>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-rose transition-all duration-500" style={{ width: `${(100 * (i + 1)) / PROGRAMME.length}%` }} /></div>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn-ghost" onClick={() => setPause(!pause)}>{pause ? <><Play size={18} />Reprendre</> : <><Pause size={18} />Pause</>}</button>
        <button className="btn-primary" onClick={() => setI(i < PROGRAMME.length - 1 ? i + 1 : null)}><SkipForward size={18} />Exercice suivant</button>
      </div>
    </section>
  )
}
