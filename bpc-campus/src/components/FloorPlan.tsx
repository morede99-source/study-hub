import { memo, useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { TransformWrapper, TransformComponent, type ReactZoomPanPinchRef } from 'react-zoom-pan-pinch'
import { Plus, Minus, ArrowsIn } from '@phosphor-icons/react'
import { PLAN, buildingByNumber, type Pt, type Room, type RoomKind } from '@/data/campus'

/* ============================================================================
   Architectural 2D floor plan (CONCEPTUAL). Renders any building floor from
   data/campus.ts with doors, furniture hints, stairs, elevator, restrooms,
   emergency exits, the destination highlight and an animated route.
   ========================================================================== */

export interface FloorPlanProps {
  building: number
  level: number
  /** destination room code (gold highlight + pin) */
  highlight?: string
  /** tapped/selected room code (blue outline) */
  selected?: string
  /** route on this floor (plan units), e.g. directionsTo(code).plan */
  route?: Pt[]
  onRoomPress?: (room: Room) => void
  /** minimal labels for small thumbnails */
  compact?: boolean
  /** emphasize the elevator (accessible routing) */
  accessible?: boolean
  /** extra SVG drawn on top of the plan (plan units) */
  children?: ReactNode
}

const KIND_FILL: Record<RoomKind, string> = {
  lecture: 'var(--plan-room)',
  lab: 'color-mix(in srgb, var(--teal) 7%, var(--plan-room))',
  office: 'color-mix(in srgb, var(--slate) 7%, var(--plan-room))',
  hall: 'color-mix(in srgb, var(--indigo) 7%, var(--plan-room))',
  service: 'color-mix(in srgb, var(--tint) 6%, var(--plan-room))',
  clinic: 'color-mix(in srgb, var(--red) 6%, var(--plan-room))',
  study: 'color-mix(in srgb, var(--gold) 8%, var(--plan-room))',
  cafe: 'color-mix(in srgb, var(--orange) 8%, var(--plan-room))',
  prayer: 'color-mix(in srgb, var(--green) 8%, var(--plan-room))',
  library: 'color-mix(in srgb, var(--gold) 8%, var(--plan-room))',
}

const wrapName = (s: string, max = 13): string[] => {
  const words = s.replace(' — ', ' ').split(' ')
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > max && cur) {
      lines.push(cur)
      cur = w
    } else cur = (cur + ' ' + w).trim()
  }
  if (cur) lines.push(cur)
  return lines.slice(0, 3)
}

function Door({ x, y, north }: { x: number; y: number; north: boolean }) {
  // gap in the corridor wall + quarter swing into the room
  const r = 9
  const hx = x - 5
  const sweepY = north ? y - r : y + r
  return (
    <g className="fp-door">
      <line x1={x - 5.5} y1={y} x2={x + 5.5} y2={y} stroke="var(--plan-corridor)" strokeWidth={2.8} />
      <path d={`M ${hx} ${y} L ${hx} ${sweepY} A ${r} ${r} 0 0 ${north ? 1 : 0} ${hx + r} ${y}`} fill="none" stroke="var(--plan-wall)" strokeWidth={0.6} opacity={0.5} />
    </g>
  )
}

