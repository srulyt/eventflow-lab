import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { usePrototypeStore } from '@/prototype/store'

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (target.isContentEditable || target.closest('[role="textbox"], [role="combobox"]')) return true
  return false
}

export function PrototypeRuntime() {
  const qc = useQueryClient()
  const {
    clockPlaying,
    advanceClock,
    toggleDemoPanel,
    togglePresentationMode,
  } = usePrototypeStore()

  // 60x Play mode: 1 real second = 1 demo minute
  useEffect(() => {
    if (!clockPlaying) return
    const timer = window.setInterval(() => {
      advanceClock(1)
      void qc.invalidateQueries()
    }, 1000)
    return () => window.clearInterval(timer)
  }, [clockPlaying, advanceClock, qc])

  // Global keyboard shortcuts (Shift+D = Demo Panel, Shift+P = Presentation mode)
  // Never fire while typing in a form field.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (!e.shiftKey) return
      if (isEditableElement(e.target)) return

      const key = e.key.toUpperCase()
      if (key === 'D') {
        if (usePrototypeStore.getState().presentationMode) return
        e.preventDefault()
        toggleDemoPanel()
      } else if (key === 'P') {
        e.preventDefault()
        togglePresentationMode()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleDemoPanel, togglePresentationMode])

  return null
}
