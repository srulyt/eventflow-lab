import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import {
  DEFAULT_CLOCK_ISO,
  advanceDemoClockMinutes,
  getDemoNowIso,
  setDemoNowIso,
} from './clock'
import {
  type FlagState,
  type FlagValue,
  getDefaultFlagState,
} from './flags'
import { PERSONAS, type PersonaId } from './personas'
import { SCENARIOS, type ScenarioId } from '@/mocks/scenarios'
import { resetPrototypeData } from '@/api/prototype'
import { resetNetworkConfig, setNetworkConfig } from '@/mocks/network'
import { DATAOPS_EVENT_ID, SUMMITWORKS_ACCOUNT_ID } from '@/mocks/seed/dataops2027'
import { isCompareFrame } from './url-state'

export type FeedbackType = 'reaction' | 'idea' | 'question' | 'bug'
export type HelpfulnessAnswer = 'yes' | 'no' | 'not_sure' | ''

export interface FeedbackPin {
  number: number
  xPct: number
  yPct: number
  route: string
}

export interface FeedbackEntry {
  id: string
  createdAt: string
  reviewerName: string
  type: FeedbackType
  comment: string
  wouldHelp: HelpfulnessAnswer
  route: string
  personaId: PersonaId
  eventId: string
  clockIso: string
  scenarioId: ScenarioId
  activeFlags: FlagState
  ideaTags: string[]
  pin?: FeedbackPin
}

export interface NetworkPrefs {
  latencyMs: number
  errorRate: number
  offline: boolean
}

export interface PrototypeState {
  personaId: PersonaId
  accountId: string
  eventId: string
  clockIso: string
  clockPlaying: boolean
  scenarioId: ScenarioId
  flags: FlagState
  presentationMode: boolean
  demoPanelOpen: boolean
  feedbackOpen: boolean
  network: NetworkPrefs
  feedbackEntries: FeedbackEntry[]
  reviewerName: string
  pinMode: boolean
  pendingPin: { xPct: number; yPct: number; route: string } | null
  seenPushIds: string[]

  // Actions
  setPersona: (personaId: PersonaId) => void
  setAccountAndEvent: (accountId: string, eventId: string) => void
  setClockIso: (iso: string) => void
  advanceClock: (minutes: number) => void
  setClockPlaying: (playing: boolean) => void
  setFlag: (flagId: string, value: FlagValue) => void
  setFlagsBulk: (partial: Partial<FlagState>) => void
  setPresentationMode: (on: boolean) => void
  togglePresentationMode: () => void
  setDemoPanelOpen: (open: boolean) => void
  toggleDemoPanel: () => void
  setFeedbackOpen: (open: boolean) => void
  setNetwork: (partial: Partial<NetworkPrefs>) => void
  triggerFailNextRequest: () => void
  applyScenario: (scenarioId: ScenarioId) => Promise<ScenarioId>
  resetAll: () => Promise<void>
  addFeedback: (
    entry: Omit<
      FeedbackEntry,
      'id' | 'createdAt' | 'personaId' | 'eventId' | 'clockIso' | 'scenarioId' | 'activeFlags'
    >,
  ) => void
  deleteFeedback: (id: string) => void
  setReviewerName: (name: string) => void
  setPinMode: (on: boolean) => void
  setPendingPin: (pin: { xPct: number; yPct: number; route: string } | null) => void
  markPushSeen: (id: string) => void
}

