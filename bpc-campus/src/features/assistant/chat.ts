import { useSyncExternalStore } from 'react'
import { onReset } from '@/app/store'
import { respond, THINKING_MS } from './engine'
import type { Answer, EngineCtx } from './types'

/* ============================================================================
   Conversation store (module level) — survives tab switches and navigation.
   ========================================================================== */

export type Msg =
  | { id: string; role: 'user'; text: string; at: number }
  | { id: string; role: 'bot'; at: number; phase: 'thinking' | 'streaming' | 'done'; answer: Answer }

export interface ChatState {
  msgs: Msg[]
  ctx: EngineCtx
  /** deep-link keys already handled (presenter `ask` / `fresh`) — each runs once */
  autoKeys: string[]
  /** increments whenever the user sends a message (drives scroll pinning) */
  turn: number
}

let state: ChatState = { msgs: [], ctx: {}, autoKeys: [], turn: 0 }
const listeners = new Set<() => void>()
let seq = 0
const id = (p: string) => `${p}${++seq}`
const timers = new Set<number>()

function set(patch: Partial<ChatState>) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export const chat = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  },
  busy: () => state.msgs.some((m) => m.role === 'bot' && m.phase !== 'done'),
  /** Send a user message; the engine answers after a short, realistic "thinking" delay. */
  send(text: string): boolean {
    const t = text.trim()
    if (!t) return false
    if (chat.busy()) chat.finishAll()
    const answer = respond(t, state.ctx)
    const bid = id('b')
    set({
      msgs: [...state.msgs, { id: id('u'), role: 'user', text: t, at: Date.now() }, { id: bid, role: 'bot', at: Date.now(), phase: 'thinking', answer }],
      ctx: { lastEntity: answer.entity ?? state.ctx.lastEntity, lastIntent: answer.intent },
      turn: state.turn + 1,
    })
    const base = THINKING_MS[answer.intent] ?? 760 + Math.min(520, answer.blocks.length * 120)
    const delay = reducedMotion() ? 120 : base + Math.random() * 260
    const tm = window.setTimeout(() => {
      timers.delete(tm)
      chat.setPhase(bid, reducedMotion() ? 'done' : 'streaming')
    }, delay)
    timers.add(tm)
    return true
  },
  setPhase(mid: string, phase: 'thinking' | 'streaming' | 'done') {
    if (!state.msgs.some((m) => m.id === mid && m.role === 'bot' && m.phase !== phase)) return
    set({ msgs: state.msgs.map((m) => (m.id === mid && m.role === 'bot' ? { ...m, phase } : m)) })
  },
  finishAll() {
    timers.forEach((t) => window.clearTimeout(t))
    timers.clear()
    set({ msgs: state.msgs.map((m) => (m.role === 'bot' && m.phase !== 'done' ? { ...m, phase: 'done' as const } : m)) })
  },
  reset() {
    timers.forEach((t) => window.clearTimeout(t))
    timers.clear()
    set({ msgs: [], ctx: {}, turn: state.turn + 1 })
  },
  /** Start a new conversation once per key (presenter: `nav.go('assistant','assistant',{fresh})`). */
  freshStart(key: string) {
    const k = `fresh:${key}`
    if (state.autoKeys.includes(k)) return
    set({ autoKeys: [...state.autoKeys, k] })
    if (state.msgs.length) chat.reset()
  },
  /** «إعادة ضبط العرض»: forget everything, including handled deep-link keys. */
  hardReset() {
    timers.forEach((t) => window.clearTimeout(t))
    timers.clear()
    state = { msgs: [], ctx: {}, autoKeys: [], turn: state.turn + 1 }
    listeners.forEach((l) => l())
  },
  /** Ask once per key (used by deep links: `nav.go('assistant','assistant',{ask, _n})`). */
  autoAsk(key: string, text: string) {
    if (state.autoKeys.includes(key)) return
    set({ autoKeys: [...state.autoKeys, key] })
    // the presenter stepping back to the same question: keep the answer already on screen
    const lastUser = [...state.msgs].reverse().find((m) => m.role === 'user')
    if (lastUser && lastUser.text === text.trim() && state.msgs[state.msgs.length - 1]?.role === 'bot') return
    chat.send(text)
  },
}

onReset(() => chat.hardReset())

export function useChat<T>(sel: (s: ChatState) => T): T {
  return useSyncExternalStore(
    chat.subscribe,
    () => sel(state),
    () => sel(state),
  )
}
