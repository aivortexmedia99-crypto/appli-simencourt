import { useMemo, useState } from 'react'
import { Trophy } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { PageHeader } from '../../ui/PageHeader'

export type Question = { q: string; choix: string[]; bonne: string; pourquoi: string; artois?: boolean }

/** Règles du District Artois (annexe 7.6 B, saison 2025-2026) et lois du jeu de l'IFAB. */
export const QUESTIONS: Question[] = [
  { artois: true, q: 'Combien de joueuses par équipe sur le terrain ?', choix: ['8, gardienne comprise', '8 plus la gardienne', '7, gardienne comprise', '11'], bonne: '8, gardienne comprise', pourquoi: 'En seniors féminines à 8, chaque équipe aligne 8 joueuses dont 1 gardienne.' },
  { artois: true, q: 'Combien de remplaçantes au maximum sur la feuille ?', choix: ['4', '3', '5', '7'], bonne: '4', pourquoi: 'Le règlement du District Artois prévoit 4 remplaçantes.' },
  { artois: true, q: 'Une joueuse remplacée peut-elle revenir en jeu ?', choix: ['Oui, elle redevient remplaçante', 'Non, jamais', 'Seulement à la mi-temps', 'Seulement si une joueuse est blessée'], bonne: 'Oui, elle redevient remplaçante', pourquoi: 'Les remplacements sont libres : une joueuse sortie peut rentrer à nouveau.' },
  { artois: true, q: 'Combien de temps dure un match ?', choix: ['2 × 35 minutes', '2 × 40 minutes', '2 × 45 minutes', '2 × 30 minutes'], bonne: '2 × 35 minutes', pourquoi: 'Le District Artois fixe la durée à deux périodes de 35 minutes (d’autres districts jouent 2 × 40).' },
  { artois: true, q: 'Quelle taille de ballon ?', choix: ['Taille 5', 'Taille 4', 'Taille 3', 'Au choix du club qui reçoit'], bonne: 'Taille 5', pourquoi: 'Comme au foot à 11, on joue avec un ballon taille 5.' },
  { artois: true, q: 'Une joueuse U16F peut-elle jouer en seniors à 8 dans le District Artois ?', choix: ['Non', 'Oui, sans condition', 'Oui, 2 maximum', 'Oui, avec l’accord de l’arbitre'], bonne: 'Non', pourquoi: 'Les U15F et U16F ne sont pas autorisées. Les U17F le sont, 3 au maximum, avec un surclassement médical.' },
  { q: 'Peut-on marquer directement sur une rentrée de touche ?', choix: ['Non', 'Oui', 'Seulement près du but', 'Oui si la gardienne touche le ballon'], bonne: 'Non', pourquoi: 'Si le ballon entre directement dans le but adverse sur une touche, l’arbitre accorde un coup de pied de but.' },
  { q: 'Peut-on être hors-jeu directement sur une rentrée de touche ?', choix: ['Non', 'Oui', 'Seulement dans la surface', 'Seulement en seconde période'], bonne: 'Non', pourquoi: 'Il n’y a pas de hors-jeu sur une touche, un coup de pied de but ou un corner.' },
  { q: 'Une joueuse dans sa propre moitié de terrain peut-elle être hors-jeu ?', choix: ['Non', 'Oui', 'Oui si elle est seule', 'Seulement sur coup franc'], bonne: 'Non', pourquoi: 'Selon les lois du jeu, on ne peut pas être hors-jeu dans sa propre moitié.' },
  { q: 'Un but marqué directement sur corner compte-t-il ?', choix: ['Oui', 'Non', 'Seulement s’il est touché par une autre joueuse', 'Seulement en coupe'], bonne: 'Oui', pourquoi: 'On peut marquer directement sur corner dans le but adverse.' },
  { q: 'Une coéquipière fait une passe volontaire du pied à sa gardienne. Peut-elle la prendre à la main ?', choix: ['Non', 'Oui', 'Oui dans les 6 mètres', 'Oui si elle est pressée'], bonne: 'Non', pourquoi: 'Sinon, l’arbitre siffle un coup franc indirect pour l’adversaire.' },
  { q: 'Deux cartons jaunes dans le même match, c’est…', choix: ['Un carton rouge', 'Rien de plus', 'Une exclusion de 10 minutes', 'Un penalty'], bonne: 'Un carton rouge', pourquoi: 'Le deuxième avertissement entraîne l’exclusion.' },
  { q: 'Une défenseuse fauche une attaquante dans sa propre surface. L’arbitre siffle…', choix: ['Un penalty', 'Un coup franc indirect', 'Un corner', 'Une balle à terre'], bonne: 'Un penalty', pourquoi: 'Une faute passible de coup franc direct dans sa propre surface donne un penalty.' },
  { q: 'Quand le ballon est-il sorti du terrain ?', choix: ['Quand il a entièrement franchi la ligne', 'Dès qu’il touche la ligne', 'Quand la moitié du ballon dépasse', 'Quand l’arbitre-assistant le dit'], bonne: 'Quand il a entièrement franchi la ligne', pourquoi: 'La ligne fait partie du terrain : tant qu’une partie du ballon est dessus, il est en jeu.' },
  { q: 'La tireuse du penalty frappe le poteau. Peut-elle reprendre le ballon tout de suite ?', choix: ['Non, une autre joueuse doit le toucher avant', 'Oui', 'Oui, de la tête seulement', 'Le penalty est retiré'], bonne: 'Non, une autre joueuse doit le toucher avant', pourquoi: 'Elle ne peut pas toucher deux fois de suite : coup franc indirect pour l’adversaire.' },
  { q: 'Sur un coup franc indirect tiré directement dans le but adverse, le but…', choix: ['Ne compte pas', 'Compte', 'Compte si la gardienne l’effleure', 'Est rejoué'], bonne: 'Ne compte pas', pourquoi: 'Le ballon doit toucher une autre joueuse avant d’entrer. Sinon, c’est un coup de pied de but.' },
  { q: 'Une attaquante marque juste après un contact involontaire du ballon avec sa main. Le but…', choix: ['Est refusé', 'Est accordé', 'Est accordé si c’était involontaire', 'Donne lieu à une balle à terre'], bonne: 'Est refusé', pourquoi: 'Même accidentelle, une main de la buteuse juste avant de marquer annule le but.' },
  { q: 'Sur un penalty, où doit être la gardienne au moment du tir ?', choix: ['Au moins un pied sur la ligne ou au niveau de la ligne', 'N’importe où dans sa surface', 'Les deux pieds derrière la ligne', 'À un mètre devant la ligne'], bonne: 'Au moins un pied sur la ligne ou au niveau de la ligne', pourquoi: 'Elle peut bouger sur sa ligne, mais doit garder au moins un pied dessus ou au niveau de la ligne.' },
  { q: 'Le ballon sort derrière le but, touché en dernier par une attaquante. On reprend par…', choix: ['Un coup de pied de but', 'Un corner', 'Une touche', 'Une balle à terre'], bonne: 'Un coup de pied de but', pourquoi: 'Dernière touche de l’attaque : coup de pied de but. De la défense : corner.' },
]

