import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useTransform } from 'framer-motion'
import { TransformComponent, TransformWrapper, type ReactZoomPanPinchRef } from 'react-zoom-pan-pinch'
import {
  ArrowsIn,
  Books,
  Briefcase,
  Buildings,
  Car,
  ClockCountdown,
  Coffee,
  Compass,
  Exam,
  FirstAid,
  Info,
  MagnifyingGlass,
  MapPin,
  Mosque,
  NavigationArrow,
  PersonSimpleWalk,
  ShareNetwork,
  SquaresFour,
  Student,
  Toilet,
  Tooth,
  UsersThree,
  Wheelchair,
  X,
  CalendarCheck,
  GraduationCap,
  Stairs,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { nav, setFlag, useFlag } from '@/app/store'
import { screenTitles, useParams, useRoute } from '@/app/route'
import { CampusMapSVG, roofCenter, type MapViewBox } from '@/components/CampusMap'
import { BUILDINGS, CAMPUS, PLACES, buildingById, buildingByNumber, directionsTo, directionsToBuilding, levelName, roomByCode, type Building, type Pt } from '@/data/campus'
import { classesOn, studyDay, upcomingExams } from '@/data/student'
import { KIND_META, groupResults, search, type SearchItem, type SearchKind } from '@/lib/search'
import { fmtTime } from '@/lib/time'
import { Button, Chip, ConceptTag, DemoTag, IconTile, ListGroup, ListRow, OfficialTag, Pressable, SearchField } from '@/ui'
import { ActionRow, BuildingBadge, ConceptNote, StepList, shareLocation, toneCss } from './parts'
import { DEPARTMENT_IDS, fmtMeters, placesIn, routeToMosque, walkSteps } from './lib'

/* ============================================================================
   MAP — tab root. Apple-Maps-style full-bleed illustrated campus with
   pinch/drag/zoom, floating glass controls, constant-size markers and a
   persistent bottom sheet with three detents.
   ========================================================================== */

const WORLD: MapViewBox = { x: -260, y: -320, w: 1080, h: 1500 }
const CAMPUS_BOX = { x: 0, y: 30, w: CAMPUS.W, h: CAMPUS.H }

type Category = 'buildings' | 'offices' | 'facilities' | 'food' | 'parking' | 'wc' | 'prayer' | 'access'
type Detent = 'peek' | 'half' | 'full'

const CATS: { id: Category; label: string; icon: Icon }[] = [
  { id: 'buildings', label: 'المباني', icon: Buildings },
  { id: 'offices', label: 'الإدارات', icon: Briefcase },
  { id: 'facilities', label: 'المرافق', icon: SquaresFour },
  { id: 'wc', label: 'دورات المياه', icon: Toilet },
  { id: 'prayer', label: 'المصليات', icon: Mosque },
  { id: 'parking', label: 'المواقف', icon: Car },
  { id: 'food', label: 'الكافتيريا', icon: Coffee },
  { id: 'access', label: 'الوصول الميسّر', icon: Wheelchair },
]

type RouteState = { kind: 'building'; b: Building } | { kind: 'room'; code: string } | { kind: 'mosque' }

interface PinSpec {
  id: string
  x: number
  y: number
  icon: Icon
  label?: string
  color: string
  onPress?: () => void
}

/* ------------------------------ helpers ---------------------------------- */
function useMeasure<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const on = () => {
      // hidden tabs measure 0×0 — keep the last real size
      if (!el.offsetWidth || !el.offsetHeight) return
      setSize((p) => (p && p.w === el.offsetWidth && p.h === el.offsetHeight ? p : { w: el.offsetWidth, h: el.offsetHeight }))
    }
    on()
    const ro = new ResizeObserver(on)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, size] as const
}

const KIND_ICON: Partial<Record<SearchKind, Icon>> = {
  room: MapPin,
  office: Briefcase,
  building: Buildings,
  facility: SquaresFour,
  course: GraduationCap,
  service: Info,
  event: CalendarCheck,
  page: Compass,
}
const MAP_KINDS: SearchKind[] = ['room', 'office', 'building', 'facility']

const FACILITY_PLACES = ['library', 'cafeteria', 'clinic', 'clubs', 'activities-hall', 'dental-clinics', 'mosque', 'career']
const FAC_ICON: Record<string, Icon> = { library: Books, cafeteria: Coffee, clinic: FirstAid, clubs: UsersThree, 'activities-hall': CalendarCheck, 'dental-clinics': Tooth, mosque: Mosque, career: Student }

/** Marker anchor: near the roof's north edge so the name sits over the roof. */
const markerPoint = (b: Building, depth: number): Pt => {
  const c = roofCenter(b, depth)
  return { x: c.x, y: c.y - b.fp.d / 2 + 13 }
}

