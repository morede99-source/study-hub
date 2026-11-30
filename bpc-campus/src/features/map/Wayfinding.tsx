import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, animate, motion } from 'framer-motion'
import { ArrowLeft, CaretLeft, CaretRight, Check, Elevator, Exam, Pause, Play, Stairs, Wheelchair, X, MapTrifold } from '@phosphor-icons/react'
import { nav, useFlag } from '@/app/store'
import { CampusMapSVG, type MapViewBox } from '@/components/CampusMap'
import { FloorPlanSVG } from '@/components/FloorPlan'
import { PLAN, PLAN_M_PER_UNIT, buildingById, directionsTo, levelName, levelShort, placeById, type Building, type Pt, type Room } from '@/data/campus'
import { fmtTime } from '@/lib/time'
import { Button, ConceptTag, EmptyState, Pressable, Screen } from '@/ui'
import { STEP_ICON } from './parts'
import { fmtMeters, metersWord, roundM, minutesWord, plen, pointAt, roomContext, routeToBuilding, routeToMosque, slicePath, walkSteps, type RoomContext, type StepIcon } from './lib'
import { useParams } from '@/app/route'

/* ============================================================================
   WAYFINDING — immersive, Apple-Maps-like turn-by-turn (simulated).
   Outdoor steps run on the campus map, indoor steps on the floor plan, with a
   'you' puck that walks along the route and a camera that follows each step.
   ========================================================================== */

type View = { kind: 'campus' } | { kind: 'plan'; level: number }
interface Box {
  x: number
  y: number
  w: number
  h: number
}
interface NavStep {
  icon: StepIcon
  text: string
  meters: number
  view: View
  path: Pt[]
  from: number
  to: number
  focus: Box
  floorChange?: { from: number; to: number; via: 'stairs' | 'elevator' }
}
interface NavPlan {
  title: string
  subtitle: string
  building?: Building
  room?: Room
  campus: Pt[]
  plans: Record<number, Pt[]>
  steps: NavStep[]
  totalMeters: number
  minutes: number
  context: RoomContext | null
}

const CAMPUS_WORLD: MapViewBox = { x: -160, y: -120, w: 880, h: 1040 }
const PLAN_VB = { x: -6, y: -6, w: PLAN.W + 12, h: PLAN.H + 12 }
const K_CAMPUS = 1
const K_PLAN = 2.4

function boxOf(pts: Pt[], pad: number, min = 0): Box {
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  let x0 = Math.min(...xs) - pad
  let y0 = Math.min(...ys) - pad
  let w = Math.max(...xs) + pad - x0
  let h = Math.max(...ys) + pad - y0
  if (w < min) {
    x0 -= (min - w) / 2
    w = min
  }
  if (h < min) {
    y0 -= (min - h) / 2
    h = min
  }
  return { x: x0, y: y0, w, h }
}

