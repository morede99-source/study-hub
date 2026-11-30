import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { CaretLeft } from '@phosphor-icons/react'
import { nav, store, useStore } from '@/app/store'
import { Pressable } from '@/ui'
import { STUDENT } from '@/data/student'
import { greeting, fmtFull, fmtHijri } from '@/lib/time'
import { LogoMark, LOGO_H, LOGO_W } from './LogoMark'
import { CampusSketch, TAGS, type SketchStage } from './CampusSketch'
import { BOUNDS, BOXES, SITE } from './geometry'

/* ============================================================================
   BPC CAMPUS — first-launch introduction (~7 s, skippable).
   1. Institutional splash: the official logo is revealed part by part
      (gold arc draws, the book opens, the wordmark writes in right-to-left).
   2. Night falls (a soft iris from the logo): the logo docks at the top and an
      architectural line drawing of the (conceptual) campus builds itself —
      site lines first, then each building's footprint rises into a volume.
   3. Building numbers pop in, classroom identifiers drop in front of facades.
   4. Camera settles on Building 2, then pushes through room 2111 → personal
      welcome → hand-off to the home screen (App fades it in underneath).
   Reduced motion: a calm 1.2 s fade of the logo, then home.
   ========================================================================== */

const T = {
  arc: 0.1,
  book: 0.45,
  word: 0.8,
  title: 1.15,
  night: 2.15, // iris of night spreads from the logo, logo docks
  plan: 2.45, // site drawing starts
  caption: 3.55,
  tags: 3.65,
  camera: 4.8, // settle on Building 2 …
  welcome: 5.8, // … push through room 2111, drawing clears, greeting
  out: 6.95, // greeting lifts away
  end: 7.15, // hand-off to home
}
const EASE = [0.4, 0, 0.2, 1] as const
const EASE_CAM = [0.65, 0, 0.3, 1] as const
const EASE_PUSH = [0.4, 0, 0.8, 0.55] as const
const Z1 = 2.7 // camera settle zoom
const N = SITE.north
const f2 = (n: number) => n.toFixed(2)
const Z2 = 10 // push-through zoom

type Stage = SketchStage

/** Only the most recently mounted intro may touch the status bar (a replay can
 *  mount a new intro while the previous one is still running its exit). */
let activeIntro = 0
/** Intro instance that currently owns <meta name="theme-color"> (0 = none). */
let themeOwner = 0

/** CSS colour (rgb()/color(srgb …)) → #rrggbb for <meta name="theme-color">. */
function toHex(css: string): string | null {
  const hx = (v: number) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')
  const srgb = css.match(/color\(srgb\s+([\d.e-]+)\s+([\d.e-]+)\s+([\d.e-]+)/)
  if (srgb) return `#${hx(+srgb[1] * 255)}${hx(+srgb[2] * 255)}${hx(+srgb[3] * 255)}`
  const rgb = css.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/)
  if (rgb) return `#${hx(+rgb[1])}${hx(+rgb[2])}${hx(+rgb[3])}`
  return null
}

/**
 * While the night ground covers the top of the screen, the browser chrome
 * (Safari's status-bar tint on a real phone) follows it; restored on exit to the
 * app's background (the value App's theme hook uses).
 */
function useNightThemeColor(on: boolean, me: { current: number }, rootRef: { current: HTMLElement | null }) {
  useEffect(() => {
    if (!on) return
    const meta = document.querySelector('meta[name="theme-color"]')
    const root = rootRef.current
    if (!meta || !root) return
    // next frame: on first launch App's theme effect (a parent effect) runs after ours
    const raf = requestAnimationFrame(() => {
      const probe = document.createElement('div')
      probe.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden;background-color:color-mix(in srgb, var(--in-night) 55%, var(--in-night-deep))'
      root.appendChild(probe)
      const night = toHex(getComputedStyle(probe).backgroundColor)
      probe.remove()
      if (!night) return
      meta.setAttribute('content', night)
      themeOwner = me.current
    })
    return () => {
      cancelAnimationFrame(raf)
      if (themeOwner !== me.current) return // never claimed, or a newer intro took over
      themeOwner = 0
      const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()
      if (bg) meta.setAttribute('content', bg)
    }
  }, [on, me, rootRef])
}

