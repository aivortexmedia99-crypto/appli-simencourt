import { useState } from 'react'
import { PageHeader } from '../../ui/PageHeader'

type Fiche = { poste: string; emoji: string; role: string; qualites: string[]; a8: string; seule: string[] }

const FICHES: Fiche[] = [
  { poste: 'Gardienne', emoji: '🧤', role: 'Dernier rempart et première relanceuse. Tu vois tout le terrain : c’est toi qui places ta défense.',
    qualites: ['Se placer entre le ballon et le milieu du but', 'Parler fort et tôt à ses défenseuses', 'Bloquer plutôt que repousser quand c’est possible', 'Relancer vite et juste, à la main ou au pied'],
    a8: 'Le terrain est plus petit : les tirs arrivent vite et de près. Reste sur tes appuis, jambes fléchies, et sors franchement sur les ballons en profondeur.',
    seule: ['Contre un mur : lancer, rattraper, en alternant mains hautes et basses', 'Pas chassés latéraux et plongeons sur un tapis ou de l’herbe', 'Dégagements au pied : viser une cible à 20-30 m'] },
  { poste: 'Défenseuse', emoji: '🛡️', role: 'Empêcher l’adversaire de tirer, récupérer le ballon et relancer proprement.',
    qualites: ['Rester entre l’adversaire et le but', 'Se mettre de profil pour pousser l’attaquante vers l’extérieur', 'Ne pas plonger : attendre le bon moment pour intervenir', 'Communiquer avec la gardienne et la partenaire'],
    a8: 'À 8, on défend souvent à 2 ou 3 : la couverture est essentielle. Quand ta partenaire presse, place-toi en soutien derrière elle.',
    seule: ['Course arrière et pas chassés entre des plots', 'Passes longues contre un mur, pied droit et pied gauche', 'Gainage et sauts avec réception genoux alignés'] },
  { poste: 'Milieu', emoji: '⚙️', role: 'Le lien entre la défense et l’attaque. Tu touches beaucoup de ballons : il faut voir le jeu avant de le recevoir.',
    qualites: ['Regarder autour de soi avant chaque contrôle', 'Contrôle orienté pour gagner du temps', 'Jouer simple et vite', 'Aider en défense dès la perte du ballon'],
    a8: 'Avec moins de joueuses, les milieux couvrent plus d’espace : l’endurance compte. Propose-toi toujours en soutien pour offrir une solution de passe.',
    seule: ['Contrôles orientés contre un mur, des deux pieds', 'Conduite de balle en slalom entre des plots, tête levée', 'Fractionné : 30 s vite / 30 s lent, 8 à 10 fois'] },
  { poste: 'Attaquante', emoji: '⚡', role: 'Créer le danger et marquer. Tes appels et ta finition font la différence.',
    qualites: ['Faire des appels dans le dos de la défense, sans être hors-jeu', 'Frapper vite, cadrer avant de frapper fort', 'Garder le ballon dos au but pour faire remonter l’équipe', 'Presser la défense adverse dès la perte'],
    a8: 'Les buts sont plus petits et la gardienne plus proche : privilégie la précision et les frappes au ras du sol, et suis chaque tir pour le second ballon.',
    seule: ['Frappes sur des cibles dans les coins du but', 'Accélérations courtes de 10 m avec changement de direction', 'Jongles pour la maîtrise et le pied faible'] },
]

/** Fiches par poste : rôle, qualités, particularités du foot à 8 et exercices à faire seule. */
export function PostesPage() {
  const [actif, setActif] = useState(0)
  const f = FICHES[actif]
  return (
    <section className="space-y-5">
      <PageHeader title="Fiches par poste" kicker="Progresser à son poste" back />
      <div role="tablist" className="grid grid-cols-4 gap-1 rounded-2xl bg-white/[0.05] p-1">
        {FICHES.map((x, i) => (
          <button key={x.poste} role="tab" aria-selected={i === actif} className={`rounded-xl px-1 py-2 text-xs font-semibold transition sm:text-sm ${i === actif ? 'bg-rose text-white' : 'text-mist'}`} onClick={() => setActif(i)}>{x.poste}</button>
        ))}
      </div>
      <div className="pitch rounded-[2rem] p-6 ring-1 ring-inset ring-line">
        <p className="text-4xl" aria-hidden>{f.emoji}</p>
        <h2 className="display mt-2 text-4xl">{f.poste}</h2>
        <p className="mt-2 text-white/90">{f.role}</p>
      </div>
      <div className="card space-y-2"><p className="font-semibold">Les qualités clés</p><ul className="list-disc space-y-1.5 pl-5 text-sm text-white/85">{f.qualites.map((q) => <li key={q}>{q}</li>)}</ul></div>
      <div className="card space-y-2"><p className="font-semibold">Spécial foot à 8</p><p className="text-sm text-white/85">{f.a8}</p></div>
      <div className="card space-y-2"><p className="font-semibold">À travailler seule</p><ul className="list-disc space-y-1.5 pl-5 text-sm text-white/85">{f.seule.map((q) => <li key={q}>{q}</li>)}</ul></div>
    </section>
  )
}