/* =============================== Screen =================================== */
export function MapHome() {
  const ctx = useRoute()
  const params = useParams<{ focus?: string; category?: Category; routeTo?: string; _n?: number }>()
  screenTitles.set(ctx.route.key, 'الخريطة') // during render so deep-linked pushes get the back label

  const [stageRef, size] = useMeasure<HTMLDivElement>()
  const probeTop = useRef<HTMLDivElement>(null)
  const probeBottom = useRef<HTMLDivElement>(null)
  const headRef = useRef<HTMLDivElement>(null)
  const [insets, setInsets] = useState({ top: 0, bottom: 84, head: 132 })
  useLayoutEffect(() => {
    setInsets({ top: probeTop.current?.offsetHeight ?? 0, bottom: probeBottom.current?.offsetHeight ?? 84, head: headRef.current?.offsetHeight ?? 132 })
  }, [size?.w, size?.h])

  /* ------------------------------ state ------------------------------ */
  const [selected, setSelected] = useState<string | undefined>(params.focus)
  const [category, setCategory] = useState<Category | null>(params.category ?? null)
  const [route, setRoute] = useState<RouteState | null>(null)
  const [is3d, setIs3d] = useState(true)
  const [depth, setDepth] = useState(1.15)
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [detent, setDetent] = useState<Detent>('peek')
  const recents = useFlag<SearchItem[]>('mapRecents', [])
  const a11yPref = useFlag<boolean>('a11yRoutes', false)

  /* ------------------------------ sheet ------------------------------ */
  const H = size?.h ?? 852
  const detents = useMemo(
    () => ({
      peek: insets.bottom + insets.head + 6,
      half: Math.round(H * 0.5),
      full: H - insets.top - 10,
    }),
    [H, insets],
  )
  const sheetH = useMotionValue(detents.peek)
  const scrim = useTransform(sheetH, [detents.half, detents.full], [0, 0.32])
  const badgeBottom = useTransform(sheetH, (h) => h + 10)
  const badgeOpacity = useTransform(sheetH, [detents.half, detents.half + 60], [1, 0])
  const [offHome, setOffHome] = useState(false)
  useEffect(() => {
    // keep the current detent when sizes change
    sheetH.set(detents[detent])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detents.peek, detents.half, detents.full])
  const snap = useCallback(
    (d: Detent) => {
      setDetent(d)
      animate(sheetH, detents[d], { type: 'spring', stiffness: 420, damping: 42, mass: 0.9 })
    },
    [detents, sheetH],
  )

  /* ------------------------------ camera ----------------------------- */
  const tw = useRef<ReactZoomPanPinchRef>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const fitScale = useMemo(() => {
    if (!size) return 0.7
    const visH = size.h - detents.peek - insets.top - 20
    return Math.min(size.w / (CAMPUS_BOX.w + 20), visH / (CAMPUS_BOX.h + 10))
  }, [size, detents.peek, insets.top])

  const posFor = useCallback(
    (cx: number, cy: number, s: number, sheetVisible: number) => {
      if (!size) return { x: 0, y: 0 }
      const top = insets.top + 26
      const bottom = size.h - sheetVisible
      const sy = (top + bottom) / 2
      return { x: size.w / 2 - (cx - WORLD.x) * s, y: sy - (cy - WORLD.y) * s }
    },
    [size, insets.top],
  )
  const initial = useMemo(() => {
    const p = posFor(CAMPUS_BOX.x + CAMPUS_BOX.w / 2, CAMPUS_BOX.y + CAMPUS_BOX.h / 2 + 8, fitScale, detents.peek)
    return { ...p, s: fitScale }
  }, [posFor, fitScale, detents.peek])

  const homeRef = useRef(initial)
  homeRef.current = initial
  const offRef = useRef(false)
  const applyOverlay = useCallback((x: number, y: number, s: number) => {
    const el = overlayRef.current
    if (!el) return
    el.style.setProperty('--tx', String(x))
    el.style.setProperty('--ty', String(y))
    el.style.setProperty('--k', String(s))
    const z = s < 0.95 ? 'far' : s < 1.6 ? 'mid' : 'near'
    if (el.dataset.zoom !== z) el.dataset.zoom = z
    const h = homeRef.current
    const off = Math.abs(s - h.s) / h.s > 0.1 || Math.hypot(x - h.x, y - h.y) > 60
    if (off !== offRef.current) {
      offRef.current = off
      setOffHome(off)
    }
  }, [])

  const flyTo = useCallback(
    (pts: Pt[], opts: { sheet?: Detent; minScale?: number; maxScale?: number; pad?: number } = {}) => {
      if (!size || !tw.current) return
      const sheetVisible = detents[opts.sheet ?? detent]
      const xs = pts.map((p) => p.x)
      const ys = pts.map((p) => p.y)
      const pad = opts.pad ?? 50
      const bw = Math.max(...xs) - Math.min(...xs) + pad * 2
      const bh = Math.max(...ys) - Math.min(...ys) + pad * 2
      const visH = size.h - sheetVisible - insets.top - 16
      let s = Math.min(size.w / bw, visH / bh)
      s = Math.max(opts.minScale ?? fitScale * 0.9, Math.min(opts.maxScale ?? 2.2, s))
      const p = posFor((Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2, s, sheetVisible)
      tw.current.setTransform(p.x, p.y, s, 650, 'easeOut')
    },
    [size, detents, detent, insets.top, fitScale, posFor],
  )

  /* ------------------------------ actions ---------------------------- */
  const moved = useRef(false)
  const down = useRef<{ x: number; y: number } | null>(null)

  const selectBuilding = useCallback(
    (b: Building, opts: { fly?: boolean } = {}) => {
      setSelected(b.id)
      setRoute(null)
      setSearching(false)
      setQuery('')
      snap('half')
      if (opts.fly !== false) {
        const c = roofCenter(b, depth)
        flyTo([{ x: b.fp.x, y: b.fp.y - 30 }, { x: b.fp.x + b.fp.w + 20, y: b.fp.y + b.fp.d + 10 }, c], { sheet: 'half', minScale: fitScale * 1.3, maxScale: 1.4, pad: 70 })
      }
    },
    [depth, flyTo, fitScale, snap],
  )

  const clearSelection = useCallback(() => {
    setSelected(undefined)
    setRoute(null)
    snap('peek')
  }, [snap])

  const routePoints = useMemo<Pt[] | undefined>(() => {
    if (!route) return undefined
    if (route.kind === 'building') return directionsToBuilding(route.b).campus
    if (route.kind === 'room') return directionsTo(route.code)?.campus
    return routeToMosque().campus
  }, [route])

  const startRoute = useCallback(
    (r: RouteState) => {
      setRoute(r)
      setSearching(false)
      if (r.kind === 'building') setSelected(r.b.id)
      else if (r.kind === 'room') setSelected(buildingByNumber(roomByCode(r.code)!.building)!.id)
      else setSelected(undefined)
      setCategory(null)
      snap('half')
      const pts = r.kind === 'building' ? directionsToBuilding(r.b).campus : r.kind === 'room' ? directionsTo(r.code)!.campus : routeToMosque().campus
      const tb = r.kind === 'building' ? r.b : r.kind === 'room' ? buildingByNumber(roomByCode(r.code)!.building)! : null
      const extra = tb ? [{ x: tb.fp.x, y: tb.fp.y - tb.levels * 8 - 26 }, { x: tb.fp.x + tb.fp.w, y: tb.fp.y }] : [{ x: CAMPUS.mosque.x, y: CAMPUS.mosque.y - 30 }]
      window.setTimeout(() => flyTo([...pts, ...extra], { sheet: 'half', pad: 34, maxScale: 1.3 }), 60)
    },
    [flyTo, snap],
  )

  const recenter = useCallback(() => {
    const y = CAMPUS.youAreHere
    flyTo([{ x: y.x - 110, y: y.y - 120 }, { x: y.x + 110, y: y.y + 40 }], { minScale: fitScale * 1.6, maxScale: 1.9, pad: 10 })
  }, [flyTo, fitScale])

  const showAll = useCallback(() => {
    if (!tw.current) return
    const p = posFor(CAMPUS_BOX.x + CAMPUS_BOX.w / 2, CAMPUS_BOX.y + CAMPUS_BOX.h / 2 + 8, fitScale, detents[detent === 'full' ? 'half' : detent])
    tw.current.setTransform(p.x, p.y, fitScale, 600, 'easeOut')
  }, [posFor, fitScale, detents, detent])

  const toggle3d = () => {
    const to = is3d ? 0 : 1.15
    setIs3d(!is3d)
    animate(depth, to, { duration: 0.55, ease: [0.32, 0.72, 0, 1], onUpdate: setDepth })
  }

  const pickCategory = (c: Category | null) => {
    setCategory(c)
    setSelected(undefined)
    setRoute(null)
    setSearching(false)
    if (c) {
      snap('half')
      const spec = categorySpec(c)
      const pts = spec.pins.length ? spec.pins.map((p) => ({ x: p.x, y: p.y })) : spec.highlight.map((id) => roofCenter(buildingById(id)!, depth))
      if (pts.length > 1) window.setTimeout(() => flyTo(pts, { sheet: 'half', pad: 70, maxScale: 1.4 }), 40)
      else if (pts.length === 1) window.setTimeout(() => flyTo([{ x: pts[0].x - 90, y: pts[0].y - 70 }, { x: pts[0].x + 90, y: pts[0].y + 70 }], { sheet: 'half', pad: 10, maxScale: 1.7 }), 40)
    } else snap('peek')
  }

  /* ------------------------- params (deep links) --------------------- */
  const applied = useRef<string>('')
  useEffect(() => {
    if (!size) return
    const key = JSON.stringify(params)
    if (applied.current === key) return
    applied.current = key
    if (params.routeTo && roomByCode(params.routeTo)) startRoute({ kind: 'room', code: params.routeTo })
    else if (params.focus && buildingById(params.focus)) selectBuilding(buildingById(params.focus)!)
    else if (params.category) pickCategory(params.category)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, size])

  /* ------------------------------ search ----------------------------- */
  const results = useMemo(() => {
    const q = query.trim()
    if (!q) return []
    const all = search(q, 60)
    const mapFirst = all.filter((r) => MAP_KINDS.includes(r.kind) || r.action.tab === 'map')
    return groupResults(mapFirst.slice(0, 24))
  }, [query])
  const otherCount = useMemo(() => (query.trim() ? search(query.trim(), 60).filter((r) => !MAP_KINDS.includes(r.kind) && r.action.tab !== 'map').length : 0), [query])

  const openItem = (it: SearchItem) => {
    const slim: SearchItem = { id: it.id, kind: it.kind, title: it.title, subtitle: it.subtitle, action: it.action }
    setFlag('mapRecents', [slim, ...recents.filter((r) => r.id !== it.id)].slice(0, 5))
    const a = it.action
    if (a.tab === 'map' && a.screen === 'building' && a.params?.id && buildingById(a.params.id)) {
      selectBuilding(buildingById(a.params.id)!)
      return
    }
    if (a.tab === 'map' && a.screen === 'map') {
      setSearching(false)
      setQuery('')
      if (a.params?.category) pickCategory(a.params.category)
      else if (a.params?.focus) selectBuilding(buildingById(a.params.focus)!)
      return
    }
    if (a.present) return nav.present(a.screen, a.params)
    if (a.tab === 'map') return nav.push(a.screen, a.params)
    nav.go(a.tab, a.screen, a.params)
  }

  /* ------------------------------ derived ---------------------------- */
  const selB = selected ? buildingById(selected) : undefined
  const spec = category ? categorySpec(category) : null
  const highlightIds = spec?.highlight
  const todayExam = useMemo(() => upcomingExams()[0], [])
  const nextClass = useMemo(() => {
    const { weekday } = studyDay()
    const now = new Date()
    const list = classesOn(weekday)
    return list.find((s) => s.end[0] * 60 + s.end[1] > now.getHours() * 60 + now.getMinutes()) ?? list[0]
  }, [])

  /* ------------------------------ sheet drag -------------------------- */
  const drag = useRef<{ y0: number; h0: number; samples: { t: number; y: number }[]; active: boolean; onGrab: boolean } | null>(null)
  const onHandleDown = (e: React.PointerEvent) => {
    const t = e.target as HTMLElement
    if (t.closest('input,.chip,.mp-no-drag')) return
    drag.current = { y0: e.clientY, h0: sheetH.get(), samples: [{ t: e.timeStamp, y: e.clientY }], active: false, onGrab: !!t.closest('.mp-grab') }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onHandleMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dy = e.clientY - d.y0
    if (!d.active && Math.abs(dy) < 5) return
    d.active = true
    let h = d.h0 - dy
    const min = detents.peek
    const max = detents.full
    if (h > max) h = max + (h - max) * 0.15
    if (h < min) h = min - (min - h) * 0.25
    sheetH.set(h)
    d.samples.push({ t: e.timeStamp, y: e.clientY })
    if (d.samples.length > 5) d.samples.shift()
  }
  const onHandleUp = (e: React.PointerEvent) => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (!d.active) {
      // tap on the grabber cycles detents
      if (d.onGrab) snap(detent === 'peek' ? 'half' : detent === 'half' ? 'full' : 'peek')
      return
    }
    const s = d.samples
    const v = s.length > 1 ? (s[s.length - 1].y - s[0].y) / Math.max(1, s[s.length - 1].t - s[0].t) : 0 // px/ms, +down
    const projected = sheetH.get() - v * 180
    const order: Detent[] = ['peek', 'half', 'full']
    let best: Detent = 'peek'
    for (const k of order) if (Math.abs(detents[k] - projected) < Math.abs(detents[best] - projected)) best = k
    if (best !== 'full' && searching) setSearching(false)
    snap(best)
  }

  /* --------------------------- map tap handling ----------------------- */
  const onStageDown = (e: React.PointerEvent) => {
    down.current = { x: e.clientX, y: e.clientY }
    moved.current = false
  }
  const onStageMove = (e: React.PointerEvent) => {
    if (down.current && Math.hypot(e.clientX - down.current.x, e.clientY - down.current.y) > 7) moved.current = true
  }
  const onMapClick = (e: React.MouseEvent) => {
    if (moved.current) return
    const t = e.target as Element
    if (t.closest('[data-building]') || t.closest('.mp-marker')) return
    if (searching) {
      setSearching(false)
      snap('peek')
      return
    }
    if (selected || route) clearSelection()
  }
  const onBuildingPress = useCallback(
    (b: Building) => {
      if (moved.current) return
      selectBuilding(b)
    },
    [selectBuilding],
  )

  /* --------------------------- overlay anchors ------------------------ */
  const anchor = (p: Pt): CSSProperties => ({ ['--ux' as any]: p.x - WORLD.x, ['--uy' as any]: p.y - WORLD.y })

  const ready = !!size

  return (
    <div className="screen mp-root" ref={stageRef}>
      <div className="mp-probe" ref={probeTop} style={{ height: 'var(--safe-top)' }} />
      <div className="mp-probe" ref={probeBottom} style={{ height: 'calc(var(--tabbar-h) + var(--safe-bottom))' }} />

      {/* ------------------------------ the map ------------------------------ */}
      <div className="mp-stage" onPointerDownCapture={onStageDown} onPointerMoveCapture={onStageMove} onClick={onMapClick}>
        {ready && (
          <TransformWrapper
            ref={tw}
            initialScale={initial.s}
            initialPositionX={initial.x}
            initialPositionY={initial.y}
            minScale={fitScale * 0.82}
            maxScale={3.2}
            limitToBounds
            doubleClick={{ step: 0.7 }}
            wheel={{ step: 0.1 }}
            panning={{ velocityDisabled: false }}
            onInit={(r) => applyOverlay(r.state.positionX, r.state.positionY, r.state.scale)}
            onTransformed={(_, st) => applyOverlay(st.positionX, st.positionY, st.scale)}
          >
            <TransformComponent wrapperClass="mp-tw" wrapperStyle={{ width: '100%', height: '100%' }}>
              <div style={{ width: WORLD.w, height: WORLD.h }}>
                <CampusMapSVG viewBox={WORLD} surroundings labels="none" depth={depth} selected={selected} highlight={highlightIds} dim={!!selected || !!highlightIds?.length} route={routePoints} onBuildingPress={onBuildingPress} north={false} routeTone={a11yPref ? 'accessible' : 'walk'} />
              </div>
            </TransformComponent>
          </TransformWrapper>
        )}

        {/* constant-size markers (Apple Maps style) */}
        <div className={['mp-overlay', spec?.pins.length ? 'is-pins' : ''].join(' ')} ref={overlayRef} data-zoom="far" style={{ ['--tx' as any]: initial.x, ['--ty' as any]: initial.y, ['--k' as any]: initial.s }}>
          {BUILDINGS.map((b) => {
            const on = b.id === selected
            const emph = highlightIds?.includes(b.id)
            const faded = (!!selected && !on) || (!!highlightIds?.length && !emph)
            const count = category === 'offices' ? placesIn(b).filter((p) => p.kind === 'office' || p.kind === 'service' || p.kind === 'academic').length : 0
            return (
              <div key={b.id} className="mp-anchor" style={anchor(markerPoint(b, depth))}>
                <Pressable
                  feedback="none"
                  className={['mp-marker', on ? 'is-on' : '', faded ? 'is-faded' : ''].join(' ')}
                  style={{ ['--c' as any]: toneCss(b.tone) }}
                  onPress={() => (on ? undefined : selectBuilding(b))}
                  aria-label={`مبنى ${b.number} — ${b.name}`}
                >
                  <span className="mp-marker-dot num">
                    {b.number}
                    {count > 0 && <span className="mp-marker-count num">{count}</span>}
                  </span>
                  <span className="mp-marker-label">{b.short}</span>
                </Pressable>
              </div>
            )
          })}
          {/* mosque */}
          <div className="mp-anchor" style={anchor({ x: CAMPUS.mosque.x + CAMPUS.mosque.w / 2 + 3, y: CAMPUS.mosque.y + CAMPUS.mosque.d / 2 - 8 * depth })}>
            <Pressable feedback="none" className={['mp-marker is-poi', (selected || highlightIds?.length) && category !== 'prayer' ? 'is-faded' : ''].join(' ')} style={{ ['--c' as any]: 'var(--green)' }} onPress={() => nav.push('place', { id: 'mosque' })} aria-label="جامع الكليات">
              <span className="mp-marker-dot">
                <Mosque size={15} weight="fill" />
              </span>
              <span className="mp-marker-label">جامع الكليات</span>
            </Pressable>
          </div>
          {/* gates (near zoom) */}
          {CAMPUS.gates.map((g) => (
            <div key={g.id} className="mp-anchor mp-zoom-mid" style={anchor({ x: g.x + (g.id === 'g2' ? 30 : 0), y: g.y + (g.id === 'g1' ? -14 : 16) })}>
              <span className="mp-tag">{g.name}</span>
            </div>
          ))}
          {/* parking labels (near zoom) */}
          {CAMPUS.parking.map((p) => (
            <div key={p.id} className="mp-anchor mp-zoom-mid" style={anchor({ x: p.x + p.w / 2, y: p.y + p.d / 2 + 18 })}>
              <span className="mp-tag">{p.name}</span>
            </div>
          ))}
          {/* category pins */}
          <AnimatePresence>
            {spec?.pins.map((p, i) => (
              <div key={`${category}-${p.id}`} className="mp-anchor" style={anchor(p)}>
                <motion.div initial={{ scale: 0.4, opacity: 0, y: 6 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ type: 'spring', stiffness: 520, damping: 30, delay: i * 0.025 }}>
                  <Pressable feedback="none" className="mp-pin" style={{ ['--c' as any]: p.color }} onPress={p.onPress} aria-label={p.label ?? ''}>
                    <span className="mp-pin-head">
                      <p.icon size={16} weight="fill" />
                    </span>
                    {p.label && <span className="mp-pin-label">{p.label}</span>}
                  </Pressable>
                </motion.div>
              </div>
            ))}
          </AnimatePresence>
          {/* you are here */}
          <div className="mp-anchor" style={anchor(CAMPUS.youAreHere)}>
            <div className="mp-you" aria-label="موقعك الحالي">
              <span className="mp-you-cone" />
              <span className="mp-you-pulse" />
              <span className="mp-you-dot" />
            </div>
          </div>
        </div>
      </div>

      {/* status bar scrim + sheet scrim */}
      <div className="mp-topscrim" aria-hidden />
      <motion.div className="mp-mapscrim" style={{ opacity: scrim }} aria-hidden />

      {/* ------------------------- floating controls ------------------------- */}
      <div className="mp-float-ctrls">
        <div className="mp-ctrl-stack">
          <Pressable feedback="dim" className="mp-ctrl mp-ctrl-text" onPress={toggle3d} aria-label={is3d ? 'عرض ثنائي الأبعاد' : 'عرض ثلاثي الأبعاد'}>
            {is3d ? '2D' : '3D'}
          </Pressable>
          <Pressable feedback="dim" className="mp-ctrl" onPress={recenter} aria-label="موقعي">
            <NavigationArrow size={18} weight="fill" style={{ transform: 'scaleX(-1)' }} />
          </Pressable>
        </div>
        <AnimatePresence>
          {offHome && (
            <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
              <Pressable feedback="dim" className="mp-ctrl mp-ctrl-solo" onPress={showAll} aria-label="عرض الحرم كاملاً">
                <ArrowsIn size={18} weight="bold" />
              </Pressable>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* conceptual-layout badge riding above the sheet (like Apple Maps' weather badge) */}
      <motion.div className="mp-float-badge" style={{ bottom: badgeBottom, opacity: badgeOpacity }}>
        <Pressable
          feedback="scale"
          className="mp-concept-pill"
          onPress={() =>
            nav.alert({
              title: 'خريطة تصورية للحرم',
              message: 'تخطيط تصوري لأغراض العرض — ليس مخططاً معمارياً رسمياً. أسماء الكليات والإدارات من الموقع الرسمي، وأرقام مباني الكليات (2 إلى 5) كما وردت في صفحات الكليات. أما مواقع المباني والأدوار وأرقام القاعات فتوضيحية.',
              actions: [{ label: 'حسناً', style: 'primary' }],
            })
          }
          aria-label="عن الخريطة التصورية"
        >
          <Compass size={13} weight="fill" />
          <span>مخطط تصوري</span>
          <Info size={13} weight="bold" className="ink-3" />
        </Pressable>
      </motion.div>

      {/* ---------------------------- bottom sheet ---------------------------- */}
      <motion.div className="mp-sheet" style={{ height: sheetH }}>
        <div className="mp-sheet-head" ref={headRef} onPointerDown={onHandleDown} onPointerMove={onHandleMove} onPointerUp={onHandleUp} onPointerCancel={onHandleUp}>
          <div className="mp-grab" aria-label="تغيير حجم اللوحة" role="button">
            <span />
          </div>
          <div className="mp-search">
            <SearchField
              value={query}
              onChange={(v) => {
                setQuery(v)
                if (!searching) setSearching(true)
              }}
              placeholder="ابحث عن قاعة، مبنى، إدارة…"
              onFocus={() => {
                setSearching(true)
                snap('full')
              }}
              showCancel={searching}
              onCancel={() => {
                setSearching(false)
                setQuery('')
                ;(document.activeElement as HTMLElement | null)?.blur?.()
                snap(selected || category ? 'half' : 'peek')
              }}
              onSubmit={(v) => {
                const g = groupResults(search(v, 10).filter((r) => MAP_KINDS.includes(r.kind)))
                if (g[0]?.items[0]) openItem(g[0].items[0])
              }}
            />
          </div>
          <div className="mp-chips hscroll">
            {CATS.map((c) => (
              <Chip key={c.id} icon={c.icon} selected={category === c.id} onPress={() => pickCategory(category === c.id ? null : c.id)}>
                {c.label}
              </Chip>
            ))}
          </div>
        </div>

        <div className="mp-sheet-body">
          <AnimatePresence mode="wait" initial={false}>
            {searching ? (
              <SheetPane key="search">
                {query.trim() ? (
                  <SearchResults groups={results} otherCount={otherCount} query={query} onOpen={openItem} />
                ) : (
                  <SearchSuggestions recents={recents} onOpen={openItem} onClear={() => setFlag('mapRecents', [])} examRoom={todayExam?.room} examTitle={todayExam ? `${todayExam.title} · ${fmtTime(todayExam.start)}` : undefined} onCategory={(c) => pickCategory(c)} onTry={setQuery} />
                )}
              </SheetPane>
            ) : route ? (
              <SheetPane key={`route-${JSON.stringify(route.kind === 'building' ? route.b.id : route)}`}>
                <RouteCard route={route} accessible={a11yPref} onClose={() => (route.kind === 'building' ? selectBuilding(route.b, { fly: false }) : clearSelection())} />
              </SheetPane>
            ) : selB ? (
              <SheetPane key={`b-${selB.id}`}>
                <BuildingCard b={selB} onClose={clearSelection} onDirections={() => startRoute({ kind: 'building', b: selB })} />
              </SheetPane>
            ) : spec ? (
              <SheetPane key={`cat-${category}`}>
                <CategoryPane title={CATS.find((c) => c.id === category)!.label} onClose={() => pickCategory(null)}>
                  {spec.list(selectBuilding, startRoute)}
                </CategoryPane>
              </SheetPane>
            ) : (
              <SheetPane key="home">
                <HomePane
                  examRoom={todayExam?.room}
                  examLabel={todayExam ? fmtTime(todayExam.start) : undefined}
                  classRoom={nextClass?.room}
                  classLabel={nextClass?.code}
                  onBuilding={selectBuilding}
                />
              </SheetPane>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  )
}

/* ============================== sheet panes =============================== */
function SheetPane({ children }: { children: ReactNode }) {
  return (
    <motion.div className="mp-pane" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  )
}

function PaneHeader({ title, sub, leading, onClose }: { title: ReactNode; sub?: ReactNode; leading?: ReactNode; onClose: () => void }) {
  return (
    <div className="mp-pane-head">
      {leading}
      <div className="grow">
        <div className="mp-pane-title">{title}</div>
        {sub && <div className="mp-pane-sub">{sub}</div>}
      </div>
      <Pressable feedback="dim" className="sheet-close mp-no-drag" onPress={onClose} aria-label="إغلاق">
        <X size={15} weight="bold" />
      </Pressable>
    </div>
  )
}

/* --------------------------------- Home ----------------------------------- */
function HomePane({ examRoom, examLabel, classRoom, classLabel, onBuilding }: { examRoom?: string; examLabel?: string; classRoom?: string; classLabel?: string; onBuilding: (b: Building) => void }) {
  const shortcuts: { icon: Icon; label: string; sub: string; color: string; onPress: () => void }[] = []
  if (examRoom) shortcuts.push({ icon: Exam, label: 'اختباري', sub: examLabel ? `${examLabel.replace(' ', '\u00a0')}` : examRoom, color: 'var(--gold)', onPress: () => nav.push('room', { code: examRoom }) })
  if (classRoom) shortcuts.push({ icon: GraduationCap, label: 'محاضرتي', sub: classRoom, color: 'var(--tint)', onPress: () => nav.push('room', { code: classRoom }) })
  shortcuts.push(
    { icon: Briefcase, label: 'المالية', sub: 'مبنى 1', color: 'var(--slate)', onPress: () => nav.push('place', { id: 'finance' }) },
    { icon: Books, label: 'المكتبة', sub: 'مبنى 6', color: 'var(--gold)', onPress: () => nav.push('place', { id: 'library' }) },
    { icon: Coffee, label: 'الكافتيريا', sub: 'مبنى 7', color: 'var(--orange)', onPress: () => nav.push('place', { id: 'cafeteria' }) },
    { icon: Mosque, label: 'الجامع', sub: 'الحرم', color: 'var(--green)', onPress: () => nav.push('place', { id: 'mosque' }) },
  )
  return (
    <div className="mp-col">
      <section>
        <div className="mp-sec-title">وجهاتك السريعة</div>
        <div className="mp-shortcuts hscroll">
          {shortcuts.map((s) => (
            <Pressable key={s.label} className="mp-shortcut" onPress={s.onPress} aria-label={s.label}>
              <span className="mp-shortcut-icon" style={{ color: s.color, background: `color-mix(in srgb, ${s.color} 14%, transparent)` }}>
                <s.icon size={24} weight="fill" />
              </span>
              <span className="mp-shortcut-label">{s.label}</span>
              <span className="mp-shortcut-sub num">{s.sub}</span>
            </Pressable>
          ))}
        </div>
      </section>

      <ListGroup header="مباني الحرم" action={<ConceptTag />}>
        {BUILDINGS.map((b) => {
          const r = directionsToBuilding(b)
          return <ListRow key={b.id} leading={<BuildingBadge b={b} size={32} />} title={b.name} subtitle={`مبنى ${b.number} · ${b.levels === 2 ? 'دوران' : `${b.levels} أدوار`} · ${r.minutes} د سيراً`} onPress={() => onBuilding(b)} />
        })}
      </ListGroup>

      <section>
        <div className="mp-sec-title">أدلة</div>
        <div className="mp-guides">
          <Pressable className="mp-guide" onPress={() => nav.push('accessibility')}>
            <IconTile icon={Wheelchair} tone="teal" size={38} />
            <span className="mp-guide-title">الوصول الذكي</span>
            <span className="mp-guide-sub">مصاعد ومنحدرات ومسارات ميسّرة</span>
          </Pressable>
          <Pressable className="mp-guide" onPress={() => nav.push('floorPlan', { building: 2, level: 1 })}>
            <IconTile icon={Stairs} tone="indigo" size={38} />
            <span className="mp-guide-title">مخططات الأدوار</span>
            <span className="mp-guide-sub">تصفّح القاعات والمعامل داخل المباني</span>
          </Pressable>
          <Pressable className="mp-guide" onPress={() => nav.push('newStudent')}>
            <IconTile icon={Student} tone="gold" size={38} />
            <span className="mp-guide-title">دليل الطالب الجديد</span>
            <span className="mp-guide-sub">أهم المواقع في أسبوعك الأول</span>
          </Pressable>
          <Pressable className="mp-guide" onPress={() => nav.push('room', { code: '2111' })}>
            <IconTile icon={MagnifyingGlass} tone="blue" size={38} />
            <span className="mp-guide-title">كيف أقرأ رقم القاعة؟</span>
            <span className="mp-guide-sub">مثال: 2111 = مبنى 2 · الدور 1 · قاعة 11</span>
          </Pressable>
        </div>
      </section>

      <div className="mp-address">
        <MapPin size={16} weight="fill" className="c-tint" />
        <div className="grow">
          <div className="t-subhead w6">كليات بريدة الأهلية</div>
          <div className="t-footnote ink-2">
            <span className="en">King Abdul Aziz Road, Al Shiqah, Buraydah, Al-Qassim</span>
          </div>
          <div style={{ marginTop: 6 }}>
            <OfficialTag source="bpc.edu.sa — اتصل بنا" />
          </div>
        </div>
      </div>
      <ConceptNote />
    </div>
  )
}

/* ------------------------------- Building --------------------------------- */
function BuildingCard({ b, onClose, onDirections }: { b: Building; onClose: () => void; onDirections: () => void }) {
  const r = directionsToBuilding(b)
  const places = placesIn(b)
  const isCollege = b.kind === 'college'
  return (
    <div className="mp-col">
      <PaneHeader
        leading={<BuildingBadge b={b} size={44} />}
        title={b.name}
        sub={
          <span className="row wrap" style={{ gap: 6 }}>
            <span>
              مبنى {b.number} · {b.levels === 2 ? 'دوران' : `${b.levels} أدوار`} · {fmtMeters(r.meters)}
            </span>
            {isCollege ? <OfficialTag compact source="bpc.edu.sa — صفحات الكليات" /> : <ConceptTag />}
          </span>
        }
        onClose={onClose}
      />
      <ActionRow
        actions={[
          { icon: PersonSimpleWalk, label: 'الاتجاهات', sub: `${r.minutes} د`, primary: true, onPress: onDirections },
          { icon: Info, label: 'التفاصيل', onPress: () => nav.push('building', { id: b.id }) },
          { icon: Stairs, label: 'الأدوار', onPress: () => nav.push('floorPlan', { building: b.number, level: 0 }) },
          { icon: ShareNetwork, label: 'مشاركة', onPress: () => shareLocation(`مبنى ${b.number} — ${b.name}`) },
        ]}
      />
      <p className="t-subhead ink-2" style={{ margin: 0 }}>
        {b.summary}
      </p>
      {places.length > 0 && (
        <ListGroup header="في هذا المبنى">
          {places.slice(0, 5).map((p) => (
            <ListRow key={p.id} icon={DEPARTMENT_IDS.has(p.id) ? Briefcase : MapPin} tone={p.official ? 'green' : 'slate'} title={p.name} subtitle={`${levelName(p.level)}${p.room ? ` · ${p.room}` : ''}`} onPress={() => nav.push('place', { id: p.id })} />
          ))}
          {places.length > 5 && <ListRow title={<span className="c-tint">عرض الكل ({places.length})</span>} onPress={() => nav.push('building', { id: b.id })} />}
        </ListGroup>
      )}
      <div className="mp-facts">
        <div className="mp-fact">
          <ClockCountdown size={18} className="ink-3" />
          <div className="grow">
            <div className="t-footnote ink-3">ساعات العمل</div>
            <div className="t-subhead w6">{b.id === 'b6' ? '8:00 ص – 2:45 م · مسائي 5:00 – 8:00 م' : b.hours}</div>
          </div>
          {b.id === 'b6' ? <OfficialTag compact source="bpc.edu.sa — المكتبة المركزية" /> : <DemoTag label="تجريبي" />}
        </div>
        <div className="mp-fact">
          <Wheelchair size={18} className="ink-3" />
          <div className="grow">
            <div className="t-footnote ink-3">الوصول</div>
            <div className="t-subhead w6">مصعد · منحدر عند المدخل الرئيسي</div>
          </div>
          <ConceptTag label="تصوري" />
        </div>
      </div>
    </div>
  )
}

/* --------------------------------- Route ---------------------------------- */
function RouteCard({ route, accessible, onClose }: { route: RouteState; accessible: boolean; onClose: () => void }) {
  const info = useMemo(() => {
    if (route.kind === 'building') {
      const r = directionsToBuilding(route.b)
      return { title: `مبنى ${route.b.number} — ${route.b.short}`, full: route.b.name, campus: r.campus, meters: r.meters, minutes: r.minutes, dest: `المدخل الرئيسي لمبنى ${route.b.number}`, present: { building: route.b.id } }
    }
    if (route.kind === 'room') {
      const d = directionsTo(route.code, { accessible })!
      return { title: `القاعة ${route.code}`, full: `مبنى ${d.building.number} · ${d.floor.name}`, campus: d.campus, meters: d.totalMeters, minutes: d.minutes, dest: `المدخل الرئيسي لمبنى ${d.building.number}`, present: { code: route.code, accessible } }
    }
    const r = routeToMosque()
    return { title: 'جامع الكليات', full: 'الحرم الجامعي', campus: r.campus, meters: r.meters, minutes: r.minutes, dest: 'مدخل جامع الكليات', present: { place: 'mosque' } }
  }, [route, accessible])
  const steps = useMemo(() => walkSteps(info.campus, `وصلت إلى ${info.dest}`), [info])
  const eta = new Date(Date.now() + info.minutes * 60000)
  return (
    <div className="mp-col">
      <PaneHeader title="مسار المشي" sub={<span className="row" style={{ gap: 6 }}>من موقعك الحالي <DemoTag label="تقديري" /></span>} onClose={onClose} />
      <div className="mp-route-card">
        <div className="mp-route-ends">
          <div className="mp-route-end">
            <span className="mp-route-dot is-from" />
            <div className="grow">
              <div className="t-footnote ink-3">من</div>
              <div className="t-subhead w6">أنت هنا · {CAMPUS.youAreHere.label}</div>
            </div>
          </div>
          <div className="mp-route-line" />
          <div className="mp-route-end">
            <span className="mp-route-dot is-to" />
            <div className="grow">
              <div className="t-footnote ink-3">إلى</div>
              <div className="t-subhead w6">{info.title}</div>
              <div className="t-footnote ink-2">{info.full}</div>
            </div>
          </div>
        </div>
        <div className="mp-route-stats">
          <div>
            <span className="mp-route-big num">{info.minutes}</span>
            <span className="t-footnote ink-2"> دقيقة</span>
          </div>
          <div className="mp-route-sep" />
          <div>
            <span className="mp-route-big num">{info.meters}</span>
            <span className="t-footnote ink-2"> متر</span>
          </div>
          <div className="mp-route-sep" />
          <div>
            <span className="t-footnote ink-2">الوصول </span>
            <span className="t-headline num">{fmtTime(eta)}</span>
          </div>
        </div>
        <Button full size="lg" icon={NavigationArrow} onPress={() => nav.present('wayfinding', info.present)}>
          ابدأ الملاحة
        </Button>
      </div>
      <div>
        <div className="mp-sec-title">الخطوات</div>
        <StepList steps={steps} />
      </div>
      {accessible && (
        <div className="mp-a11y-note">
          <Wheelchair size={16} weight="fill" /> تفضيل المسارات الميسّرة مفعّل — يُستخدم المصعد والمنحدرات داخل المباني.
        </div>
      )}
    </div>
  )
}

/* ------------------------------- Categories ------------------------------- */
function CategoryPane({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="mp-col">
      <PaneHeader title={title} sub={<ConceptTag label="مواقع تصورية" />} onClose={onClose} />
      {children}
    </div>
  )
}

interface CategorySpec {
  highlight: string[]
  pins: PinSpec[]
  list: (select: (b: Building) => void, route: (r: RouteState) => void) => ReactNode
}

function categorySpec(c: Category): CategorySpec {
  const all = BUILDINGS.map((b) => b.id)
  switch (c) {
    case 'buildings':
      return {
        highlight: all,
        pins: [],
        list: (select) => (
          <ListGroup>
            {BUILDINGS.map((b) => (
              <ListRow key={b.id} leading={<BuildingBadge b={b} size={32} />} title={b.name} subtitle={b.summary} onPress={() => select(b)} />
            ))}
          </ListGroup>
        ),
      }
    case 'offices': {
      const offices = PLACES.filter((p) => p.kind === 'office' || p.kind === 'service' || p.kind === 'academic')
      const ids = [...new Set(offices.map((p) => buildingByNumber(p.building)?.id).filter(Boolean) as string[])]
      return {
        highlight: ids,
        pins: [],
        list: () => (
          <>
            {ids.map((id) => {
              const b = buildingById(id)!
              const list = offices.filter((p) => p.building === b.number)
              return (
                <ListGroup key={id} header={`مبنى ${b.number} — ${b.short}`}>
                  {list.map((p) => (
                    <ListRow key={p.id} icon={Briefcase} tone={p.official ? 'green' : 'slate'} title={p.name} subtitle={`${levelName(p.level)}${p.room ? ` · ${p.room}` : ''}`} value={p.official ? <OfficialTag compact /> : undefined} onPress={() => nav.push('place', { id: p.id })} />
                  ))}
                </ListGroup>
              )
            })}
          </>
        ),
      }
    }
    case 'facilities':
    case 'food': {
      const ids = c === 'food' ? ['cafeteria'] : FACILITY_PLACES
      const places = ids.map((id) => PLACES.find((p) => p.id === id)!).filter(Boolean)
      const pins: PinSpec[] = []
      const perBuilding: Record<number, number> = {}
      for (const p of places) {
        const b = buildingByNumber(p.building)
        const base = b ? roofCenter(b, 1) : { x: CAMPUS.mosque.x + 32, y: CAMPUS.mosque.y + 10 }
        const k = perBuilding[p.building] ?? 0
        perBuilding[p.building] = k + 1
        if (p.id === 'mosque' && c !== 'food') continue // mosque has its own marker
        pins.push({ id: p.id, x: base.x - 34 + (k % 3) * 34, y: base.y - 30 - Math.floor(k / 3) * 34, icon: FAC_ICON[p.id] ?? MapPin, label: c === 'food' ? p.name : undefined, color: p.id === 'cafeteria' ? 'var(--orange)' : p.id === 'clinic' || p.id === 'dental-clinics' ? 'var(--red)' : p.id === 'library' ? 'var(--gold)' : 'var(--indigo)', onPress: () => nav.push('place', { id: p.id }) })
      }
      return {
        highlight: [...new Set(places.map((p) => buildingByNumber(p.building)?.id).filter(Boolean) as string[])],
        pins,
        list: () => (
          <ListGroup>
            {places.map((p) => {
              const b = buildingByNumber(p.building)
              return <ListRow key={p.id} icon={FAC_ICON[p.id] ?? MapPin} tone={p.id === 'cafeteria' ? 'orange' : p.id === 'clinic' || p.id === 'dental-clinics' ? 'red' : p.id === 'mosque' ? 'green' : 'indigo'} title={p.name} subtitle={b ? `مبنى ${b.number} · ${levelName(p.level)}${p.room ? ` · ${p.room}` : ''}` : 'الحرم الجامعي'} onPress={() => nav.push('place', { id: p.id })} />
            })}
          </ListGroup>
        ),
      }
    }
    case 'wc':
      return {
        highlight: all,
        pins: BUILDINGS.map((b) => {
          const c0 = roofCenter(b, 1)
          return { id: b.id, x: c0.x + b.fp.w * 0.3, y: c0.y + 6, icon: Toilet, color: 'var(--teal)', onPress: () => nav.push('floorPlan', { building: b.number, level: 0 }) }
        }),
        list: (select) => (
          <>
            <div className="mp-hint">
              <Toilet size={18} weight="duotone" className="c-tint" />
              <span>دورات المياه في القلب الخدمي لكل مبنى، مقابل الدرج والمصعد في جميع الأدوار. دورة مياه مهيأة لذوي الإعاقة في الدور الأرضي.</span>
            </div>
            <ListGroup>
              {BUILDINGS.map((b) => (
                <ListRow key={b.id} leading={<BuildingBadge b={b} size={30} />} title={`مبنى ${b.number} — ${b.short}`} subtitle={`${b.levels === 2 ? 'دوران' : `${b.levels} أدوار`} · بجوار الدرج في كل دور`} onPress={() => select(b)} />
              ))}
            </ListGroup>
          </>
        ),
      }
    case 'prayer': {
      const b7 = buildingByNumber(7)!
      const c7 = roofCenter(b7, 1)
      return {
        highlight: ['b7'],
        pins: [{ id: 'prayer-7', x: c7.x - 32, y: c7.y - 28, icon: Mosque, label: 'مصلى · 7004', color: 'var(--green)', onPress: () => nav.push('room', { code: '7004' }) }],
        list: (_s, route) => (
          <ListGroup>
            <ListRow icon={Mosque} tone="green" title="جامع الكليات" subtitle={`الحرم الجامعي · ${routeToMosque().minutes} د سيراً`} accessory={<Button size="sm" variant="tinted" onPress={() => route({ kind: 'mosque' })}>المسار</Button>} onPress={() => nav.push('place', { id: 'mosque' })} />
            <ListRow icon={Mosque} tone="green" title="مصلى مركز الخدمات الطلابية" subtitle="مبنى 7 · الدور الأرضي · 7004" onPress={() => nav.push('room', { code: '7004' })} />
          </ListGroup>
        ),
      }
    }
    case 'parking':
      return {
        highlight: [],
        pins: [
          ...CAMPUS.parking.map((p) => ({ id: p.id, x: p.x + p.w / 2, y: p.y + p.d / 2 - 14, icon: Car, label: p.name.replace(/ \(P\d\)/, ''), color: 'var(--tint)', onPress: () => nav.toast({ title: p.name, body: `${p.stalls * 2} موقفاً تقريباً في المخطط التصوري.`, tone: 'info' }) })),
          { id: 'acc-park', x: 236, y: 640, icon: Wheelchair, label: 'مواقف ذوي الإعاقة', color: 'var(--teal)', onPress: () => nav.push('accessibility') },
        ],
        list: () => (
          <ListGroup footer="سعة المواقف تقديرية ضمن المخطط التصوري.">
            {CAMPUS.parking.map((p) => (
              <ListRow key={p.id} icon={Car} tone="blue" title={p.name} subtitle={p.id === 'p1' ? 'الأقرب للبوابة الرئيسية والممشى المركزي' : p.id === 'p2' ? 'شرق البوابة الرئيسية · قرب الجامع' : 'شمال الحرم · قرب المكتبة المركزية'} value={`~${p.stalls * 2}`} onPress={() => nav.toast({ title: p.name, body: 'مواقع المواقف توضيحية في هذا النموذج.', tone: 'info' })} />
            ))}
            <ListRow icon={Wheelchair} tone="teal" title="مواقف ذوي الإعاقة" subtitle="بجوار الممشى المركزي عند P1 و P2" onPress={() => nav.push('accessibility')} />
          </ListGroup>
        ),
      }
    case 'access':
      return {
        highlight: all,
        pins: [
          ...BUILDINGS.map((b) => ({ id: b.id, x: b.entrance.x, y: b.entrance.y + 10, icon: Wheelchair, color: 'var(--teal)', onPress: () => nav.push('building', { id: b.id }) })),
          { id: 'acc-park', x: 236, y: 640, icon: Car, label: 'مواقف ميسّرة', color: 'var(--teal)', onPress: () => nav.push('accessibility') },
        ],
        list: () => (
          <>
            <div className="mp-hint">
              <Wheelchair size={18} weight="duotone" className="c-tint" />
              <span>تظهر على الخريطة المداخل المزوّدة بمنحدرات ومواقف ذوي الإعاقة. كل مبنى فيه مصعد يخدم جميع الأدوار.</span>
            </div>
            <ListGroup>
              <ListRow icon={Wheelchair} tone="teal" title="الوصول الذكي" subtitle="المصاعد، المنحدرات، المسارات الميسّرة" onPress={() => nav.push('accessibility')} />
            </ListGroup>
          </>
        ),
      }
  }
}

/* --------------------------------- Search --------------------------------- */
function SearchSuggestions({ recents, onOpen, onClear, examRoom, examTitle, onCategory, onTry }: { recents: SearchItem[]; onOpen: (it: SearchItem) => void; onClear: () => void; examRoom?: string; examTitle?: string; onCategory: (c: Category) => void; onTry: (q: string) => void }) {
  const sugg: SearchItem[] = []
  if (examRoom) sugg.push({ id: `room:${examRoom}`, kind: 'room', title: `القاعة ${examRoom}`, subtitle: `اختبارك اليوم · ${examTitle}`, action: { tab: 'map', screen: 'room', params: { code: examRoom } } })
  sugg.push(
    { id: 'place:finance', kind: 'office', title: 'الإدارة المالية', subtitle: 'مبنى 1 · الدور الأرضي · 1005', action: { tab: 'map', screen: 'place', params: { id: 'finance' } } },
    { id: 'place:registration', kind: 'office', title: 'الشؤون التعليمية', subtitle: 'مبنى 1 · الدور الأرضي · 1003', action: { tab: 'map', screen: 'place', params: { id: 'registration' } } },
    { id: 'place:library', kind: 'facility', title: 'المكتبة المركزية', subtitle: 'مبنى 6 · الدور الأرضي', action: { tab: 'map', screen: 'place', params: { id: 'library' } } },
  )
  return (
    <div className="mp-col">
      {recents.length > 0 && (
        <ListGroup header="عمليات البحث الأخيرة" action={<Pressable feedback="dim" className="link-btn t-footnote" onPress={onClear}>مسح</Pressable>}>
          {recents.map((r) => (
            <ListRow key={r.id} icon={ClockCountdown} tone="slate" title={r.title} subtitle={r.subtitle} onPress={() => onOpen(r)} />
          ))}
        </ListGroup>
      )}
      <ListGroup header="مقترحات">
        {sugg.map((r) => (
          <ListRow key={r.id} icon={KIND_ICON[r.kind] ?? MapPin} tone={r.id.startsWith('room') ? 'gold' : 'blue'} title={r.title} subtitle={r.subtitle} onPress={() => onOpen(r)} />
        ))}
      </ListGroup>
      <div className="mp-try">
        <span className="t-footnote ink-3">جرّب:</span>
        {['2111', 'المالية', 'القبول', 'كافتيريا', 'مصلى'].map((t) => (
          <Chip key={t} onPress={() => (t === 'مصلى' ? onCategory('prayer') : onTry(t))}>
            {t}
          </Chip>
        ))}
      </div>
    </div>
  )
}

function SearchResults({ groups, otherCount, query, onOpen }: { groups: ReturnType<typeof groupResults>; otherCount: number; query: string; onOpen: (it: SearchItem) => void }) {
  if (!groups.length)
    return (
      <div className="mp-noresult">
        <MagnifyingGlass size={28} weight="duotone" />
        <div className="t-headline">لا توجد نتائج في الخريطة</div>
        <div className="t-subhead ink-2">جرّب رقم قاعة من 4 أرقام مثل 2111، أو اسم إدارة أو مبنى.</div>
        {otherCount > 0 && (
          <Button variant="tinted" size="sm" onPress={() => nav.go('home', 'search', { q: query })}>
            عرض {otherCount} نتيجة في التطبيق
          </Button>
        )}
      </div>
    )
  return (
    <div className="mp-col">
      {groups.map((g) => (
        <ListGroup key={g.kind} header={KIND_META[g.kind].label}>
          {g.items.slice(0, 8).map((it) => (
            <ListRow key={it.id} icon={KIND_ICON[it.kind] ?? MapPin} tone={it.kind === 'room' ? 'gold' : it.kind === 'building' ? 'blue' : it.kind === 'facility' ? 'teal' : 'slate'} title={it.title} subtitle={it.subtitle} onPress={() => onOpen(it)} />
          ))}
        </ListGroup>
      ))}
      {otherCount > 0 && (
        <ListGroup>
          <ListRow icon={MagnifyingGlass} tone="slate" title={`ابحث عن «${query}» في كل التطبيق`} subtitle={`${otherCount} نتيجة أخرى: مقررات، خدمات، فعاليات…`} onPress={() => nav.go('home', 'search', { q: query })} />
        </ListGroup>
      )}
    </div>
  )
}
