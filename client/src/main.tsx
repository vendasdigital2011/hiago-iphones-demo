import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import './index.css'
import './services/themeService.js'
import App from './App.tsx'
import { AuthProvider } from './context/AuthContext.tsx'
import { isDemoMode } from './services/supabaseClient.js'

const RouterComponent = isDemoMode ? HashRouter : BrowserRouter;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterComponent>
      <AuthProvider>
        <App />
      </AuthProvider>
    </RouterComponent>
  </StrictMode>,
)
