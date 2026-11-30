/* ============================================================================
   DEMO CLOCK
   ---------------------------------------------------------------------------
   Presentations happen at any hour, but the story of the demo ("صباح الخير،
   مراد", an exam at 10:00 today, the next lecture) needs a working-day
   morning. When enabled (default), the whole app runs on a virtual clock that
   starts at 08:40 on today's date (or on the next Sunday at the weekend) and
   then advances in real time. The presenter can switch to the real time from
   the presenter panel; the choice is remembered and applied after a reload.

   It works by subclassing the global Date before any other module runs, so
   every feature (countdowns, greetings, schedules) agrees on "now".
   This module MUST be the first import in main.tsx.
   ========================================================================== */

const KEY = 'bpc.demoClock'
const RealDate = Date

function readEnabled(): boolean {
  try {
    const q = new URLSearchParams(window.location.search).get('clock')
    if (q === 'real') return false
    if (q === 'demo') return true
    return localStorage.getItem(KEY) !== 'real'
  } catch {
    return true
  }
}

function computeOffset(): number {
  const real = new RealDate()
  const anchor = new RealDate(real.getFullYear(), real.getMonth(), real.getDate(), 8, 40, 0, 0)
  const wd = anchor.getDay() // 5 Fri, 6 Sat → next Sunday
  if (wd === 5) anchor.setDate(anchor.getDate() + 2)
  if (wd === 6) anchor.setDate(anchor.getDate() + 1)
  return anchor.getTime() - real.getTime()
}

const enabled = typeof window !== 'undefined' && readEnabled()
const offset = enabled ? computeOffset() : 0

if (enabled && offset !== 0) {
  class DemoDate extends RealDate {
    constructor(...args: any[]) {
      if (args.length === 0) super(RealDate.now() + offset)
      else super(...(args as [any]))
    }
    static now() {
      return RealDate.now() + offset
    }
  }
  // keep Date.UTC / Date.parse etc. (inherited statics)
  ;(globalThis as any).Date = DemoDate
}

export const demoClock = {
  enabled,
  /** Persist the choice and reload so every module recomputes with the new clock. */
  set(on: boolean) {
    try {
      localStorage.setItem(KEY, on ? 'demo' : 'real')
    } catch {
      /* storage unavailable: fall back to a query parameter */
      const u = new URL(window.location.href)
      u.searchParams.set('clock', on ? 'demo' : 'real')
      window.location.href = u.toString()
      return
    }
    window.location.reload()
  },
}
