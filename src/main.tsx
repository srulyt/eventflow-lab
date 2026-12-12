import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './index.css'
import App from './App'
import { startMockServiceWorker } from './mocks/browser'

async function bootstrap() {
  // Start Mock Service Worker before first render in EVERY build (including production)
  await startMockServiceWorker()

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

void bootstrap()
