import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { usePrototypeStore } from '@/prototype/store'
import { readUrlPrototypeParams } from '@/prototype/url-state'

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (target.isContentEditable) return true
  return false
}

export function PrototypeRuntime() {
  const qc = useQueryClient()
  const initializedRef = useRef(false)
  const {
    clockPlaying,
    advanceClock,
    toggleDemoPanel,
    togglePresentationMode,
    applyScenario,
    setPersona,
    setAccountAndEvent,
    setClockIso,
    setFlagsBulk,
    setPresentationMode,
  } = usePrototypeStore()

  // Hydrate URL state once on boot (?persona=...&event=...&clock=...&scenario=...&flags=...&present=1)
  useEffect(() => {
    if (initializedRef.current) return
    initializedRef.current = true

    const parsed = readUrlPrototypeParams()
    const hasAny =
      parsed.scenario !== undefined ||
      parsed.persona !== undefined ||
      parsed.event !== undefined ||
      parsed.clock !== undefined ||
      parsed.flags !== undefined ||
      parsed.present !== undefined

    if (!hasAny) return

    void (async () => {
      if (parsed.scenario) {
        await applyScenario(parsed.scenario)
      }
      if (parsed.persona) {
        setPersona(parsed.persona)
      }
      if (parsed.event) {
        const acct = parsed.event.startsWith('evt-riverbend')
          ? 'acct-riverbend'
          : 'acct-summitworks'
        setAccountAndEvent(acct, parsed.event)
      }
      if (parsed.clock) {
        setClockIso(parsed.clock)
      }
      if (parsed.flags) {
        setFlagsBulk(parsed.flags)
      }
      if (parsed.present !== undefined) {
        setPresentationMode(parsed.present)
      }
      void qc.invalidateQueries()
    })()
  }, [
    applyScenario,
    qc,
    setAccountAndEvent,
    setClockIso,
    setFlagsBulk,
    setPersona,
    setPresentationMode,
  ])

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