const melanger = <T,>(t: T[]) => [...t].sort(() => Math.random() - 0.5)

/** Quiz des règles : 10 questions tirées au hasard, avec la correction. */
export function QuizPage() {
  const { member } = useSession()
  const cle = `quiz-record-${member?.id}`
  const [partie, setPartie] = useState<Question[] | null>(null)
  const [i, setI] = useState(0)
  const [rep, setRep] = useState<string | null>(null)
  const [score, setScore] = useState(0)
  const [fini, setFini] = useState(false)
  const record = Number(localStorage.getItem(cle) ?? 0)
  const choix = useMemo(() => (partie ? melanger(partie[i].choix) : []), [partie, i])
  if (!member) return null

  if (!partie || fini) return (
    <section className="space-y-5">
      <PageHeader title="Quiz des règles" kicker="Foot à 8 · District Artois" back />
      {fini && (
        <div className="pitch rounded-[2rem] p-6 text-center ring-1 ring-inset ring-line">
          <Trophy size={40} className="mx-auto text-rose" />
          <p className="display mt-2 text-5xl">{`${score}/10`}</p>
          <p className="mt-1 text-white/85">{score >= 9 ? 'Arbitre en herbe !' : score >= 6 ? 'Pas mal du tout' : 'On révise et on retente ?'}</p>
        </div>
      )}
      <p className="card text-sm text-white/85">10 questions tirées au hasard sur les règles du foot à 8 seniors féminines (règlement du District Artois 2025-2026) et les lois du jeu. {record > 0 && <b>{`Ton record : ${record}/10.`}</b>}</p>
      <button className="btn-primary w-full py-4 text-lg" onClick={() => { setPartie(melanger(QUESTIONS).slice(0, 10)); setI(0); setScore(0); setRep(null); setFini(false) }}>{fini ? 'Rejouer' : 'Commencer'}</button>
    </section>
  )

  const q = partie[i]
  return (
    <section className="space-y-5">
      <PageHeader kicker={`Question ${i + 1}/10`} back />
      <h2 className="display text-3xl">{q.q}</h2>
      <div className="grid gap-2">
        {choix.map((c) => {
          const etat = rep === null ? '' : c === q.bonne ? 'bg-win/25 ring-win' : c === rep ? 'bg-loss/25 ring-loss' : 'opacity-60'
          return <button key={c} aria-label={`Réponse : ${c}`} disabled={rep !== null} className={`card !py-3.5 text-left ring-1 ring-inset ring-line transition ${etat}`}
            onClick={() => { setRep(c); if (c === q.bonne) setScore((s) => s + 1) }}>{c}</button>
        })}
      </div>
      {rep !== null && (
        <div className="space-y-3">
          <p className="text-sm"><b>{rep === q.bonne ? '✅ Bonne réponse !' : '❌ Raté.'}</b> {q.pourquoi}{q.artois ? ' (Règlement du District Artois.)' : ''}</p>
          <button className="btn-primary w-full" onClick={() => {
            if (i < 9) { setI(i + 1); setRep(null) }
            else { setFini(true); if (score > record) localStorage.setItem(cle, String(score)); else if (!localStorage.getItem(cle)) localStorage.setItem(cle, String(score)) }
          }}>{i < 9 ? 'Question suivante' : 'Voir mon score'}</button>
        </div>
      )}
    </section>
  )
}
