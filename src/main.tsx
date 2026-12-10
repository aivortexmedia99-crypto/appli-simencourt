import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { AppRoutes } from './App'
import { AuthProvider } from './features/auth/AuthProvider'
import { VisuelsProvider } from './features/visuels/VisuelsProvider'
import './styles.css'
import { suivreTheme } from './lib/theme'
import { capturerInstallation } from './lib/install'
import { installAutoUpdate } from './lib/autoUpdate'

suivreTheme()
capturerInstallation()
installAutoUpdate()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <VisuelsProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </VisuelsProvider>
    </AuthProvider>
  </StrictMode>,
)
