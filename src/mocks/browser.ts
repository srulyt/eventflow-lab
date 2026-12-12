import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'
import { setDbStorageAdapter } from './db'
import { MemoryStorage } from './db/storage'
import { isCompareFrame } from '@/prototype/url-state'

export const worker = setupWorker(...handlers)

export async function startMockServiceWorker(): Promise<void> {
  if (isCompareFrame()) setDbStorageAdapter(new MemoryStorage())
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