export const usePrototypeStore = create<PrototypeState>()(
  persist(
    (set, get) => ({
      personaId: 'organizer-enterprise',
      accountId: SUMMITWORKS_ACCOUNT_ID,
      eventId: DATAOPS_EVENT_ID,
      clockIso: DEFAULT_CLOCK_ISO,
      clockPlaying: false,
      scenarioId: 'two-weeks-before',
      flags: getDefaultFlagState(),
      presentationMode: false,
      demoPanelOpen: false,
      feedbackOpen: false,
      network: { latencyMs: 250, errorRate: 0, offline: false },
      feedbackEntries: [],
      reviewerName: '',
      pinMode: false,
      pendingPin: null,
      seenPushIds: [],

      setPersona: (personaId) => {
        const def = PERSONAS[personaId]
        set({
          personaId,
          accountId: def.accountId,
          eventId: def.defaultEventId,
        })
      },

      setAccountAndEvent: (accountId, eventId) => {
        set({ accountId, eventId })
      },

      setClockIso: (iso) => {
        setDemoNowIso(iso)
        set({ clockIso: getDemoNowIso() })
      },

      advanceClock: (minutes) => {
        const next = advanceDemoClockMinutes(minutes)
        set({ clockIso: next })
      },

      setClockPlaying: (playing) => set({ clockPlaying: playing }),

      setFlag: (flagId, value) =>
        set((state) => ({
          flags: { ...state.flags, [flagId]: value },
        })),

      setFlagsBulk: (partial) =>
        set((state) => ({
          flags: { ...state.flags, ...partial } as FlagState,
        })),

      setPresentationMode: (on) =>
        set({
          presentationMode: on,
          demoPanelOpen: on ? false : get().demoPanelOpen,
          feedbackOpen: on ? false : get().feedbackOpen,
          pinMode: on ? false : get().pinMode,
        }),

      togglePresentationMode: () => {
        const next = !get().presentationMode
        get().setPresentationMode(next)
      },

      setDemoPanelOpen: (open) => set({ demoPanelOpen: open }),
      toggleDemoPanel: () => set((s) => ({ demoPanelOpen: !s.demoPanelOpen })),
      setFeedbackOpen: (open) => set({ feedbackOpen: open }),

      setNetwork: (partial) => {
        const next = { ...get().network, ...partial }
        setNetworkConfig({
          fixedLatencyMs: next.latencyMs === 250 ? null : next.latencyMs,
          minLatencyMs: next.latencyMs === 250 ? 150 : next.latencyMs,
          maxLatencyMs: next.latencyMs === 250 ? 450 : next.latencyMs,
          errorRate: next.errorRate,
          offline: next.offline,
        })
        set({ network: next })
      },

      triggerFailNextRequest: () => {
        setNetworkConfig({ failNextRequest: true })
      },

      applyScenario: async (scenarioId) => {
        const scenario = SCENARIOS[scenarioId]
        await resetPrototypeData(scenarioId)
        setDemoNowIso(scenario.clockIso)

        const net: NetworkPrefs = scenario.network
          ? {
              latencyMs: scenario.network.latencyMs,
              errorRate: scenario.network.errorRate,
              offline: Boolean(scenario.network.offline),
            }
          : { latencyMs: 250, errorRate: 0, offline: false }

        if (scenario.network) {
          setNetworkConfig({
            fixedLatencyMs: net.latencyMs,
            errorRate: net.errorRate,
            offline: net.offline,
            failNextRequest: false,
          })
        } else {
          resetNetworkConfig()
        }

        const persona = PERSONAS[scenario.persona]
        set({
          scenarioId,
          personaId: scenario.persona,
          accountId: persona.accountId,
          eventId: scenario.eventId,
          clockIso: getDemoNowIso(),
          clockPlaying: false,
          network: net,
          seenPushIds: [],
        })
        return scenarioId
      },

      resetAll: async () => {
        await resetPrototypeData()
        setDemoNowIso(DEFAULT_CLOCK_ISO)
        resetNetworkConfig()
        set({
          personaId: 'organizer-enterprise',
          accountId: SUMMITWORKS_ACCOUNT_ID,
          eventId: DATAOPS_EVENT_ID,
          clockIso: DEFAULT_CLOCK_ISO,
          clockPlaying: false,
          scenarioId: 'two-weeks-before',
          flags: getDefaultFlagState(),
          network: { latencyMs: 250, errorRate: 0, offline: false },
          seenPushIds: [],
        })
      },

      addFeedback: (entry) => {
        const state = get()
        const id = crypto.randomUUID()
        const newEntry: FeedbackEntry = {
          ...entry,
          id,
          createdAt: state.clockIso,
          personaId: state.personaId,
          eventId: state.eventId,
          clockIso: state.clockIso,
          scenarioId: state.scenarioId,
          activeFlags: { ...state.flags },
        }
        set({
          reviewerName: entry.reviewerName || state.reviewerName,
          feedbackEntries: [newEntry, ...state.feedbackEntries],
          pendingPin: null,
          pinMode: false,
        })
      },

      deleteFeedback: (id) =>
        set((s) => ({
          feedbackEntries: s.feedbackEntries.filter((f) => f.id !== id),
        })),

      setReviewerName: (name) => set({ reviewerName: name }),
      setPinMode: (on) => set({ pinMode: on }),
      setPendingPin: (pin) => set({ pendingPin: pin }),
      markPushSeen: (id) =>
        set((s) =>
          s.seenPushIds.includes(id) ? s : { seenPushIds: [...s.seenPushIds, id] },
        ),
    }),
    {
      name: 'eventflow-prototype-store-v1',
      storage: createJSONStorage(() => {
        if (!isCompareFrame()) return localStorage
        const entries = new Map<string, string>()
        return {
          getItem: (key) => entries.get(key) ?? null,
          setItem: (key, value) => { entries.set(key, value) },
          removeItem: (key) => { entries.delete(key) },
        }
      }),
      partialize: (state) => ({
        personaId: state.personaId,
        accountId: state.accountId,
        eventId: state.eventId,
        clockIso: state.clockIso,
        scenarioId: state.scenarioId,
        flags: state.flags,
        presentationMode: state.presentationMode,
        network: state.network,
        feedbackEntries: state.feedbackEntries,
        reviewerName: state.reviewerName,
        seenPushIds: state.seenPushIds,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          setDemoNowIso(state.clockIso || DEFAULT_CLOCK_ISO)
          if (state.network) {
            setNetworkConfig({
              fixedLatencyMs: state.network.latencyMs === 250 ? null : state.network.latencyMs,
              minLatencyMs: state.network.latencyMs === 250 ? 150 : state.network.latencyMs,
              maxLatencyMs: state.network.latencyMs === 250 ? 450 : state.network.latencyMs,
              errorRate: state.network.errorRate,
              offline: state.network.offline,
            })
          }
        }
      },
    },
  ),
)
