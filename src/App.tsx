import { useState } from 'react'
import { HashRouter } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Toaster } from '@/components/ui/sonner'
import { PrototypeBar } from '@/prototype/PrototypeBar'
import { DemoPanel } from '@/prototype/DemoPanel'
import { FeedbackPinOverlay, FeedbackSheet } from '@/prototype/FeedbackSheet'
import { PushToastListener } from '@/prototype/PushToastListener'
import { PrototypeRuntime } from './app/PrototypeRuntime'
import { AppRoutes } from './app/router'
import { createAppQueryClient } from './app/queryClient'

export function AppContent() {
  return (
    <>
      <PrototypeRuntime />
      <PrototypeBar />
      <AppRoutes />
      <DemoPanel />
      <FeedbackSheet />
      <FeedbackPinOverlay />
      <PushToastListener />
      <Toaster position="bottom-right" richColors closeButton />
    </>
  )
}

export default function App() {
  const [queryClient] = useState(() => createAppQueryClient())

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={200}>
        <HashRouter>
          <AppContent />
        </HashRouter>
      </TooltipProvider>
    </QueryClientProvider>
  )
}
