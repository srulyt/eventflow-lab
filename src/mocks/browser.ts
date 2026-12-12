import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

export const worker = setupWorker(...handlers)

export async function startMockServiceWorker(): Promise<void> {
  const baseUrl = import.meta.env.BASE_URL.replace(/\/?$/, '/')
  await worker.start({
    serviceWorker: {
      url: `${baseUrl}mockServiceWorker.js`,
      options: {
        scope: baseUrl,
      },
    },
    onUnhandledRequest: 'bypass',
    quiet: !import.meta.env.DEV,
  })
}
