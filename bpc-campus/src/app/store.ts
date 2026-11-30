import { useSyncExternalStore, useRef, useCallback } from 'react'

/* ============================================================================
   Tiny global store (useSyncExternalStore + selectors) and the navigation API.
   Everything here is in-memory demo state — there is no backend.
   ========================================================================== */

export type TabId = 'home' | 'map' | 'exams' | 'assistant' | 'profile'
export const TABS: TabId[] = ['home', 'map', 'exams', 'assistant', 'profile']
export const TAB_ROOT: Record<TabId, string> = {
  home: 'home',
  map: 'map',
  exams: 'exams',
  assistant: 'assistant',
  profile: 'profile',
}

export interface Route {
  key: string
  name: string
  params?: Record<string, any>
}

export interface Toast {
  id: string
  title: string
  body?: string
  icon?: string // phosphor icon name hint, rendered by ToastHost
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'info'
}

export interface AlertAction {
  label: string
  style?: 'default' | 'cancel' | 'destructive' | 'primary'
  onPress?: () => void
}
export interface AlertSpec {
  title: string
  message?: string
  actions: AlertAction[]
}

/** Shared simulated exam-session state. The student exam screen and the
 *  administrator dashboard both read/write this, so admin actions (pause,
 *  extend, end) are reflected live in the student's exam interface. */
export type ExamStatus = 'scheduled' | 'checkin' | 'live' | 'paused' | 'submitted' | 'ended'
export interface ExamSession {
  examId: string
  status: ExamStatus
  startedAt: number | null // ms epoch
  durationSec: number
  extraSec: number // added by admin "extend time"
  pausedAt: number | null
  pausedTotalMs: number
  answers: Record<string, string>
  flagged: string[]
  current: number
  violations: { t: number; kind: 'leave-attempt' | 'focus-lost' }[]
  lockdown: boolean // simulated Single App Mode indicator
  submittedAt: number | null
  adminNote?: string // last message pushed by the proctor
}

export type ThemePref = 'system' | 'light' | 'dark'

export interface AppState {
  introDone: boolean
  introRun: number // increments to replay the intro
  activeTab: TabId
  stacks: Record<TabId, Route[]>
  modals: Route[]
  sheet: Route | null
  alert: AlertSpec | null
  toasts: Toast[]
  theme: ThemePref
  statusBar: 'auto' | 'light' | 'dark'
  exam: ExamSession
  readNotifications: string[]
  /** free-form per-feature demo state (e.g. submitted forms) */
  flags: Record<string, any>
  /** per-tab counter bumped when a deep link replaces a stack (forces a clean remount, no stale exit animations) */
  epochs: Record<TabId, number>
  /** presenter panel: current journey step (-1 = not started) */
  presenterStep: number
}

let seq = 0
export const uid = (p = 'k') => `${p}${++seq}_${Math.random().toString(36).slice(2, 7)}`

const rootRoute = (tab: TabId, params?: Record<string, any>): Route => ({
  key: `root-${tab}-${uid()}`,
  name: TAB_ROOT[tab],
  params,
})

export const initialExam = (): ExamSession => ({
  examId: 'net',
  status: 'scheduled',
  startedAt: null,
  durationSec: 60 * 60,
  extraSec: 0,
  pausedAt: null,
  pausedTotalMs: 0,
  answers: {},
  flagged: [],
  current: 0,
  violations: [],
  lockdown: false,
  submittedAt: null,
})

function readTheme(): ThemePref {
  try {
    const v = localStorage.getItem('bpc.theme')
    if (v === 'light' || v === 'dark' || v === 'system') return v
  } catch {
    /* storage unavailable */
  }
  return 'system'
}

const initialState = (): AppState => ({
  introDone: false,
  introRun: 0,
  activeTab: 'home',
  stacks: {
    home: [rootRoute('home')],
    map: [rootRoute('map')],
    exams: [rootRoute('exams')],
    assistant: [rootRoute('assistant')],
    profile: [rootRoute('profile')],
  },
  modals: [],
  sheet: null,
  alert: null,
  toasts: [],
  theme: readTheme(),
  statusBar: 'auto',
  exam: initialExam(),
  readNotifications: [],
  flags: {},
  epochs: { home: 0, map: 0, exams: 0, assistant: 0, profile: 0 },
  presenterStep: -1,
})

let state: AppState = initialState()
const listeners = new Set<() => void>()

