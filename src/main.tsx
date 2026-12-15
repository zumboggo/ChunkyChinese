import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { AppErrorBoundary } from './AppErrorBoundary.tsx'
import App from './App.tsx'
import AppUpdateNotice from './AppUpdateNotice.tsx'
import { PasswordAccount, passwordAccountRequested } from './PasswordAccount.tsx'
import { markStartup } from './startupPerformance.ts'

const PublicEpisode=lazy(()=>import('./game/PublicEpisode'))
const episodeId=new URLSearchParams(location.search).get('episode')

markStartup('shell-rendered')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <AppUpdateNotice />
      {passwordAccountRequested ? <PasswordAccount /> : episodeId ? <Suspense fallback={<p>Opening Mandarin practice…</p>}><PublicEpisode id={episodeId}/></Suspense> : <App />}
    </AppErrorBoundary>
  </StrictMode>,
)
