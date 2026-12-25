import { Routes, Route, Navigate, Link } from 'react-router'
import { QuizPage } from './features/progres/QuizPage'
import { ObjectifsPage } from './features/progres/ObjectifsPage'
import { PostesPage } from './features/progres/PostesPage'
import { ConfidentialitePage } from './features/rgpd/ConfidentialitePage'
import { AccordConfidentialite } from './features/rgpd/AccordConfidentialite'
import { MesDonnees } from './features/rgpd/MesDonnees'
import { RecuPage } from './features/club/RecuPage'
import { ActusPage } from './features/club/ActusPage'
import { LettrePage } from './features/club/LettrePage'
import { DesabonnerPage } from './features/club/DesabonnerPage'
import { CyclePage } from './features/joueuses/CyclePage'
import { ParrainagePage } from './features/joueuses/ParrainagePage'
import { BienvenuePage } from './features/joueuses/BienvenuePage'
import { BlessuresPage } from './features/sante/BlessuresPage'
import { EchauffementPage } from './features/sante/EchauffementPage'
import { SignalerPage, SignalementsPage } from './features/sante/SignalerPage'
import { CLUB_NAME } from './lib/club'
import { Empty, Loading } from './ui/PageHeader'
import { useSession } from './features/auth/AuthProvider'
import { ConnexionPage } from './features/auth/ConnexionPage'
import { RejoindrePage } from './features/invites/RejoindrePage'
import { CalendrierPage } from './features/calendar/CalendrierPage'
import { EvenementPage } from './features/calendar/EvenementPage'
import { AccueilPage } from './features/home/AccueilPage'
import { ClassementPage } from './features/classement/ClassementPage'
import { FeuillePage } from './features/match/FeuillePage'
import { StatsPage } from './features/stats/StatsPage'
import { MessagesPage } from './features/messages/MessagesPage'
import { SalonPage } from './features/messages/SalonPage'
import { ReglagesPage } from './features/reglages/ReglagesPage'
import { BottomNav } from './BottomNav'
import { CompoPage } from './features/compo/CompoPage'
import { CotisationsPage } from './features/cotisations/CotisationsPage'
import { SondagesPage } from './features/sondages/SondagesPage'
import { PhotosPage } from './features/photos/PhotosPage'
import { PlusPage } from './features/plus/PlusPage'
import { MembresPage } from './features/members/MembresPage'
import { ReponseRapidePage } from './features/convocations/ReponseRapidePage'
import { StadesPage } from './features/club/StadesPage'
import { PagePublique } from './features/public/PagePublique'
import { BilanPage } from './features/bilan/BilanPage'
import { TresoreriePage } from './features/tresorerie/TresoreriePage'
import { LicencesPage } from './features/licences/LicencesPage'
import { MaterielPage } from './features/materiel/MaterielPage'
import { TenuesPage } from './features/tenues/TenuesPage'
import { SponsorsPage } from './features/sponsors/SponsorsPage'
import { RecrutementPage } from './features/recrutement/RecrutementPage'
import { ExercicesPage } from './features/seance/ExercicesPage'
import { AdversairePage } from './features/adversaire/AdversairePage'
import { DefisPage } from './features/fun/DefisPage'
import { LivreOrPage } from './features/fun/LivreOrPage'
import { InstallerPage } from './features/installer/Installer'
import { TirerPourActualiser } from './features/nav/TirerPourActualiser'
import { BandeauSecours } from './ui/BandeauSecours'
import { Transition } from './features/nav/Transition'

export { CLUB_NAME }

/** Pages publiques (connexion, invitation) : logo et nom du club en grand. */
function Shell({ children }: { children?: React.ReactNode }) {
  return (
    <div className="pitch min-h-dvh">
      <div className="page-enter mx-auto max-w-md px-5 pt-10 pb-16">
        <header className="mb-10 flex flex-col items-center gap-4 text-center">
          <Link to="/"><img src="/icons/icon-192.png" alt="" className="h-24 w-24 rounded-full shadow-[0_20px_50px_-15px_var(--color-rose)] ring-4 ring-white/10" /></Link>
          <h1 className="display text-4xl">{CLUB_NAME}</h1>
        </header>
        {children}
      </div>
    </div>
  )
}

/** Pages de l'appli : chaque page porte son propre en-tête. */
function AppPage({ children, large }: { children: React.ReactNode; large?: boolean }) {
  return <Membres><TirerPourActualiser><main className={`page-enter mx-auto max-w-md ${large ? 'landscape:max-w-5xl' : ''} px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-32`}><Transition>{children}</Transition></main></TirerPourActualiser></Membres>
}