export const store = {
  get: () => state,
  set(update: Partial<AppState> | ((s: AppState) => Partial<AppState>)) {
    const patch = typeof update === 'function' ? update(state) : update
    state = { ...state, ...patch }
    listeners.forEach((l) => l())
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  reset() {
    const theme = state.theme
    const epochs = Object.fromEntries(TABS.map((t) => [t, state.epochs[t] + 1])) as Record<TabId, number>
    state = { ...initialState(), theme, introDone: true, epochs }
    resetHandlers.forEach((fn) => fn())
    listeners.forEach((l) => l())
  },
}

const resetHandlers = new Set<() => void>()
/** Features with module-level state (e.g. the assistant chat) register here to be cleared by «إعادة ضبط العرض». */
export function onReset(fn: () => void) {
  resetHandlers.add(fn)
  return () => resetHandlers.delete(fn)
}

/** Subscribe to a slice of state. Re-renders only when the selected value changes (Object.is). */
export function useStore<T>(selector: (s: AppState) => T): T {
  const sel = useRef(selector)
  sel.current = selector
  const get = useCallback(() => sel.current(state), [])
  return useSyncExternalStore(store.subscribe, get, get)
}

/* ------------------------------ Exam helpers ------------------------------ */
export function setExam(patch: Partial<ExamSession> | ((e: ExamSession) => Partial<ExamSession>)) {
  store.set((s) => ({ exam: { ...s.exam, ...(typeof patch === 'function' ? patch(s.exam) : patch) } }))
}
/** Seconds remaining in the current exam session, accounting for pauses and extensions. */
export function examRemainingSec(e: ExamSession, now = Date.now()): number {
  if (!e.startedAt) return e.durationSec + e.extraSec
  const pausedNow = e.pausedAt ? now - e.pausedAt : 0
  const elapsed = (now - e.startedAt - e.pausedTotalMs - pausedNow) / 1000
  return Math.max(0, Math.round(e.durationSec + e.extraSec - elapsed))
}

/* ------------------------------ Flags helpers ----------------------------- */
export function setFlag(key: string, value: any) {
  store.set((s) => ({ flags: { ...s.flags, [key]: value } }))
}
export function useFlag<T = any>(key: string, fallback?: T): T {
  return useStore((s) => (key in s.flags ? s.flags[key] : fallback))
}

/* =============================== Navigation =============================== */
export const nav = {
  /** Push a screen onto the active tab's stack. */
  push(name: string, params?: Record<string, any>) {
    store.set((s) => {
      const t = s.activeTab
      return { stacks: { ...s.stacks, [t]: [...s.stacks[t], { key: uid('r'), name, params }] } }
    })
  },
  /** Replace the top screen of the active tab. */
  replace(name: string, params?: Record<string, any>) {
    store.set((s) => {
      const t = s.activeTab
      const st = s.stacks[t]
      if (st.length <= 1) return {}
      return { stacks: { ...s.stacks, [t]: [...st.slice(0, -1), { key: uid('r'), name, params }] } }
    })
  },
  pop() {
    store.set((s) => {
      const t = s.activeTab
      const st = s.stacks[t]
      if (st.length <= 1) return {}
      return { stacks: { ...s.stacks, [t]: st.slice(0, -1) } }
    })
  },
  popToRoot(tab?: TabId) {
    store.set((s) => {
      const t = tab ?? s.activeTab
      return { stacks: { ...s.stacks, [t]: s.stacks[t].slice(0, 1) } }
    })
  },
  switchTab(tab: TabId) {
    store.set((s) => (s.activeTab === tab ? { stacks: { ...s.stacks, [tab]: s.stacks[tab].slice(0, 1) } } : { activeTab: tab }))
  },
  /**
   * Cross-feature deep link: switch to `tab`, reset its stack, then push `name`.
   * If `name` is the tab's root screen, the root is replaced with the new params
   * (pass `_n: Date.now()` in params to re-trigger effects such as auto-asking the assistant).
   */
  go(tab: TabId, name?: string, params?: Record<string, any>) {
    store.set((s) => {
      const root = s.stacks[tab][0]
      let stack: Route[]
      if (!name || name === TAB_ROOT[tab]) stack = [params ? { ...root, params } : root]
      else stack = [root, { key: uid('r'), name, params }]
      return { activeTab: tab, stacks: { ...s.stacks, [tab]: stack }, modals: [], sheet: null, alert: null, epochs: { ...s.epochs, [tab]: s.epochs[tab] + 1 } }
    })
  },
  /** Full-screen modal presentation (slides up). */
  present(name: string, params?: Record<string, any>) {
    store.set((s) => ({ modals: [...s.modals, { key: uid('m'), name, params }], sheet: null }))
  },
  dismiss() {
    store.set((s) => ({ modals: s.modals.slice(0, -1) }))
  },
  dismissAll() {
    store.set({ modals: [] })
  },
  openSheet(name: string, params?: Record<string, any>) {
    store.set({ sheet: { key: uid('s'), name, params } })
  },
  closeSheet() {
    store.set({ sheet: null })
  },
  alert(spec: AlertSpec) {
    store.set({ alert: spec })
  },
  closeAlert() {
    store.set({ alert: null })
  },
  toast(t: Omit<Toast, 'id'> | string) {
    const toast: Toast = typeof t === 'string' ? { id: uid('t'), title: t } : { id: uid('t'), ...t }
    store.set((s) => ({ toasts: [...s.toasts.slice(-2), toast] }))
    window.setTimeout(() => store.set((s) => ({ toasts: s.toasts.filter((x) => x.id !== toast.id) })), 3400)
  },
  setTheme(theme: ThemePref) {
    try {
      localStorage.setItem('bpc.theme', theme)
    } catch {
      /* ignore */
    }
    store.set({ theme })
  },
  replayIntro() {
    // the intro always hands over to the home screen
    store.set((s) => ({
      introDone: false,
      introRun: s.introRun + 1,
      modals: [],
      sheet: null,
      alert: null,
      activeTab: 'home',
      stacks: { ...s.stacks, home: s.stacks.home.slice(0, 1) },
      epochs: { ...s.epochs, home: s.epochs.home + 1 },
      statusBar: 'auto',
    }))
  },
  finishIntro() {
    store.set({ introDone: true })
  },
}

export type Nav = typeof nav

// Expose for the presenter panel, debugging and automated screenshot checks.
declare global {
  interface Window {
    __bpc?: { nav: Nav; store: typeof store }
  }
}
if (typeof window !== 'undefined') window.__bpc = { nav, store }
