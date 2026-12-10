import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { BadgeCheck, BarChart3, BookHeart, Dumbbell, Target, Handshake, UserPlus, Camera, FileText, Landmark, MapPinned, Package, Shirt, ChevronRight, Settings, Users, Vote, Wallet, HeartPulse, Flame, Moon, Sparkles, Heart, Newspaper, Send, Brain, Goal, ClipboardList, ShieldAlert, Inbox, type LucideIcon } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import { ROLE_LABELS } from '../../lib/roles'
import { Initials, PageHeader } from '../../ui/PageHeader'
import { Reseaux } from '../club/Reseaux'
import { PageSupportersPanel } from '../public/PageSupportersPanel'
import { EquipesPanel } from '../equipes/EquipesPanel'
import { PhotoEquipeCard } from '../visuels/PhotoEquipeCard'
import { CouleurEquipe } from '../visuels/CouleurEquipe'
import { voitTresorerie } from '../../lib/bureau'
import { ReferentePanel } from '../sante/ReferentePanel'
import { getReferenteId } from '../sante/api'

type Item = { to: string; Icon: LucideIcon; label: string; desc: string }

function Group({ title, items }: { title: string; items: Item[] }) {
  if (items.length === 0) return null
  return (
    <div>
      <h3 className="eyebrow mb-2 px-1">{title}</h3>
      <ul className="list-group">
        {items.map(({ to, Icon, label, desc }) => (
          <li key={to}>
            <Link to={to} className="list-row">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/[0.06] text-rose ring-1 ring-inset ring-line"><Icon size={20} /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{label}</span>
                <span className="block truncate text-sm text-mist">{desc}</span>
              </span>
              <ChevronRight size={18} className="text-mist" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Onglet « Équipe » : tout ce qui concerne le groupe et la vie du club. */
export function PlusPage() {
  const { member } = useSession()
  const [referente, setReferente] = useState(false)
  useEffect(() => { if (member) getReferenteId(member.team_id).then((r) => setReferente(r === member.id)).catch(() => {}) }, [member])
  if (!member) return null
  const cotis = member.role === 'coach' || member.role === 'joueuse'
  return (
    <section className="space-y-7">
      <PageHeader title="Équipe" kicker="Simencourt Féminin FC" />

      <Link to="/reglages" className="card flex items-center gap-4">
        <Initials name={member.display_name} size={52} us />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-lg font-semibold">{member.display_name}</span>
          <span className="block text-sm text-mist">{ROLE_LABELS[member.role]} · Ma fiche et réglages</span>
        </span>
        <Settings size={20} className="text-mist" aria-hidden />
      </Link>

      <EquipesPanel />
      <PhotoEquipeCard />
      <CouleurEquipe />

      <Group title="Le groupe" items={[
        { to: '/membres', Icon: Users, label: 'Effectif', desc: 'Membres, rôles et invitations' },
        ...(member.role !== 'parent' ? [{ to: '/parrainage', Icon: Heart, label: 'Parrainage', desc: 'Fais venir une copine, deviens marraine' }] : []),
        { to: '/bienvenue', Icon: Sparkles, label: 'Guide des nouvelles', desc: 'Les premiers pas au club' },
        { to: '/stats', Icon: BarChart3, label: 'Stats des joueuses', desc: 'Tableau d’honneur, badges, présence' },
        { to: '/defis', Icon: Target, label: 'Défis et pronos', desc: 'Objectifs d’équipe et classement des pronostiqueurs' },
        { to: '/bilan', Icon: FileText, label: 'Bilan de saison', desc: 'Résultats, classement, à imprimer en PDF' },
        ...(member.role === 'coach' ? [{ to: '/licences', Icon: BadgeCheck, label: 'Licences', desc: 'Licences et certificats médicaux' }, { to: '/exercices', Icon: Dumbbell, label: 'Exercices', desc: 'Bibliothèque pour préparer les séances' }, { to: '/recrutement', Icon: UserPlus, label: 'Recrutement', desc: 'Demandes « Viens essayer » de la page supporters' }] : []),
      ]} />
      <Group title="Progresser" items={[
        { to: '/quiz', Icon: Brain, label: 'Quiz des règles', desc: 'Foot à 8, règlement du District Artois' },
        ...(member.role !== 'parent' ? [{ to: '/objectifs', Icon: Goal, label: 'Objectifs', desc: member.role === 'coach' ? 'Suivre les objectifs des joueuses' : 'Mes objectifs perso, suivis par le coach' }] : []),
        { to: '/postes', Icon: ClipboardList, label: 'Fiches par poste', desc: 'Rôle, qualités et exercices à faire seule' },
      ]} />
      <Group title="Santé et bien-être" items={[
        { to: '/blessures', Icon: HeartPulse, label: 'Santé', desc: member.role === 'coach' ? 'Blessées, reprises et contacts d’urgence' : 'Déclarer une blessure, suivre sa reprise' },
        ...(member.role === 'joueuse' ? [{ to: '/cycle', Icon: Moon, label: 'Mon cycle', desc: 'Privé, reste sur ton téléphone' }] : []),
        { to: '/echauffement', Icon: Flame, label: 'Échauffement anti-blessures', desc: '20 minutes guidées, 2 fois par semaine' },
        { to: '/signaler', Icon: ShieldAlert, label: 'Signaler', desc: 'Un problème ? En parler en toute confidentialité' },
        ...(referente ? [{ to: '/signalements', Icon: Inbox, label: 'Signalements reçus', desc: 'Tu es la référente du club' }] : []),
      ]} />
      <ReferentePanel />
      <Group title="Vie du club" items={[
        { to: '/actus', Icon: Newspaper, label: 'Actus', desc: 'Les nouvelles du club, aussi sur la page supporters' },
        ...(member.role === 'coach' ? [{ to: '/lettre', Icon: Send, label: 'Lettre aux supporters', desc: 'Un e-mail à tous les inscrits' }] : []),
        { to: '/sondages', Icon: Vote, label: 'Sondages', desc: 'Donner son avis en un clic' },
        { to: '/photos', Icon: Camera, label: 'Photos', desc: 'Les albums des matchs' },
        { to: '/materiel', Icon: Package, label: 'Matériel', desc: 'Maillots, chasubles, ballons : qui a quoi' },
        { to: '/tenues', Icon: Shirt, label: 'Tenues', desc: 'Commandes groupées de survêts et sweats' },
        { to: '/stades', Icon: MapPinned, label: 'Stades', desc: 'Adresses et itinéraires de la poule' },
        ...(member.role === 'coach' ? [{ to: '/livre-or', Icon: BookHeart, label: 'Livre d’or', desc: 'Messages des supporters à valider' }] : []),
        ...(member.role === 'coach' ? [{ to: '/sponsors', Icon: Handshake, label: 'Sponsors', desc: 'Partenaires sur la page supporters et les affiches' }] : []),
        ...(voitTresorerie(member) ? [{ to: '/tresorerie', Icon: Landmark, label: 'Trésorerie', desc: 'Recettes, dépenses et solde du club' }] : []),
        ...(cotis ? [{ to: '/cotisations', Icon: Wallet, label: member.role === 'coach' ? 'Cotisations' : 'Ma cotisation', desc: 'Paiement HelloAsso et suivi' }] : []),
      ]} />
      <PageSupportersPanel />
      <div>
        <h3 className="eyebrow mb-2 px-1">Suivre le club</h3>
        <Reseaux />
      </div>
    </section>
  )
}