/* ------------------------------ plan builder ------------------------------ */
function buildPlan(p: { code?: string; building?: string; place?: string }, accessible: boolean): NavPlan | null {
  const code = p.code ?? (p.place ? placeById(p.place)?.room : undefined)
  if (code) {
    const d = directionsTo(String(code), { accessible })
    if (!d) return null
    const { room, building: b, floor } = d
    const L = room.level
    const ws = walkSteps(d.campus, '')
    ws.pop() // arrival handled by the indoor steps
    const steps: NavStep[] = ws.map((s) => ({ icon: s.icon, text: s.text, meters: s.meters, view: { kind: 'campus' }, path: d.campus, from: s.t0, to: s.t1, focus: boxOf(slicePath(d.campus, s.t0, s.t1), 70, 220) }))
    const coreX = accessible ? PLAN.elevatorExit.x : PLAN.coreExit.x
    const cy = (PLAN.corridorY1 + PLAN.corridorY2) / 2
    const groundPath: Pt[] = [PLAN.entranceDoor, { x: PLAN.entranceDoor.x, y: cy }, { x: coreX, y: cy }, { x: coreX, y: PLAN.corridorY1 - 4 }]
    const ds = d.steps
    const indoorPlanM = plen(d.plan) * PLAN_M_PER_UNIT
    if (L > 0) {
      steps.push({ icon: ds[1].icon, text: ds[1].text, meters: plen(groundPath) * PLAN_M_PER_UNIT, view: { kind: 'plan', level: 0 }, path: groundPath, from: 0, to: 1, focus: { x: 120, y: 0, w: 120, h: 226 } })
      steps.push({ icon: ds[2].icon, text: ds[2].text, meters: L * 12, view: { kind: 'plan', level: L }, path: d.plan, from: 0, to: 0, focus: { x: 130, y: 0, w: 100, h: 140 }, floorChange: { from: 0, to: L, via: accessible ? 'elevator' : 'stairs' } })
      steps.push({ icon: ds[3].icon, text: ds[3].text, meters: indoorPlanM * 0.75, view: { kind: 'plan', level: L }, path: d.plan, from: 0, to: 0.75, focus: boxOf(d.plan, 26, 120) })
      steps.push({ icon: ds[4].icon, text: ds[4].text, meters: indoorPlanM * 0.25, view: { kind: 'plan', level: L }, path: d.plan, from: 0.75, to: 1, focus: boxOf([...d.plan.slice(-2), { x: room.x, y: room.y }, { x: room.x + room.w, y: room.y + room.h }], 18, 110) })
    } else {
      steps.push({ icon: ds[1].icon, text: ds[1].text, meters: 8, view: { kind: 'plan', level: 0 }, path: d.plan, from: 0, to: 0.18, focus: { x: 120, y: 60, w: 120, h: 166 } })
      steps.push({ icon: ds[2].icon, text: ds[2].text, meters: indoorPlanM * 0.62, view: { kind: 'plan', level: 0 }, path: d.plan, from: 0.18, to: 0.8, focus: boxOf(d.plan, 26, 120) })
      steps.push({ icon: ds[3].icon, text: ds[3].text, meters: indoorPlanM * 0.2, view: { kind: 'plan', level: 0 }, path: d.plan, from: 0.8, to: 1, focus: boxOf([...d.plan.slice(-2), { x: room.x, y: room.y }, { x: room.x + room.w, y: room.y + room.h }], 18, 110) })
    }
    // reconcile with the canonical figures of directionsTo(): the campus legs add
    // up to d.campusMeters and the indoor legs to d.indoorMeters, so the total is
    // the same d.totalMeters shown on the room card, the map and the assistant.
    const nCampus = ws.length
    const fit = (list: NavStep[], target: number) => {
      const sum = list.reduce((a, x) => a + x.meters, 0)
      if (sum > 0) list.forEach((x) => (x.meters *= target / sum))
    }
    fit(steps.slice(0, nCampus), d.campusMeters)
    fit(steps.slice(nCampus), d.indoorMeters)
    const label = room.kind === 'lecture' ? `القاعة ${room.code}` : room.name
    return {
      title: p.place ? placeById(p.place)?.name ?? label : label,
      subtitle: `مبنى ${b.number} · ${floor.name}`,
      building: b,
      room,
      campus: d.campus,
      plans: L > 0 ? { 0: groundPath, [L]: d.plan } : { 0: d.plan },
      steps,
      totalMeters: d.totalMeters,
      minutes: d.minutes,
      context: roomContext(room.code),
    }
  }
  const b = p.building ? buildingById(p.building) : undefined
  const isMosque = p.place === 'mosque'
  if (!b && !isMosque) return null
  const r = b ? routeToBuilding(b) : routeToMosque()
  const dest = b ? `المدخل الرئيسي لمبنى ${b.number}` : 'مدخل جامع الكليات'
  const ws = walkSteps(r.campus, `وصلت إلى ${dest}`)
  const steps: NavStep[] = ws.map((s, i) => ({
    icon: s.icon,
    text: s.text,
    meters: s.meters,
    view: { kind: 'campus' },
    path: r.campus,
    from: s.t0,
    to: s.t1,
    focus: i === ws.length - 1 ? boxOf([r.campus[r.campus.length - 1]], 90, 200) : boxOf(slicePath(r.campus, s.t0, s.t1), 70, 220),
  }))
  return { title: b ? `مبنى ${b.number} — ${b.short}` : 'جامع الكليات', subtitle: b ? b.name : 'الحرم الجامعي', building: b, campus: r.campus, plans: {}, steps, totalMeters: r.meters, minutes: r.minutes, context: null }
}