/** Faint furniture so each room type reads at a glance (drawn in the band away from the door). */
function Furniture({ r }: { r: Room }) {
  const north = r.row === 'n'
  const bandY = north ? r.y + 5 : r.y + r.h - 25 // far band
  const x0 = r.x + 6
  const w = r.w - 12
  const els: ReactNode[] = []
  switch (r.kind) {
    case 'lecture':
    case 'hall': {
      const rows = r.kind === 'hall' ? 3 : 2
      for (let i = 0; i < rows; i++)
        for (let k = 0; k < 5; k++) els.push(<rect key={`${i}-${k}`} x={x0 + 2 + k * (w / 5)} y={bandY + 3 + i * 6} width={w / 5 - 3.2} height={3.2} rx={1} />)
      els.push(<line key="board" x1={x0 + 6} x2={x0 + w - 6} y1={north ? r.y + 2.6 : r.y + r.h - 2.6} y2={north ? r.y + 2.6 : r.y + r.h - 2.6} strokeWidth={1.4} />)
      break
    }
    case 'lab':
      els.push(<rect key="b1" x={x0} y={bandY + 2} width={w} height={5} rx={1} />)
      els.push(<rect key="b2" x={x0} y={bandY + 12} width={w} height={5} rx={1} />)
      break
    case 'office':
      els.push(<rect key="d1" x={x0 + 1} y={bandY + 3} width={w / 2 - 4} height={7} rx={1} />)
      els.push(<rect key="d2" x={x0 + w / 2 + 3} y={bandY + 3} width={w / 2 - 4} height={7} rx={1} />)
      els.push(<circle key="c1" cx={x0 + w / 4} cy={bandY + 15} r={2.2} />)
      els.push(<circle key="c2" cx={x0 + (3 * w) / 4} cy={bandY + 15} r={2.2} />)
      break
    case 'library':
    case 'study':
      for (let i = 0; i < 3; i++) els.push(<line key={i} x1={x0} x2={x0 + w} y1={bandY + 3 + i * 6} y2={bandY + 3 + i * 6} strokeWidth={1.6} />)
      break
    case 'cafe':
      for (let k = 0; k < 3; k++) els.push(<circle key={k} cx={x0 + 6 + k * ((w - 12) / 2)} cy={bandY + 9} r={3.6} />)
      break
    case 'prayer':
      for (let i = 0; i < 3; i++) els.push(<line key={i} x1={x0} x2={x0 + w} y1={bandY + 4 + i * 5.5} y2={bandY + 4 + i * 5.5} strokeWidth={0.8} strokeDasharray="2.4 1.6" />)
      break
    case 'clinic':
      els.push(<rect key="bed" x={x0 + 4} y={bandY + 2} width={w * 0.45} height={14} rx={2} />)
      els.push(<rect key="pil" x={x0 + 6} y={bandY + 4} width={6} height={10} rx={1.5} />)
      break
    case 'service':
      els.push(<path key="counter" d={`M ${x0} ${bandY + 4} L ${x0 + w * 0.7} ${bandY + 4} L ${x0 + w * 0.7} ${bandY + 16}`} fill="none" strokeWidth={2.4} strokeLinejoin="round" />)
      break
  }
  return <g className="fp-furn">{els}</g>
}