function useIsDark() {
  const pref = useStore((s) => s.theme)
  const [sys, setSys] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!mq) return
    const on = () => setSys(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return pref === 'dark' || (pref === 'system' && sys)
}

interface Box {
  w: number
  h: number
  st: number // safe top
  sb: number // safe bottom
}

export function Intro() {
  const reduce = !!useReducedMotion()
  const dark = useIsDark()
  const [stage, setStage] = useState<Stage>('logo')
  const [topDark, setTopDark] = useState(dark)
  const darkRef = useRef(dark)
  darkRef.current = dark
  const rootRef = useRef<HTMLDivElement>(null)
  const probeRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<Box>({ w: 393, h: 852, st: 0, sb: 0 })
  const done = useRef(false)
  const me = useRef(0)
  const [ended, setEnded] = useState(false)

  const finish = useCallback(() => {
    // a stale instance (still playing its exit after a replay) must not end the new run
    if (done.current || activeIntro !== me.current) return
    done.current = true
    setEnded(true)
    store.set({ statusBar: 'auto' })
    nav.finishIntro()
  }, [])

  /* measure the phone screen + safe areas */
  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return
    const measure = () => {
      const p = probeRef.current
      setBox({ w: el.clientWidth || 393, h: el.clientHeight || 852, st: p?.offsetTop ?? 0, sb: p?.offsetHeight ?? 0 })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  /* timeline */
  useEffect(() => {
    me.current = ++activeIntro
    if (reduce) {
      const id = window.setTimeout(finish, 1200)
      return () => window.clearTimeout(id)
    }
    if (darkRef.current) store.set({ statusBar: 'light' })
    const at = (s: number, fn: () => void) => window.setTimeout(() => activeIntro === me.current && fn(), s * 1000)
    const ids = [
      at(T.night, () => setStage('plan')),
      // the status bar turns light once the iris has covered the top of the screen
      at(T.night + 0.45, () => {
        setTopDark(true)
        store.set({ statusBar: 'light' })
      }),
      at(T.camera, () => setStage('camera')),
      at(T.welcome, () => setStage('welcome')),
      at(T.out, () => setStage('out')),
      at(T.end, finish),
    ]
    return () => ids.forEach((id) => window.clearTimeout(id))
  }, [reduce, finish])

  /* restore the status bar if the intro is torn down another way */
  useEffect(
    () => () => {
      if (activeIntro === me.current && store.get().statusBar === 'light') store.set({ statusBar: 'auto' })
    },
    [],
  )

  /* layout (px, measured) */
  const L = useMemo(() => {
    const { w, h, st, sb } = box
    const lw = Math.min(232, w - 120)
    const lh = (lw * LOGO_H) / LOGO_W
    const cy0 = h * 0.41 // splash logo centre
    const dockScale = 88 / lw
    const cy1 = st + 18 + (lh * dockScale) / 2
    // drawing region between the docked logo and the caption
    const top = st + 18 + lh * dockScale + 18
    const bottom = h - sb - 142
    const bw = BOUNDS.x1 - BOUNDS.x0
    const bh = BOUNDS.y1 - BOUNDS.y0
    const sc = Math.min(1.3, (w - 36) / bw, (bottom - top) / bh)
    const vb = (cx: number, cy: number, z: number, sy: number) =>
      `${(cx - w / 2 / (sc * z)).toFixed(2)} ${(cy - sy / (sc * z)).toFixed(2)} ${(w / (sc * z)).toFixed(2)} ${(h / (sc * z)).toFixed(2)}`
    const b2 = BOXES.find((b) => b.id === 'b2')!
    const room = TAGS.find((t) => t.code === '2111')!.at
    const vb0 = vb((BOUNDS.x0 + BOUNDS.x1) / 2, (BOUNDS.y0 + BOUNDS.y1) / 2, 1, top + (bottom - top) * 0.47)
    const vb1 = vb(b2.top[0] - 10, b2.top[1] + b2.hPx * 0.62, Z1, h * 0.44)
    const vb2 = vb(room[0], room[1], Z2, h * 0.44)
    return { lw, lh, cy0, cy1, dockScale, top, vb0, cam: [vb0, vb1, vb2], iris: Math.hypot(w, h) + 160 }
  }, [box])

  const night = dark || stage !== 'logo'
  // browser chrome: night once the iris has covered the top (same moment as the status bar)
  useNightThemeColor(!ended && (dark || topDark), me, rootRef)
  const zoom = stage === 'camera' || stage === 'welcome' || stage === 'out'
  const greet = stage === 'welcome' || stage === 'out'
  const now = useMemo(() => new Date(), [])

  // the night ground spreads as a soft iris from the logo (no grey cross-fade)
  const nightStyle = { '--iy': `${Math.round(L.cy0 + L.lh * 0.25)}px` } as Record<string, string>
  const irisTo = { '--ir': `${night ? Math.round(L.iris) : 0}px` } as Record<string, string>
  const irisFrom = { '--ir': `${dark ? Math.round(L.iris) : 0}px` } as Record<string, string>

  return (
    <motion.div
      ref={rootRef}
      className={['intro', night ? 'is-night' : 'is-paper', topDark || dark ? 'is-top-dark' : '', reduce ? 'is-reduced' : ''].join(' ')}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: reduce ? 1 : 1.04 }}
      transition={{ duration: reduce ? 0.35 : 0.6, ease: EASE }}
      role="dialog"
      aria-label="مقدمة التطبيق"
    >
      <div className="in-probe" ref={probeRef} aria-hidden />
      <div className="in-paper" aria-hidden />
      <motion.div className="in-night" aria-hidden style={nightStyle} initial={irisFrom} animate={irisTo} transition={{ duration: 0.95, ease: [0.5, 0, 0.3, 1] }} />

      {!reduce && (
        <>
          {/* campus drawing + camera */}
          <motion.svg
            className="in-sketch"
            viewBox={L.vb0}
            initial={false}
            animate={{ viewBox: zoom ? L.cam : L.vb0 }}
            transition={{ viewBox: { duration: 1.7, times: [0, 0.5, 1], ease: [EASE_CAM, EASE_PUSH] } }}
            aria-hidden
          >
            <defs>
              <radialGradient id="sk-fade-g" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0" stopColor="white" stopOpacity="1" />
                <stop offset="0.65" stopColor="white" stopOpacity="0.55" />
                <stop offset="1" stopColor="white" stopOpacity="0" />
              </radialGradient>
              <mask id="sk-fade" maskUnits="userSpaceOnUse" x={-400} y={-400} width={800} height={800}>
                <rect x={-300} y={-260} width={600} height={520} fill="url(#sk-fade-g)" />
              </mask>
            </defs>
            <motion.g initial={{ opacity: 1 }} animate={{ opacity: greet ? 0 : 1 }} transition={{ duration: 0.5, ease: [0.4, 0, 1, 1] }}>
              <CampusSketch t={{ plan: T.plan, tags: T.tags }} stage={stage} />
            </motion.g>
          </motion.svg>

          {/* north arrow (screen corner, follows the drawing's projection) */}
          <motion.svg
            className="in-north"
            style={{ top: L.top - 4 }}
            viewBox="-16 -16 32 32"
            initial={{ opacity: 0 }}
            animate={{ opacity: stage === 'plan' ? 1 : 0 }}
            transition={stage === 'plan' ? { delay: T.plan + 1.1 - T.night, duration: 0.6 } : { duration: 0.35 }}
            aria-hidden
          >
            <circle r={11} className="sk-north-c" />
            <path className="sk-north-n" d={`M ${f2(N.dx * 8.5)} ${f2(N.dy * 8.5)} L ${f2(-N.dy * 3)} ${f2(N.dx * 3)} L ${f2(N.dy * 3)} ${f2(-N.dx * 3)} Z`} />
            <path className="sk-north-s" d={`M ${f2(-N.dx * 8.5)} ${f2(-N.dy * 8.5)} L ${f2(-N.dy * 3)} ${f2(N.dx * 3)} L ${f2(N.dy * 3)} ${f2(-N.dx * 3)} Z`} />
          </motion.svg>
          <motion.div
            className="in-north-t"
            style={{ top: L.top - 4 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: stage === 'plan' ? 1 : 0 }}
            transition={stage === 'plan' ? { delay: T.plan + 1.2 - T.night, duration: 0.6 } : { duration: 0.35 }}
            aria-hidden
          >
            ش
          </motion.div>

          {/* caption under the drawing */}
          <motion.div
            className="in-caption"
            initial={{ opacity: 0, y: 10 }}
            animate={
              stage === 'plan'
                ? { opacity: 1, y: 0, transition: { delay: T.caption - T.night, duration: 0.6, ease: EASE } }
                : { opacity: 0, y: stage === 'logo' ? 10 : -6, transition: { duration: 0.4 } }
            }
          >
            <div className="in-cap-title">جامعتك كاملة، منظّمة رقمياً</div>
            <div className="in-cap-sub">كل مبنى برقم، وكل قاعة برمز يدلّك عليها</div>
            <div className="in-cap-note">مخطط تصوري للحرم الجامعي</div>
          </motion.div>
        </>
      )}

      {/* official logo: splash → docked at the top */}
      <motion.div
        className="in-logo"
        style={{ width: L.lw, height: L.lh, marginLeft: -L.lw / 2, top: -L.lh / 2 }}
        initial={{ y: L.cy0, scale: 1, opacity: reduce ? 0 : 1 }}
        animate={reduce ? { y: L.cy0, opacity: 1 } : { y: stage === 'logo' ? L.cy0 : L.cy1, scale: stage === 'logo' ? 1 : L.dockScale, opacity: stage === 'out' ? 0 : 1 }}
        transition={reduce ? { duration: 0.35 } : { y: { duration: 1.05, ease: EASE_CAM }, scale: { duration: 1.05, ease: EASE_CAM }, opacity: { duration: 0.3 } }}
      >
        {!dark && (
          <motion.div className="in-logo-layer" initial={{ opacity: 1 }} animate={{ opacity: night ? 0 : 1 }} transition={{ delay: night ? 0.1 : 0, duration: 0.45, ease: EASE }}>
            <LogoMark white={false} t={T} instant={reduce} />
          </motion.div>
        )}
        <motion.div className="in-logo-layer" initial={{ opacity: dark ? 1 : 0 }} animate={{ opacity: night ? 1 : 0 }} transition={{ delay: night ? 0.1 : 0, duration: 0.45, ease: EASE }}>
          <LogoMark white t={T} instant={reduce} decorative={!dark} />
        </motion.div>
      </motion.div>

      {/* product name */}
      <motion.div
        className="in-title"
        style={{ top: L.cy0 + L.lh / 2 + 26 }}
        initial={{ opacity: 0, y: 8 }}
        animate={stage === 'logo' ? { opacity: 1, y: 0 } : { opacity: 0, y: -10 }}
        transition={stage === 'logo' ? { delay: reduce ? 0.1 : T.title, duration: reduce ? 0.3 : 0.7, ease: EASE } : { duration: 0.3, ease: EASE }}
      >
        <div className="in-title-en en">BPC CAMPUS</div>
        <motion.div className="in-title-ar" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0.15 : T.title + 0.15, duration: 0.6 }}>
          كليات بريدة <span className="in-bar" aria-hidden /> مرافقك الجامعي
        </motion.div>
      </motion.div>

      {/* personal welcome */}
      {greet && (
        <motion.div className="in-welcome" style={{ top: box.h * 0.43 }} initial={{ opacity: 1 }} animate={{ opacity: stage === 'out' ? 0 : 1, y: stage === 'out' ? -10 : 0 }} transition={{ duration: 0.25, ease: EASE }}>
          <motion.div className="in-w-date" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.32, duration: 0.55, ease: EASE }}>
            {fmtFull(now)} · {fmtHijri(now)}
          </motion.div>
          <motion.div className="in-w-hello" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.6, ease: EASE }}>
            {greeting(now)}، {STUDENT.firstName}
          </motion.div>
          <motion.div className="in-w-q" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.56, duration: 0.6, ease: EASE }}>
            وش تحتاج اليوم؟
          </motion.div>
        </motion.div>
      )}

      {/* skip */}
      {!reduce && (
        <motion.div
          className="in-skip-wrap"
          initial={{ opacity: 0 }}
          animate={{ opacity: greet ? 0 : 1 }}
          transition={{ delay: greet ? 0 : 0.5, duration: 0.4 }}
          style={{ pointerEvents: greet ? 'none' : 'auto' }}
        >
          <Pressable className="in-skip" feedback="dim" onPress={finish} aria-label="تخطي المقدمة">
            تخطي
            <CaretLeft size={13} weight="bold" />
          </Pressable>
        </motion.div>
      )}
    </motion.div>
  )
}