/* =============================== Screen =================================== */
export function Wayfinding() {
  const p = useParams<{ code?: string; accessible?: boolean; building?: string; place?: string }>()
  const pref = useFlag<boolean>('a11yRoutes', false)
  const accessible = p.accessible ?? pref
  const plan = useMemo(() => buildPlan(p, accessible), [p.code, p.building, p.place, accessible])
  if (!plan)
    return (
      <Screen title="الملاحة">
        <EmptyState icon={MapTrifold} title="لا يمكن بدء الملاحة" message="الوجهة غير موجودة في مخطط الحرم." action={<Button variant="tinted" onPress={() => nav.dismiss()}>إغلاق</Button>} />
      </Screen>
    )
  return <NavRun plan={plan} accessible={accessible} />
}

function NavRun({ plan, accessible }: { plan: NavPlan; accessible: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const topRef = useRef<HTMLDivElement>(null)
  const botRef = useRef<HTMLDivElement>(null)
  const [vp, setVp] = useState({ w: 393, h: 852, top: 220, bottom: 230 })
  useLayoutEffect(() => {
    const on = () => {
      const r = rootRef.current
      if (!r) return
      setVp({ w: r.offsetWidth, h: r.offsetHeight, top: (topRef.current?.offsetTop ?? 0) + (topRef.current?.offsetHeight ?? 160) + 10, bottom: (botRef.current?.offsetHeight ?? 220) + 10 })
    }
    on()
    const ro = new ResizeObserver(on)
    rootRef.current && ro.observe(rootRef.current)
    topRef.current && ro.observe(topRef.current)
    botRef.current && ro.observe(botRef.current)
    return () => ro.disconnect()
  }, [])

  const [i, setI] = useState(0)
  const [t, setT] = useState(plan.steps[0].from)
  const [playing, setPlaying] = useState(true)
  const [arrived, setArrived] = useState(false)
  const startedAt = useRef(Date.now())
  const step = plan.steps[i]
  const last = i === plan.steps.length - 1

  // walk the puck along the current step
  const anim = useRef<ReturnType<typeof animate> | null>(null)
  const runStep = useCallback(
    (k: number, delay = 0.35) => {
      anim.current?.stop()
      const s = plan.steps[k]
      setT(s.from)
      if (s.to <= s.from) return
      const dur = Math.min(3.4, Math.max(1.3, s.meters / 70))
      anim.current = animate(s.from, s.to, { duration: dur, delay, ease: [0.4, 0, 0.3, 1], onUpdate: setT })
    },
    [plan.steps],
  )
  useEffect(() => {
    const id = window.setTimeout(() => runStep(0, 0), 650)
    return () => {
      window.clearTimeout(id)
      anim.current?.stop()
    }
  }, [runStep])

  const go = useCallback(
    (k: number) => {
      if (k >= plan.steps.length) {
        anim.current?.stop()
        setPlaying(false)
        setArrived(true)
        return
      }
      if (k < 0) return
      setI(k)
      runStep(k)
    },
    [plan.steps.length, runStep],
  )

  // simulated walking: auto-advance when the puck reaches the end of the step
  useEffect(() => {
    if (!playing || arrived) return
    const s = plan.steps[i]
    const done = t >= s.to - 0.0005
    if (!done) return
    const id = window.setTimeout(() => go(i + 1), last ? 1000 : s.to > s.from ? 1300 : 2200)
    return () => window.clearTimeout(id)
  }, [playing, t, i, last, arrived, go, plan.steps])

  /* --------------------------- remaining / ETA --------------------------- */
  const frac = step.to > step.from ? Math.min(1, Math.max(0, (t - step.from) / (step.to - step.from))) : 1
  const remaining = Math.max(0, Math.round(step.meters * (1 - frac) + plan.steps.slice(i + 1).reduce((s, x) => s + x.meters, 0)))
  const doneM = plan.totalMeters - remaining
  const remMin = Math.max(remaining > 0 ? 1 : 0, Math.round(remaining / 75 + (plan.room ? plan.room.level * 0.4 * (i < plan.steps.length - 2 ? 1 : 0) : 0)))
  const eta = new Date(Date.now() + remMin * 60000)
  const toNext = Math.round(step.meters * (1 - frac))

  /* ------------------------------- camera -------------------------------- */
  const view = step.view
  const viewKey = view.kind === 'campus' ? 'campus' : `plan-${view.level}`
  const K = view.kind === 'campus' ? K_CAMPUS : K_PLAN
  const vb = view.kind === 'campus' ? CAMPUS_WORLD : PLAN_VB
  const cam = useMemo(() => {
    const f = step.focus
    const availH = Math.max(160, vp.h - vp.top - vp.bottom)
    let s = Math.min((vp.w * 0.9) / (f.w * K), (availH * 0.9) / (f.h * K))
    s = Math.max(0.35, Math.min(view.kind === 'campus' ? 1.9 : 1.15, s))
    const cy = vp.top + availH / 2
    return { x: vp.w / 2 - (f.x + f.w / 2 - vb.x) * K * s, y: cy - (f.y + f.h / 2 - vb.y) * K * s, scale: s }
  }, [step.focus, vp, K, vb, view.kind])

  const puck = pointAt(step.path, t)
  const traveled = slicePath(step.path, 0, Math.max(0.0001, t))
  const tone = accessible ? 'var(--teal)' : 'var(--tint)'
  const I = STEP_ICON[step.icon]
  const next = plan.steps[i + 1]
  const NI = next ? STEP_ICON[next.icon] : null
  const plansForLevel = view.kind === 'plan' ? plan.plans[view.level] : undefined

  return (
    <div className="screen wf-root" ref={rootRef}>
      {/* ------------------------------ the map ------------------------------ */}
      <div className={['wf-stage', view.kind === 'plan' ? 'is-plan' : ''].join(' ')}>
        <AnimatePresence initial={false}>
          <motion.div key={viewKey} className="wf-layer" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
            <motion.div className="wf-world" style={{ width: vb.w * K, height: vb.h * K, originX: 0, originY: 0 }} initial={false} animate={cam} transition={{ type: 'spring', stiffness: 70, damping: 20, mass: 1 }}>
              {view.kind === 'campus' ? (
                <>
                  <CampusMapSVG viewBox={CAMPUS_WORLD} surroundings labels="full" depth={1} route={plan.campus} selected={plan.building?.id} dim={!!plan.building} north={false} routeTone={accessible ? 'accessible' : 'walk'} />
                  <svg className="wf-overlay" viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} aria-hidden>
                    {traveled.length > 1 && <path d={traveled.map((q, k) => `${k ? 'L' : 'M'} ${q.x} ${q.y}`).join(' ')} fill="none" stroke="var(--wf-done)" strokeWidth={6.4} strokeLinecap="round" strokeLinejoin="round" />}
                    <Puck x={puck.x} y={puck.y} angle={puck.angle} r={9} tone={tone} />
                  </svg>
                </>
              ) : (
                <div className="wf-plan">
                  <FloorPlanSVG building={plan.building!.number} level={view.level} highlight={plan.room && plan.room.level === view.level ? plan.room.code : undefined} route={plansForLevel} accessible={accessible}>
                    {traveled.length > 1 && <path d={traveled.map((q, k) => `${k ? 'L' : 'M'} ${q.x} ${q.y}`).join(' ')} fill="none" stroke="var(--wf-done)" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />}
                    <Puck x={puck.x} y={puck.y} angle={puck.angle} r={5} tone={tone} />
                  </FloorPlanSVG>
                </div>
              )}
            </motion.div>
          </motion.div>
        </AnimatePresence>

        {/* keeps map labels and building badges from colliding with the status bar */}
        <div className="wf-topscrim" aria-hidden />

        {/* floor indicator for indoor views */}
        <AnimatePresence>
          {view.kind === 'plan' && (
            <motion.div key={`floor-${view.level}`} className="wf-floor" style={{ top: vp.top + 4 }} initial={{ opacity: 0, y: -6, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ type: 'spring', stiffness: 420, damping: 32 }}>
              {step.floorChange ? (
                <>
                  <span className="wf-floor-chip num">{levelShort(step.floorChange.from)}</span>
                  <ArrowLeft size={14} weight="bold" />
                  <span className="wf-floor-chip is-to num">{levelShort(step.floorChange.to)}</span>
                  {step.floorChange.via === 'elevator' ? <Elevator size={16} weight="fill" /> : <Stairs size={16} weight="fill" />}
                  <span>{levelName(step.floorChange.to)}</span>
                </>
              ) : (
                <>
                  <span className="wf-floor-chip is-to num">{levelShort(view.level)}</span>
                  <span>
                    مبنى {plan.building!.number} · {levelName(view.level)}
                  </span>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* --------------------------- instruction card --------------------------- */}
      <div className="wf-top" ref={topRef}>
        <motion.div className={['wf-card', accessible ? 'is-accessible' : ''].join(' ')} layout transition={{ type: 'spring', stiffness: 420, damping: 36 }}>
          <div className="wf-card-main">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={`i-${i}`} className="wf-card-icon" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }}>
                <I size={34} weight="bold" />
              </motion.span>
            </AnimatePresence>
            <div className="grow">
              <div className="wf-card-dist num">{toNext > 0 ? `${roundM(toNext)} م` : 'الآن'}</div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={`t-${i}`} className="wf-card-text" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.22 }}>
                  {step.text}
                </motion.div>
              </AnimatePresence>
            </div>
            <Pressable feedback="dim" className="wf-close" onPress={() => nav.dismiss()} aria-label="إنهاء الملاحة">
              <X size={16} weight="bold" />
            </Pressable>
          </div>
          {NI && next && (
            <div className="wf-card-next">
              <span className="t-caption w6">ثم</span>
              <NI size={15} weight="bold" />
              <span className="ellipsis grow">{next.text}</span>
            </div>
          )}
        </motion.div>
      </div>

      {/* ------------------------------ bottom panel ----------------------------- */}
      <div className="wf-bottom" ref={botRef}>
        <div className="wf-stats">
          <div className="wf-stat">
            <span className="wf-stat-v num">{fmtTime(eta).replace(/ [صم]$/, '')}</span>
            <span className="wf-stat-l">الوصول</span>
          </div>
          <div className="wf-stat">
            <span className="wf-stat-v num">{remMin}</span>
            <span className="wf-stat-l">{minutesWord(remMin)}</span>
          </div>
          <div className="wf-stat">
            <span className="wf-stat-v num">{remaining}</span>
            <span className="wf-stat-l">{metersWord(remaining)}</span>
          </div>
        </div>
        <div className="wf-progress" aria-label={`الخطوة ${i + 1} من ${plan.steps.length}`}>
          <div className="wf-progress-track">
            <motion.div className="wf-progress-fill" style={{ background: tone }} animate={{ width: `${(doneM / Math.max(1, plan.totalMeters)) * 100}%` }} transition={{ duration: 0.25 }} />
          </div>
          <div className="wf-progress-meta">
            <span>
              الخطوة <b className="num">{i + 1}</b> من <b className="num">{plan.steps.length}</b>
            </span>
            <span className="row" style={{ gap: 6 }}>
              {accessible && (
                <span className="wf-acc">
                  <Wheelchair size={12} weight="fill" /> ميسّر
                </span>
              )}
              <ConceptTag label="محاكاة" />
            </span>
          </div>
        </div>
        <div className="wf-controls">
          <Pressable feedback="scale" className="wf-btn" onPress={() => go(i - 1)} disabled={i === 0} aria-label="الخطوة السابقة">
            <CaretRight size={20} weight="bold" />
          </Pressable>
          <Pressable feedback="scale" className={['wf-btn', playing ? 'is-on' : ''].join(' ')} onPress={() => setPlaying((v) => !v)} aria-label={playing ? 'إيقاف المحاكاة' : 'محاكاة السير'}>
            {playing ? <Pause size={19} weight="fill" /> : <Play size={19} weight="fill" />}
          </Pressable>
          <Pressable feedback="scale" className={['wf-next', last ? 'is-arrive' : ''].join(' ')} onPress={() => go(i + 1)} aria-label={last ? 'وصلت' : 'الخطوة التالية'}>
            {last ? (
              <>
                <Check size={19} weight="bold" /> وصلت
              </>
            ) : (
              <>
                التالي <CaretLeft size={18} weight="bold" />
              </>
            )}
          </Pressable>
        </div>
        <div className="wf-dest">
          <span className="ellipsis">
            إلى <b>{plan.title}</b> · {plan.subtitle}
          </span>
        </div>
      </div>

      {/* --------------------------------- arrival ------------------------------- */}
      <AnimatePresence>{arrived && <Arrival plan={plan} seconds={Math.round((Date.now() - startedAt.current) / 1000)} onRestart={() => { setArrived(false); go(0) }} />}</AnimatePresence>
    </div>
  )
}