/** Pages réservées aux membres connectés. */
function Membres({ children }: { children: React.ReactNode }) {
  const { session, member, loading } = useSession()
  if (loading) return <div className="mx-auto max-w-md px-5 pt-10"><Loading /></div>
  if (!session) return <Navigate to="/connexion" replace />
  if (!member) return <AccordConfidentialite><div className="mx-auto max-w-md space-y-4 px-5 pt-16"><Empty>Tu n'es dans aucune équipe pour l'instant. Demande un lien d'invitation au coach.</Empty><MesDonnees /></div></AccordConfidentialite>
  return <AccordConfidentialite><BandeauSecours />{children}<BottomNav /></AccordConfidentialite>
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/confidentialite" element={<ConfidentialitePage />} />
      <Route path="/connexion" element={<Shell><ConnexionPage /></Shell>} />
      <Route path="/rejoindre/:token" element={<Shell><RejoindrePage /></Shell>} />
      <Route path="/club/:slug" element={<Shell><PagePublique /></Shell>} />
      <Route path="/r/:token" element={<Shell><ReponseRapidePage /></Shell>} />
      <Route path="/desabonner/:jeton" element={<Shell><DesabonnerPage /></Shell>} />
      <Route path="/installer" element={<Shell><InstallerPage /></Shell>} />
      <Route path="/" element={<AppPage><AccueilPage /></AppPage>} />
      <Route path="/classement" element={<AppPage><ClassementPage /></AppPage>} />
      <Route path="/match/:id" element={<AppPage large><FeuillePage /></AppPage>} />
      <Route path="/stats" element={<AppPage><StatsPage /></AppPage>} />
      <Route path="/messages" element={<AppPage><MessagesPage /></AppPage>} />
      <Route path="/messages/:channel" element={<AppPage><SalonPage /></AppPage>} />
      <Route path="/reglages" element={<AppPage><ReglagesPage /></AppPage>} />
      <Route path="/compo/:id" element={<AppPage><CompoPage /></AppPage>} />
      <Route path="/cotisations" element={<AppPage><CotisationsPage /></AppPage>} />
      <Route path="/sondages" element={<AppPage><SondagesPage /></AppPage>} />
      <Route path="/photos" element={<AppPage><PhotosPage /></AppPage>} />
      <Route path="/equipe" element={<AppPage><PlusPage /></AppPage>} />
      <Route path="/plus" element={<Navigate to="/equipe" replace />} />
      <Route path="/licences" element={<AppPage><LicencesPage /></AppPage>} />
      <Route path="/materiel" element={<AppPage><MaterielPage /></AppPage>} />
      <Route path="/tenues" element={<AppPage><TenuesPage /></AppPage>} />
      <Route path="/sponsors" element={<AppPage><SponsorsPage /></AppPage>} />
      <Route path="/recrutement" element={<AppPage><RecrutementPage /></AppPage>} />
      <Route path="/exercices" element={<AppPage><ExercicesPage /></AppPage>} />
      <Route path="/adversaire/:nom" element={<AppPage><AdversairePage /></AppPage>} />
      <Route path="/defis" element={<AppPage><DefisPage /></AppPage>} />
      <Route path="/livre-or" element={<AppPage><LivreOrPage /></AppPage>} />
      <Route path="/bilan" element={<AppPage><BilanPage /></AppPage>} />
      <Route path="/tresorerie" element={<AppPage><TresoreriePage /></AppPage>} />
      <Route path="/stades" element={<AppPage><StadesPage /></AppPage>} />
      <Route path="/membres" element={<AppPage><MembresPage /></AppPage>} />
      <Route path="/calendrier" element={<AppPage><CalendrierPage /></AppPage>} />
      <Route path="/quiz" element={<AppPage><QuizPage /></AppPage>} />
      <Route path="/objectifs" element={<AppPage><ObjectifsPage /></AppPage>} />
      <Route path="/postes" element={<AppPage><PostesPage /></AppPage>} />
      <Route path="/recu/:id" element={<AppPage><RecuPage /></AppPage>} />
      <Route path="/actus" element={<AppPage><ActusPage /></AppPage>} />
      <Route path="/lettre" element={<AppPage><LettrePage /></AppPage>} />
      <Route path="/cycle" element={<AppPage><CyclePage /></AppPage>} />
      <Route path="/parrainage" element={<AppPage><ParrainagePage /></AppPage>} />
      <Route path="/bienvenue" element={<AppPage><BienvenuePage /></AppPage>} />
      <Route path="/blessures" element={<AppPage><BlessuresPage /></AppPage>} />
      <Route path="/echauffement" element={<AppPage><EchauffementPage /></AppPage>} />
      <Route path="/signaler" element={<AppPage><SignalerPage /></AppPage>} />
      <Route path="/signalements" element={<AppPage><SignalementsPage /></AppPage>} />
      <Route path="/evenement/:id" element={<AppPage><EvenementPage /></AppPage>} />
    </Routes>
  )
}
