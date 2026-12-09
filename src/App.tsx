import { Routes, Route } from 'react-router'

export const CLUB_NAME = 'Simencourt Féminin FC'

function Shell({ children }: { children?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <header className="mb-6 flex items-center gap-3">
        <img src="/icons/icon-192.png" alt="" className="h-10 w-10 rounded-full" />
        <h1 className="text-lg font-bold">{CLUB_NAME}</h1>
      </header>
      {children}
    </div>
  )
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Shell />} />
      <Route path="/connexion" element={<Shell />} />
      <Route path="/rejoindre/:token" element={<Shell />} />
      <Route path="/r/:token" element={<Shell />} />
      <Route path="/calendrier" element={<Shell />} />
      <Route path="/evenement/:id" element={<Shell />} />
    </Routes>
  )
}
