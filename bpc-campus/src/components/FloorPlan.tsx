import { memo, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { TransformWrapper, TransformComponent, type ReactZoomPanPinchRef } from 'react-zoom-pan-pinch'
import { Plus, Minus, ArrowsIn } from '@phosphor-icons/react'
import { PLAN, buildingByNumber, type Pt, type Room } from '@/data/campus'

/* ============================================================================
   Architectural 2D floor plan (conceptual). Renders any building floor from
   data/campus.ts with doors, stairs, elevator, restrooms, the destination
   highlight and an animated route.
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
      <line x1={x - 5.5} y1={y} x2={x + 5.5} y2={y} stroke="var(--plan-corridor)" strokeWidth={2.6} />
      <path d={`M ${hx} ${y} L ${hx} ${sweepY} A ${r} ${r} 0 0 ${north ? 1 : 0} ${hx + r} ${y}`} fill="none" stroke="var(--plan-wall)" strokeWidth={0.6} opacity={0.55} />
    </g>
  )
}

function Stairs({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const n = 11
  const lines: ReactNode[] = []
  for (let i = 1; i < n; i++) {
    const yy = y + (h * i) / n
    lines.push(<line key={i} x1={x + 3} y1={yy} x2={x + w / 2 - 1} y2={yy} stroke="var(--plan-wall)" strokeWidth={0.5} opacity={0.6} />)
    lines.push(<line key={`b${i}`} x1={x + w / 2 + 1} y1={yy} x2={x + w - 3} y2={yy} stroke="var(--plan-wall)" strokeWidth={0.5} opacity={0.6} />)
  }
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="var(--plan-core)" stroke="var(--plan-wall)" strokeWidth={1.1} />
      {lines}
      <line x1={x + w / 2} y1={y + 3} x2={x + w / 2} y2={y + h - 3} stroke="var(--plan-wall)" strokeWidth={0.7} />
      <rect x={x + 4} y={y + h / 2 - 7} width={w - 8} height={14} rx={3} fill="var(--plan-core)" />
      <text x={x + w / 2} y={y + h / 2 + 2.6} className="fp-label-sm" textAnchor="middle">درج</text>
    </g>
  )
}

export const FloorPlanSVG = memo(function FloorPlanSVG({ building, level, highlight, selected, route, onRoomPress, compact, accessible }: FloorPlanProps) {
  const b = buildingByNumber(building)
  const floor = b?.floors.find((f) => f.level === level)
  const routeD = useMemo(() => (route && route.length > 1 ? route.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ') : ''), [route])
  if (!b || !floor) return null
  const { W, H, wall, corridorY1, corridorY2, stairs, elevator, wc, bay } = PLAN
  const target = floor.rooms.find((r) => r.code === highlight)

  return (
    <svg className={['floorplan', compact ? 'is-compact' : ''].join(' ')} viewBox={`-6 -6 ${W + 12} ${H + 12}`} role="img" aria-label={`مخطط ${floor.name} — مبنى ${b.number}`}>
      <rect x={-6} y={-6} width={W + 12} height={H + 12} fill="var(--plan-bg)" />
      {/* floor slab */}
      <rect x={wall / 2} y={wall / 2} width={W - wall} height={H - wall} fill="var(--plan-room)" />
      {/* corridor */}
      <rect x={wall} y={corridorY1} width={W - wall * 2} height={corridorY2 - corridorY1} fill="var(--plan-corridor)" />
      {/* rooms */}
      {floor.rooms.map((r) => {
        const isT = r.code === highlight
        const isS = r.code === selected && !isT
        const lines = wrapName(r.kind === 'lecture' ? 'قاعة' : r.name)
        return (
          <g
            key={r.code}
            id={`room-${r.code}`}
            className={['fp-room', onRoomPress ? 'is-pressable' : '', isT ? 'is-target' : '', isS ? 'is-selected' : ''].join(' ')}
            onClick={onRoomPress ? () => onRoomPress(r) : undefined}
          >
            <rect x={r.x} y={r.y} width={r.w} height={r.h} fill={isT ? 'var(--gold-soft)' : 'var(--plan-room)'} stroke="var(--plan-wall)" strokeWidth={1.1} />
            {isT && <rect x={r.x + 1.6} y={r.y + 1.6} width={r.w - 3.2} height={r.h - 3.2} fill="none" stroke="var(--gold)" strokeWidth={2.2} rx={1.5} />}
            {isS && <rect x={r.x + 1.6} y={r.y + 1.6} width={r.w - 3.2} height={r.h - 3.2} fill="var(--tint-soft)" stroke="var(--tint)" strokeWidth={1.6} rx={1.5} />}
            <text x={r.x + r.w / 2} y={r.y + r.h / 2 - (compact ? -3 : lines.length * 3.4)} className={['fp-code', isT ? 'is-target' : ''].join(' ')} textAnchor="middle">
              {r.code}
            </text>
            {!compact &&
              lines.map((ln, i) => (
                <text key={i} x={r.x + r.w / 2} y={r.y + r.h / 2 + 7 + i * 6.4 - lines.length * 2.4} className="fp-name" textAnchor="middle">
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
        <rect x={elevator.x} y={elevator.y} width={elevator.w} height={elevator.h} fill={accessible ? 'var(--tint-soft)' : 'var(--plan-core)'} stroke={accessible ? 'var(--tint)' : 'var(--plan-wall)'} strokeWidth={accessible ? 1.6 : 1.1} />
        <line x1={elevator.x + 4} y1={elevator.y + 4} x2={elevator.x + elevator.w - 4} y2={elevator.y + elevator.h - 16} stroke="var(--plan-wall)" strokeWidth={0.6} opacity={0.6} />
        <line x1={elevator.x + elevator.w - 4} y1={elevator.y + 4} x2={elevator.x + 4} y2={elevator.y + elevator.h - 16} stroke="var(--plan-wall)" strokeWidth={0.6} opacity={0.6} />
        <text x={elevator.x + elevator.w / 2} y={elevator.y + elevator.h - 5} className="fp-label-sm" textAnchor="middle">مصعد</text>
      </g>
      <g>
        <rect x={wc.x} y={wc.y} width={wc.w} height={wc.h} fill="var(--plan-core)" stroke="var(--plan-wall)" strokeWidth={1.1} />
        <text x={wc.x + wc.w / 2} y={wc.y + wc.h / 2 - 1} className="fp-label-sm" textAnchor="middle">دورات</text>
        <text x={wc.x + wc.w / 2} y={wc.y + wc.h / 2 + 6} className="fp-label-sm" textAnchor="middle">مياه</text>
      </g>
      {/* south-centre bay */}
      <g>
        <rect x={bay.x} y={bay.y} width={bay.w} height={bay.h} fill={level === 0 ? 'var(--tint-soft)' : 'var(--plan-corridor)'} stroke="var(--plan-wall)" strokeWidth={1.1} />
        {!compact && wrapName(floor.centerSouth, 10).map((ln, i) => (
          <text key={i} x={bay.x + bay.w / 2} y={bay.y + 30 + i * 7} className="fp-name" textAnchor="middle">{ln}</text>
        ))}
        {level === 0 && (
          <g>
            <line x1={bay.x + 18} y1={bay.y + bay.h} x2={bay.x + bay.w - 18} y2={bay.y + bay.h} stroke="var(--plan-bg)" strokeWidth={3.2} />
            <path d={`M ${bay.x + bay.w / 2} ${bay.y + bay.h + 5} l 0 -14 m -4 4 l 4 -4 l 4 4`} fill="none" stroke="var(--tint)" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
      </g>
      {/* outer walls */}
      <rect x={wall / 2} y={wall / 2} width={W - wall} height={H - wall} fill="none" stroke="var(--plan-wall)" strokeWidth={3} />
      {/* corridor walls */}
      <line x1={wall} y1={corridorY1} x2={W - wall} y2={corridorY1} stroke="var(--plan-wall)" strokeWidth={1.1} />
      <line x1={wall} y1={corridorY2} x2={bay.x} y2={corridorY2} stroke="var(--plan-wall)" strokeWidth={1.1} />
      <line x1={bay.x + bay.w} y1={corridorY2} x2={W - wall} y2={corridorY2} stroke="var(--plan-wall)" strokeWidth={1.1} />
      {/* emergency exits */}
      {!compact && (
        <>
          <text x={wall + 3} y={corridorY1 + 16.5} className="fp-exit" textAnchor="start">مخرج طوارئ</text>
          <text x={W - wall - 3} y={corridorY1 + 16.5} className="fp-exit" textAnchor="end">مخرج طوارئ</text>
        </>
      )}

      {/* route */}
      {routeD && (
        <g className="fp-route">
          <path d={routeD} fill="none" stroke="var(--plan-bg)" strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
          <path d={routeD} fill="none" stroke="var(--tint)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className="fp-route-line" />
          <circle cx={route![0].x} cy={route![0].y} r={9} fill="var(--tint)" opacity={0.18} className="fp-pulse" />
          <circle cx={route![0].x} cy={route![0].y} r={4.6} fill="var(--tint)" stroke="#fff" strokeWidth={1.8} />
        </g>
      )}

      {/* destination pin */}
      {target && (
        <g className="fp-pin" transform={`translate(${target.x + target.w / 2} ${target.y + target.h / 2 + (compact ? -9 : -14)})`}>
          <circle r={14} fill="var(--gold-bright)" opacity={0.22} className="fp-pulse" />
          <path d="M 0 7 C -2 3 -7.5 -1 -7.5 -6 A 7.5 7.5 0 1 1 7.5 -6 C 7.5 -1 2 3 0 7 Z" fill="var(--gold)" stroke="#fff" strokeWidth={1.4} transform="translate(0 -6)" />
          <circle cy={-12} r={2.6} fill="#fff" />
        </g>
      )}

      {/* compass */}
      {!compact && (
        <g transform={`translate(${W - 4} ${H - 4})`} className="fp-compass">
          <circle r={7.5} fill="var(--plan-room)" stroke="var(--plan-wall)" strokeWidth={0.6} />
          <path d="M 0 -5.5 L 2.4 1.5 L 0 0.3 L -2.4 1.5 Z" fill="var(--red)" />
          <text y={-9.5} className="fp-label-sm" textAnchor="middle">N</text>
        </g>
      )}
    </svg>
  )
})

/** Pan / pinch-zoom wrapper with iOS-style floating controls. Zooms to the highlighted room on mount. */
export function ZoomableFloorPlan(props: FloorPlanProps & { height?: number | string; autoFocus?: boolean }) {
  const { height = 300, autoFocus = true, ...plan } = props
  const ref = useRef<ReactZoomPanPinchRef>(null)
  useEffect(() => {
    if (!autoFocus || !plan.highlight) return
    const id = window.setTimeout(() => ref.current?.zoomToElement(`room-${plan.highlight}`, 1.9, 700), 450)
    return () => window.clearTimeout(id)
  }, [plan.highlight, plan.level, autoFocus])
  return (
    <div className="zoomable" style={{ height }}>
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
        <button aria-label="إعادة الضبط" onClick={() => ref.current?.resetTransform(400)}>
          <ArrowsIn size={16} weight="bold" />
        </button>
      </div>
    </div>
  )
}
