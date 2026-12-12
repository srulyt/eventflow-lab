import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { startMockServiceWorker } from './mocks/browser'
import { initializePrototype } from './prototype/initialize'

const root = createRoot(document.getElementById('root')!)

async function bootstrap() {
  // Start Mock Service Worker before first render in EVERY build (including production)
  await startMockServiceWorker()
  await initializePrototype()

  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

void bootstrap().catch((error: unknown) => {
  root.render(
    <main className="mx-auto max-w-xl space-y-3 p-6" role="alert">
      <h1 className="text-xl font-semibold">EventFlow could not start</h1>
      <p>{error instanceof Error ? error.message : 'The browser mock API could not be initialized.'}</p>
      <button className="text-primary underline" onClick={() => window.location.reload()}>Try again</button>
    </main>,
  )
})