function Stairs({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const n = 11
  const lines: ReactNode[] = []
  for (let i = 1; i < n; i++) {
    const yy = y + (h * i) / n
    lines.push(<line key={i} x1={x + 3} y1={yy} x2={x + w / 2 - 1} y2={yy} stroke="var(--plan-wall)" strokeWidth={0.5} opacity={0.55} />)
    lines.push(<line key={`b${i}`} x1={x + w / 2 + 1} y1={yy} x2={x + w - 3} y2={yy} stroke="var(--plan-wall)" strokeWidth={0.5} opacity={0.55} />)
  }
  return (
    <g className="fp-stairs">
      <rect x={x} y={y} width={w} height={h} fill="var(--plan-core)" stroke="var(--plan-wall)" strokeWidth={1.1} />
      {lines}
      <line x1={x + w / 2} y1={y + 3} x2={x + w / 2} y2={y + h - 3} stroke="var(--plan-wall)" strokeWidth={0.7} />
      {/* direction arrow */}
      <path d={`M ${x + w * 0.25} ${y + h - 8} L ${x + w * 0.25} ${y + 10} M ${x + w * 0.25 - 2.6} ${y + 13} L ${x + w * 0.25} ${y + 10} L ${x + w * 0.25 + 2.6} ${y + 13}`} fill="none" stroke="var(--plan-wall)" strokeWidth={0.8} opacity={0.6} strokeLinecap="round" strokeLinejoin="round" />
      <rect x={x + 5} y={y + h / 2 - 7} width={w - 10} height={14} rx={3.5} fill="var(--plan-core)" />
      <text x={x + w / 2} y={y + h / 2 + 2.6} className="fp-label-sm" textAnchor="middle">
        درج
      </text>
    </g>
  )
}

function WcGlyph({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="fp-glyph">
      <circle cx={-4} cy={-5} r={1.5} />
      <rect x={-5.4} y={-3} width={2.8} height={6} rx={1} />
      <circle cx={4} cy={-5} r={1.5} />
      <path d="M 4 -3 L 6 3 L 2 3 Z" />
      <line x1={0} y1={-6.5} x2={0} y2={3.5} strokeWidth={0.5} />
    </g>
  )
}

export const FloorPlanSVG = memo(function FloorPlanSVG({ building, level, highlight, selected, route, onRoomPress, compact, accessible, children }: FloorPlanProps) {
  const b = buildingByNumber(building)
  const floor = b?.floors.find((f) => f.level === level)
  const routeD = useMemo(() => (route && route.length > 1 ? route.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ') : ''), [route])
  if (!b || !floor) return null
  const { W, H, wall, corridorY1, corridorY2, stairs, elevator, wc, bay } = PLAN
  const target = floor.rooms.find((r) => r.code === highlight)
  const cy = (corridorY1 + corridorY2) / 2

  return (
    <svg className={['floorplan', compact ? 'is-compact' : ''].join(' ')} viewBox={`-6 -6 ${W + 12} ${H + 12}`} role="img" aria-label={`مخطط ${floor.name} — مبنى ${b.number}`}>
      <defs>
        <pattern id={`fp-grid-${building}-${level}`} width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill="var(--plan-bg)" />
          <path d="M 10 0 L 0 0 0 10" fill="none" stroke="var(--plan-grid)" strokeWidth="0.4" />
        </pattern>
      </defs>
      <rect x={-6} y={-6} width={W + 12} height={H + 12} fill={compact ? 'var(--plan-bg)' : `url(#fp-grid-${building}-${level})`} />
      {/* floor slab + soft outer shadow */}
      <rect x={wall / 2 + 1.5} y={wall / 2 + 2.5} width={W - wall} height={H - wall} fill="var(--plan-shadow)" rx={1} />
      <rect x={wall / 2} y={wall / 2} width={W - wall} height={H - wall} fill="var(--plan-room)" />
      {/* corridor */}
      <rect x={wall} y={corridorY1} width={W - wall * 2} height={corridorY2 - corridorY1} fill="var(--plan-corridor)" />
      {!compact && <line x1={wall + 26} x2={W - wall - 26} y1={cy} y2={cy} stroke="var(--plan-wall)" strokeWidth={0.4} strokeDasharray="1 5" opacity={0.4} />}
      {/* rooms */}
      {floor.rooms.map((r) => {
        const isT = r.code === highlight
        const isS = r.code === selected && !isT
        const lines = wrapName(r.kind === 'lecture' ? 'قاعة' : r.name)
        return (
          <g
            key={r.code}
            id={`room-${r.code}`}
            data-room={r.code}
            className={['fp-room', onRoomPress ? 'is-pressable' : '', isT ? 'is-target' : '', isS ? 'is-selected' : ''].join(' ')}
            onClick={onRoomPress ? () => onRoomPress(r) : undefined}
          >
            <rect x={r.x} y={r.y} width={r.w} height={r.h} fill={isT ? 'var(--gold-soft)' : KIND_FILL[r.kind]} stroke="var(--plan-wall)" strokeWidth={1.1} className="fp-room-bg" />
            {!compact && !isT && <Furniture r={r} />}
            {isT && <rect x={r.x + 1.6} y={r.y + 1.6} width={r.w - 3.2} height={r.h - 3.2} fill="none" stroke="var(--gold)" strokeWidth={2.2} rx={1.5} />}
            {isS && <rect x={r.x + 1.6} y={r.y + 1.6} width={r.w - 3.2} height={r.h - 3.2} fill="var(--tint-soft)" stroke="var(--tint)" strokeWidth={1.6} rx={1.5} />}
            <text x={r.x + r.w / 2} y={r.y + r.h / 2 - (compact ? -3 : lines.length * 3.4) + (isT && !compact ? 8 : 0)} className={['fp-code', isT ? 'is-target' : '', isS ? 'is-selected' : ''].join(' ')} textAnchor="middle">
              {r.code}
            </text>
            {!compact &&
              lines.map((ln, i) => (
                <text key={i} x={r.x + r.w / 2} y={r.y + r.h / 2 + 7 + i * 6.4 - lines.length * 2.4 + (isT ? 8 : 0)} className="fp-name" textAnchor="middle">
                  {ln}
                </text>
              ))}
            <Door x={r.door.x} y={r.door.y} north={r.row === 'n'} />
          </g>
        )
      })}
      {/* core */}
      <Stairs {...stairs} />
      <g className={accessible ? 'fp-elevator is-accessible' : 'fp-elevator'}>
        <rect x={elevator.x} y={elevator.y} width={elevator.w} height={elevator.h} fill={accessible ? 'var(--tint-soft-2)' : 'var(--plan-core)'} stroke={accessible ? 'var(--tint)' : 'var(--plan-wall)'} strokeWidth={accessible ? 1.6 : 1.1} />
        <rect x={elevator.x + 4} y={elevator.y + 4} width={elevator.w - 8} height={elevator.h - 19} fill="none" stroke="var(--plan-wall)" strokeWidth={0.6} opacity={0.6} />
        <path d={`M ${elevator.x + elevator.w / 2} ${elevator.y + 8} l -3 4 h 6 Z M ${elevator.x + elevator.w / 2} ${elevator.y + 21} l -3 -4 h 6 Z`} fill={accessible ? 'var(--tint)' : 'var(--plan-wall)'} opacity={accessible ? 1 : 0.6} />
        <text x={elevator.x + elevator.w / 2} y={elevator.y + elevator.h - 5} className="fp-label-sm" textAnchor="middle">
          مصعد
        </text>
      </g>
      <g className="fp-wc">
        <rect x={wc.x} y={wc.y} width={wc.w} height={wc.h} fill="var(--plan-core)" stroke="var(--plan-wall)" strokeWidth={1.1} />
        {!compact && <WcGlyph x={wc.x + wc.w / 2} y={wc.y + 13} />}
        <text x={wc.x + wc.w / 2} y={wc.y + wc.h / 2 + 5} className="fp-label-sm" textAnchor="middle">
          دورات
        </text>
        <text x={wc.x + wc.w / 2} y={wc.y + wc.h / 2 + 12} className="fp-label-sm" textAnchor="middle">
          مياه
        </text>
      </g>
      {/* south-centre bay: lobby (ground) / lounge (upper) */}
      <g>
        <rect x={bay.x} y={bay.y} width={bay.w} height={bay.h} fill={level === 0 ? 'var(--tint-soft)' : 'var(--plan-corridor)'} stroke="var(--plan-wall)" strokeWidth={1.1} />
        {!compact &&
          (level === 0 ? (
            // reception desk
            <path d={`M ${bay.x + 14} ${bay.y + 14} Q ${bay.x + bay.w / 2} ${bay.y + 26} ${bay.x + bay.w - 14} ${bay.y + 14}`} fill="none" stroke="var(--plan-furn)" strokeWidth={3} strokeLinecap="round" />
          ) : (
            <g className="fp-furn">
              <rect x={bay.x + 12} y={bay.y + 56} width={36} height={7} rx={2.5} />
              <circle cx={bay.x + 18} cy={bay.y + 72} r={3.2} />
              <circle cx={bay.x + 42} cy={bay.y + 72} r={3.2} />
            </g>
          ))}
        {!compact &&
          wrapName(floor.centerSouth, 10).map((ln, i) => (
            <text key={i} x={bay.x + bay.w / 2} y={bay.y + 38 + i * 7} className="fp-name" textAnchor="middle">
              {ln}
            </text>
          ))}
        {level === 0 && (
          <g>
            <line x1={bay.x + 16} y1={bay.y + bay.h} x2={bay.x + bay.w - 16} y2={bay.y + bay.h} stroke="var(--plan-bg)" strokeWidth={3.4} />
            <path d={`M ${bay.x + bay.w / 2} ${bay.y + bay.h + 5} l 0 -14 m -4 4 l 4 -4 l 4 4`} fill="none" stroke="var(--tint)" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
      </g>
      {/* outer walls (with emergency exit gaps at both corridor ends) */}
      <rect x={wall / 2} y={wall / 2} width={W - wall} height={H - wall} fill="none" stroke="var(--plan-wall)" strokeWidth={3.2} />
      <line x1={wall / 2} y1={corridorY1 + 6} x2={wall / 2} y2={corridorY2 - 6} stroke="var(--plan-room)" strokeWidth={3.6} />
      <line x1={W - wall / 2} y1={corridorY1 + 6} x2={W - wall / 2} y2={corridorY2 - 6} stroke="var(--plan-room)" strokeWidth={3.6} />
      {/* corridor walls */}
      <line x1={wall} y1={corridorY1} x2={W - wall} y2={corridorY1} stroke="var(--plan-wall)" strokeWidth={1.1} />
      <line x1={wall} y1={corridorY2} x2={bay.x} y2={corridorY2} stroke="var(--plan-wall)" strokeWidth={1.1} />
      <line x1={bay.x + bay.w} y1={corridorY2} x2={W - wall} y2={corridorY2} stroke="var(--plan-wall)" strokeWidth={1.1} />
      {/* emergency exits */}
      {[0, 1].map((side) => {
        const x = side === 0 ? wall / 2 : W - wall / 2
        const dir = side === 0 ? -1 : 1
        return (
          <g key={side} className="fp-exit-g">
            <rect x={x - 2.2} y={corridorY1 + 6} width={4.4} height={corridorY2 - corridorY1 - 12} rx={1.4} fill="var(--green)" opacity={0.9} />
            {!compact && (
              <g>
                <path d={`M ${x - dir * 18} ${cy} l ${dir * 9} 0 m ${-dir * 3} -3 l ${dir * 3} 3 l ${-dir * 3} 3`} fill="none" stroke="var(--green)" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />
                <text x={x - dir * 22} y={cy + 2} className="fp-exit" textAnchor={side === 0 ? 'start' : 'end'}>
                  مخرج طوارئ
                </text>
              </g>
            )}
          </g>
        )
      })}

      {/* route */}
      {routeD && (
        <g className="fp-route">
          <path d={routeD} fill="none" stroke="var(--plan-bg)" strokeWidth={6.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.95} />
          <path d={routeD} fill="none" stroke={accessible ? 'var(--teal)' : 'var(--tint)'} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" opacity={0.28} />
          <path d={routeD} fill="none" stroke={accessible ? 'var(--teal)' : 'var(--tint)'} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" className="fp-route-line" />
          <circle cx={route![0].x} cy={route![0].y} r={9} fill="var(--tint)" opacity={0.18} className="fp-pulse" />
          <circle cx={route![0].x} cy={route![0].y} r={4.8} fill="var(--tint)" stroke="var(--plan-room)" strokeWidth={1.8} />
        </g>
      )}

      {/* destination pin */}
      {target && (
        <g className="fp-pin" transform={`translate(${target.x + target.w / 2} ${target.y + target.h / 2 + (compact ? -9 : -12)})`}>
          <circle r={14} fill="var(--gold-bright)" opacity={0.22} className="fp-pulse" />
          <path d="M 0 7 C -2 3 -7.5 -1 -7.5 -6 A 7.5 7.5 0 1 1 7.5 -6 C 7.5 -1 2 3 0 7 Z" fill="var(--gold)" stroke="var(--plan-room)" strokeWidth={1.4} transform="translate(0 -6)" />
          <circle cy={-12} r={2.6} fill="var(--plan-room)" />
        </g>
      )}

      {children}

      {/* compass */}
      {!compact && (
        <g transform={`translate(${W - 4} ${H - 4})`} className="fp-compass">
          <circle r={7.5} fill="var(--plan-room)" stroke="var(--plan-wall)" strokeWidth={0.6} />
          <path d="M 0 -5.5 L 2.4 1.5 L 0 0.3 L -2.4 1.5 Z" fill="var(--red)" />
          <text y={-9.5} className="fp-label-sm" textAnchor="middle">
            ش
          </text>
        </g>
      )}
    </svg>
  )
})

/* ------------------------------ Zoomable plan ------------------------------ */
export interface PlanBox {
  x: number
  y: number
  w: number
  h: number
}

/** Bounding box (plan units) of a route plus an optional room rectangle. */
export function planBox(route?: Pt[], room?: Room | null, pad = 14): PlanBox | null {
  const pts: Pt[] = [...(route ?? [])]
  if (room) pts.push({ x: room.x, y: room.y }, { x: room.x + room.w, y: room.y + room.h })
  if (!pts.length) return null
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  const x0 = Math.min(...xs) - pad
  const y0 = Math.min(...ys) - pad
  return { x: x0, y: y0, w: Math.max(...xs) + pad - x0, h: Math.max(...ys) + pad - y0 }
}

/**
 * Pan / pinch-zoom wrapper with iOS-style floating controls. On mount it zooms
 * to the highlighted room (`focus="room"`, default), to the route + room
 * (`focus="route"`), or to a custom `focusBox` (plan units).
 */
export function ZoomableFloorPlan(props: FloorPlanProps & { height?: number | string; autoFocus?: boolean; focus?: 'room' | 'route' | 'none'; focusBox?: PlanBox | null; maxFocusScale?: number }) {
  const { height = 300, autoFocus = true, focus = 'room', focusBox, maxFocusScale = 3.2, ...plan } = props
  const ref = useRef<ReactZoomPanPinchRef>(null)
  const boxRef = useRef<HTMLDivElement>(null)

  const target = useMemo(() => {
    const b = buildingByNumber(plan.building)
    return b?.floors.find((f) => f.level === plan.level)?.rooms.find((r) => r.code === plan.highlight) ?? null
  }, [plan.building, plan.level, plan.highlight])

  const box = useMemo<PlanBox | null>(() => {
    if (focusBox) return focusBox
    if (focus === 'route') return planBox(plan.route, target)
    if (focus === 'room' && target) return planBox(undefined, target, 22)
    return null
  }, [focusBox, focus, plan.route, target])

  const zoomTo = useCallback(
    (bx: PlanBox | null, time = 700) => {
      const inst = ref.current
      const wrap = boxRef.current
      if (!inst || !wrap) return
      if (!bx) return inst.resetTransform(time)
      const content = wrap.querySelector('.zoomable-content') as HTMLElement | null
      if (!content) return
      const cw = content.offsetWidth
      const ch = content.offsetHeight
      const vbW = PLAN.W + 12
      const vbH = PLAN.H + 12
      const k = cw / vbW // px per plan unit at scale 1 (svg is 100% wide, centred vertically)
      const offX = (cw - vbW * k) / 2
      const offY = (ch - vbH * k) / 2
      const ww = wrap.offsetWidth
      const wh = wrap.offsetHeight
      const svgH = vbH * k
      const fit = Math.min(ww / (bx.w * k), wh / (bx.h * k))
      const fillH = wh / svgH // scale at which the plan fills the frame's height
      const s = Math.max(1, Math.min(maxFocusScale, Math.max(fillH, fit * 0.85)))
      const cx = offX + (bx.x + bx.w / 2 + 6) * k
      const cy = offY + (bx.y + bx.h / 2 + 6) * k
      // keep the plan covering the frame (no empty bands) when it is large enough
      let x = ww / 2 - cx * s
      let y = wh / 2 - cy * s
      x = Math.min(-offX * s, Math.max(ww - (offX + vbW * k) * s, x))
      if (svgH * s >= wh) y = Math.min(-offY * s, Math.max(wh - (offY + svgH) * s, y))
      else y = (wh - svgH * s) / 2 - offY * s
      inst.setTransform(x, y, s, time, 'easeOut')
    },
    [maxFocusScale],
  )

  useEffect(() => {
    if (!autoFocus || !box) return
    const id = window.setTimeout(() => zoomTo(box), 420)
    return () => window.clearTimeout(id)
  }, [box?.x, box?.y, box?.w, box?.h, plan.level, autoFocus, zoomTo])

  return (
    <div className="zoomable" style={{ height }} ref={boxRef}>
      <TransformWrapper ref={ref} minScale={0.9} maxScale={5} initialScale={1} centerOnInit limitToBounds={false} doubleClick={{ step: 0.8 }} wheel={{ step: 0.12 }}>
        <TransformComponent wrapperStyle={{ width: '100%', height: '100%' }} contentStyle={{ width: '100%', height: '100%' }}>
          <div className="zoomable-content">
            <FloorPlanSVG {...plan} />
          </div>
        </TransformComponent>
      </TransformWrapper>
      <div className="zoom-controls">
        <button aria-label="تكبير" onClick={() => ref.current?.zoomIn(0.6)}>
          <Plus size={16} weight="bold" />
        </button>
        <button aria-label="تصغير" onClick={() => ref.current?.zoomOut(0.6)}>
          <Minus size={16} weight="bold" />
        </button>
        <button aria-label={box ? 'العودة إلى الوجهة' : 'إعادة الضبط'} onClick={() => (box ? zoomTo(box, 450) : ref.current?.resetTransform(400))}>
          <ArrowsIn size={16} weight="bold" />
        </button>
      </div>
    </div>
  )
}
