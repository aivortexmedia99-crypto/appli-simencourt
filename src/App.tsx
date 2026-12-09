import { Routes, Route, Navigate, Link } from 'react-router'
import { CLUB_NAME } from './lib/club'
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

export { CLUB_NAME }

function Shell({ children }: { children?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md px-4 pt-6 pb-24">
      <header className="mb-6 flex items-center gap-3">
        <Link to="/"><img src="/icons/icon-192.png" alt="" className="h-10 w-10 rounded-full" /></Link>
        <h1 className="text-lg font-bold">{CLUB_NAME}</h1>
      </header>
      {children}
    </div>
  )
}

/** Pages réservées aux membres connectés. */
function Membres({ children }: { children: React.ReactNode }) {
  const { session, member, loading } = useSession()
  if (loading) return <p className="text-white/60">Chargement…</p>
  if (!session) return <Navigate to="/connexion" replace />
  if (!member) return <p>Tu n'es dans aucune équipe pour l'instant. Demande un lien d'invitation au coach.</p>
  return <>{children}<BottomNav /></>
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/connexion" element={<Shell><ConnexionPage /></Shell>} />
      <Route path="/rejoindre/:token" element={<Shell><RejoindrePage /></Shell>} />
      <Route path="/r/:token" element={<Shell><ReponseRapidePage /></Shell>} />
      <Route path="/" element={<Shell><Membres><AccueilPage /></Membres></Shell>} />
      <Route path="/classement" element={<Shell><Membres><ClassementPage /></Membres></Shell>} />
      <Route path="/match/:id" element={<Shell><Membres><FeuillePage /></Membres></Shell>} />
      <Route path="/stats" element={<Shell><Membres><StatsPage /></Membres></Shell>} />
      <Route path="/messages" element={<Shell><Membres><MessagesPage /></Membres></Shell>} />
      <Route path="/messages/:channel" element={<Shell><Membres><SalonPage /></Membres></Shell>} />
      <Route path="/reglages" element={<Shell><Membres><ReglagesPage /></Membres></Shell>} />
      <Route path="/compo/:id" element={<Shell><Membres><CompoPage /></Membres></Shell>} />
      <Route path="/cotisations" element={<Shell><Membres><CotisationsPage /></Membres></Shell>} />
      <Route path="/sondages" element={<Shell><Membres><SondagesPage /></Membres></Shell>} />
      <Route path="/photos" element={<Shell><Membres><PhotosPage /></Membres></Shell>} />
      <Route path="/plus" element={<Shell><Membres><PlusPage /></Membres></Shell>} />
      <Route path="/membres" element={<Shell><Membres><MembresPage /></Membres></Shell>} />
      <Route path="/calendrier" element={<Shell><Membres><CalendrierPage /></Membres></Shell>} />
      <Route path="/evenement/:id" element={<Shell><Membres><EvenementPage /></Membres></Shell>} />
    </Routes>
  )
}