function Puck({ x, y, angle, r, tone }: { x: number; y: number; angle: number; r: number; tone: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform={`rotate(${angle})`}>
        <path d={`M 0 0 L ${-r * 2} ${-r * 4.2} A ${r * 4.6} ${r * 4.6} 0 0 1 ${r * 2} ${-r * 4.2} Z`} fill={tone} opacity={0.22} />
      </g>
      <circle r={r * 2.1} fill={tone} opacity={0.16} className="cm-pulse" />
      <circle r={r} fill={tone} stroke="var(--wf-ring)" strokeWidth={r * 0.36} />
    </g>
  )
}

/* -------------------------------- arrival ---------------------------------- */
function Arrival({ plan, seconds, onRestart }: { plan: NavPlan; seconds: number; onRestart: () => void }) {
  const ctx = plan.context
  return (
    <motion.div className="wf-arrive" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
      <motion.div className="wf-arrive-card" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 28, delay: 0.05 }}>
        <div className="wf-check">
          {[0, 1].map((k) => (
            <motion.span key={k} className="wf-check-ring" initial={{ scale: 0.6, opacity: 0.5 }} animate={{ scale: 1.9, opacity: 0 }} transition={{ duration: 1.6, delay: 0.35 + k * 0.45, ease: 'easeOut' }} />
          ))}
          <motion.svg width="92" height="92" viewBox="0 0 92 92" initial={{ scale: 0.7 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.15 }}>
            <circle cx="46" cy="46" r="44" fill="var(--green)" />
            <path className="wf-check-path" d="M 28 47 L 41 60 L 65 34" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
          </motion.svg>
        </div>
        <div className="t-title2" style={{ marginTop: 18 }}>
          وصلت إلى وجهتك
        </div>
        <div className="wf-arrive-dest">{plan.title}</div>
        <div className="t-subhead ink-2">{plan.subtitle}</div>
        <div className="wf-arrive-stats">
          <span className="num">{fmtMeters(plan.totalMeters)}</span>
          <span className="wf-dot" />
          <span className="num">{Math.max(1, Math.round(seconds / 60))} د (محاكاة)</span>
        </div>
        {ctx?.kind === 'exam' && (
          <div className="wf-arrive-ctx">
            <Exam size={20} weight="fill" className="c-gold" />
            <div className="grow">
              <div className="t-subhead w6">{ctx.title}</div>
              <div className="t-footnote ink-2">احضر قبل الموعد بـ 15 دقيقة · بالتوفيق</div>
            </div>
          </div>
        )}
        <div className="mp-col" style={{ gap: 10, width: '100%', marginTop: 20 }}>
          {ctx?.kind === 'exam' && (
            <Button
              full
              size="lg"
              variant="gold"
              icon={Exam}
              onPress={() => {
                nav.dismiss()
                nav.go('exams', 'examDetail', { id: ctx.exam.id })
              }}
            >
              تفاصيل الاختبار
            </Button>
          )}
          <Button full size="lg" variant={ctx?.kind === 'exam' ? 'gray' : 'filled'} onPress={() => nav.dismiss()}>
            تم
          </Button>
          <Button full variant="plain" onPress={onRestart}>
            إعادة المسار من البداية
          </Button>
        </div>
      </motion.div>
    </motion.div>
  )
}
