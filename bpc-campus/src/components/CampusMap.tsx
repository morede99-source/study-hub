import { memo, useMemo, type ReactNode } from 'react'
import { BUILDINGS, CAMPUS, type Building, type Pt, type Tone } from '@/data/campus'

/* ============================================================================
   Illustrated campus map (CONCEPTUAL layout) — extruded 3D buildings with lit
   windows, roads, parking with cars, lawns, palms, walkways, the mosque and an
   animated walking route. Coordinates are meters (north-up). See data/campus.ts.
   Colors come from tokens (see .campusmap tokens in styles/components.css).
   ========================================================================== */

const TONE_VAR: Record<Tone, string> = {
  blue: 'var(--tint)',
  gold: 'var(--gold)',
  teal: 'var(--teal)',
  green: 'var(--green)',
  indigo: 'var(--indigo)',
  orange: 'var(--orange)',
  slate: 'var(--slate)',
  red: 'var(--red)',
}
export const toneVar = (t: Tone) => TONE_VAR[t]

export interface MapPin {
  x: number
  y: number
  label?: string
  tone?: Tone
  kind?: 'pin' | 'dot'
}

export interface MapViewBox {
  x: number
  y: number
  w: number
  h: number
}

export interface CampusMapProps {
  selected?: string // building id
  dim?: boolean // dim non-selected buildings
  route?: Pt[]
  onBuildingPress?: (b: Building) => void
  labels?: 'full' | 'numbers' | 'none'
  youAreHere?: boolean
  pins?: MapPin[]
  /** extrusion strength (0 = flat plan) */
  depth?: number
  className?: string
  children?: ReactNode
  /** crop / extend the visible area (map units). Default: whole campus. */
  viewBox?: MapViewBox
  /** custom position for the "you are here" marker (defaults to route start / CAMPUS.youAreHere) */
  you?: Pt
  /** extra building ids to emphasize (with `dim`, everything else is dimmed) */
  highlight?: string[]
  /** draw the neighbourhood around the campus (for extended view boxes) */
  surroundings?: boolean
  /** show the north arrow (default true) */
  north?: boolean
  /** route styling: accessible routes use a dashed teal casing */
  routeTone?: 'walk' | 'accessible'
}

export const LEVEL_H = 7
export const MAP_VIEWBOX: MapViewBox = { x: -20, y: -30, w: CAMPUS.W + 40, h: CAMPUS.H + 70 }

/** Where a building's roof centre is drawn for a given extrusion (badge anchor). */
export function roofCenter(b: Building, depth = 1): Pt {
  const H = b.levels * LEVEL_H * depth
  return { x: b.fp.x + b.fp.w / 2 + H * 0.32, y: b.fp.y + b.fp.d / 2 - H }
}

/** A view box that frames the given points (with padding), keeping an aspect ratio (w/h). */
export function fitViewBox(points: Pt[], pad = 40, aspect = 1.5, minW = 220): MapViewBox {
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  let x0 = Math.min(...xs) - pad
  let x1 = Math.max(...xs) + pad
  let y0 = Math.min(...ys) - pad
  let y1 = Math.max(...ys) + pad
  let w = Math.max(x1 - x0, minW)
  let h = y1 - y0
  if (w / h < aspect) w = h * aspect
  else h = w / aspect
  const cx = (x0 + x1) / 2
  const cy = (y0 + y1) / 2
  x0 = cx - w / 2
  y0 = cy - h / 2
  return { x: x0, y: y0, w, h }
}

/* --------------------------- deterministic decor -------------------------- */
function rng(seed: number) {
  let s = seed
  return () => (s = (s * 9301 + 49297) % 233280) / 233280
}
function trees(seed: number, x: number, y: number, w: number, d: number, n: number) {
  const out: { x: number; y: number; r: number }[] = []
  const rnd = rng(seed)
  for (let i = 0; i < n; i++) out.push({ x: x + 7 + rnd() * (w - 14), y: y + 7 + rnd() * (d - 14), r: 3.4 + rnd() * 2.8 })
  return out
}
// 6-point palm crown
const PALM = (() => {
  const pts: string[] = []
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 - Math.PI / 2
    const r = i % 2 === 0 ? 5.6 : 1.7
    pts.push(`${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`)
  }
  return `M ${pts.join(' L ')} Z`
})()
const PALMS: Pt[] = (() => {
  const out: Pt[] = []
  for (let y = 172; y <= 536; y += 26) {
    if (y > 352 && y < 372) continue // keep the cross walkways clear
    if (y > 436 && y < 466) continue
    if (y > 268 && y < 292) continue
    if (y > 326 && y < 350) continue
    out.push({ x: CAMPUS.spineX - 17, y }, { x: CAMPUS.spineX + 17, y })
  }
  // along the main gate approach
  for (let y = 620; y <= 724; y += 26) out.push({ x: CAMPUS.spineX - 17, y }, { x: CAMPUS.spineX + 17, y })
  return out
})()

/* --------------------------------- Building -------------------------------- */
function Block({ b, selected, emphasized, dim, depth, onPress, labels }: { b: Building; selected: boolean; emphasized: boolean; dim: boolean; depth: number; onPress?: (b: Building) => void; labels: CampusMapProps['labels'] }) {
  const H = b.levels * LEVEL_H * depth
  const ox = H * 0.32
  const oy = -H
  const color = TONE_VAR[b.tone]
  const parts = b.arcade
    ? [
        { x: b.fp.x, w: b.arcade.x1 - b.fp.x },
        { x: b.arcade.x2, w: b.fp.x + b.fp.w - b.arcade.x2 },
      ]
    : [{ x: b.fp.x, w: b.fp.w }]
  const { y, d } = b.fp
  const on = selected || emphasized
  const roof = on ? `color-mix(in srgb, ${color} 20%, var(--map-bldg-top))` : `color-mix(in srgb, ${color} 6%, var(--map-bldg-top))`
  const c = roofCenter(b, depth)
  const rnd = rng(b.number * 31 + 7)
  const winW = 5.2
  const winGap = 3.4
  const southEntrance = b.entrance.y >= y + d - 0.5
  const westEntrance = !southEntrance && b.entrance.x <= b.fp.x + 0.5
  const doorH = Math.max(2.2, 5.6 * depth)

  return (
    <g
      className={['cm-bldg', selected ? 'is-selected' : '', emphasized ? 'is-emph' : '', dim && !on ? 'is-dim' : '', onPress ? 'is-pressable' : ''].join(' ')}
      onClick={onPress ? () => onPress(b) : undefined}
      role={onPress ? 'button' : undefined}
      aria-label={`مبنى ${b.number} — ${b.name}`}
      data-building={b.id}
    >
      {/* selection halo on the ground */}
      {selected && <rect x={b.fp.x - 7} y={y - 7} width={b.fp.w + 14} height={d + 14} rx={9} fill={color} opacity={0.14} className="cm-halo" />}
      {/* cast shadow (sun from the south-west) */}
      {parts.map((p, i) =>
        depth > 0.05 ? (
          <path
            key={`s${i}`}
            d={`M ${p.x} ${y + d} L ${p.x + p.w} ${y + d} L ${p.x + p.w + H * 0.95} ${y + d - H * 0.42} L ${p.x + p.w + H * 0.95} ${y - H * 0.42} L ${p.x + H * 0.95} ${y - H * 0.42} L ${p.x} ${y}`}
            fill="var(--cm-shadow)"
            filter="url(#cm-soft)"
          />
        ) : (
          <rect key={`s${i}`} x={p.x + 1.5} y={y + 2} width={p.w} height={d} rx={2} fill="var(--cm-shadow)" filter="url(#cm-soft)" />
        ),
      )}
      {parts.map((p, i) => {
        const cols = Math.max(1, Math.floor((p.w - 6) / (winW + winGap)))
        const startX = p.x + (p.w - (cols * (winW + winGap) - winGap)) / 2
        return (
          <g key={i}>
            {/* west face */}
            {depth > 0.05 && <path d={`M ${p.x} ${y} L ${p.x} ${y + d} L ${p.x + ox} ${y + d + oy} L ${p.x + ox} ${y + oy} Z`} fill="var(--map-bldg-side)" stroke="var(--map-bldg-stroke)" strokeWidth={0.6} />}
            {/* south face */}
            {depth > 0.05 && <path d={`M ${p.x} ${y + d} L ${p.x + p.w} ${y + d} L ${p.x + p.w + ox} ${y + d + oy} L ${p.x + ox} ${y + d + oy} Z`} fill="var(--map-bldg-front)" stroke="var(--map-bldg-stroke)" strokeWidth={0.6} />}
            {/* windows on the south face — lit warm at night (dark theme) */}
            {depth > 0.3 &&
              Array.from({ length: b.levels }).map((_, l) => {
                const f = (l + 0.32) / b.levels
                const yy = y + d - (l + 0.68) * LEVEL_H * depth
                const sx = ox * f
                return (
                  <g key={l}>
                    {Array.from({ length: cols }).map((__, k) => (
                      <rect key={k} x={startX + sx + k * (winW + winGap)} y={yy} width={winW} height={LEVEL_H * depth * 0.42} rx={0.6} className={rnd() > 0.72 ? 'cm-win is-off' : 'cm-win'} />
                    ))}
                  </g>
                )
              })}
            {/* roof */}
            <rect x={p.x + ox} y={y + oy} width={p.w} height={d} fill={roof} stroke={selected ? color : 'var(--map-bldg-stroke)'} strokeWidth={selected ? 1.8 : 0.7} />
            <rect x={p.x + ox + 3.5} y={y + oy + 3.5} width={p.w - 7} height={d - 7} fill="none" stroke="var(--map-bldg-stroke)" strokeWidth={0.55} />
            {/* identity strip along the roof's south edge */}
            <rect x={p.x + ox + 3.5} y={y + oy + d - 6.5} width={p.w - 7} height={2.6} rx={1} fill={color} opacity={on ? 0.95 : 0.62} />
            {/* rooftop plant */}
            {p.w > 50 && (
              <g opacity={0.75}>
                <rect x={p.x + ox + p.w * (0.18 + rnd() * 0.1)} y={y + oy + 8} width={12} height={7} rx={1.2} fill="var(--map-bldg-side)" />
                <rect x={p.x + ox + p.w * (0.62 + rnd() * 0.08)} y={y + oy + 8} width={9} height={9} rx={1.2} fill="var(--map-bldg-side)" />
                <circle cx={p.x + ox + p.w * 0.46} cy={y + oy + 13} r={3.4} fill="none" stroke="var(--map-bldg-side)" strokeWidth={1.4} />
              </g>
            )}
          </g>
        )
      })}
      {/* entrance */}
      {southEntrance && (
        <g>
          <rect x={b.entrance.x - 6} y={y + d - doorH} width={12} height={doorH} rx={1} fill={color} opacity={0.9} />
          <rect x={b.entrance.x - 9} y={y + d - 0.2} width={18} height={3.2} rx={1.4} fill={color} opacity={0.28} />
        </g>
      )}
      {westEntrance && depth > 0.05 && <path d={`M ${b.fp.x} ${b.entrance.y - 6} L ${b.fp.x} ${b.entrance.y + 6} L ${b.fp.x + ox * 0.5} ${b.entrance.y + 6 + oy * 0.5} L ${b.fp.x + ox * 0.5} ${b.entrance.y - 6 + oy * 0.5} Z`} fill={color} opacity={0.85} />}
      {/* number badge + name */}
      {labels !== 'none' && (
        <g transform={`translate(${c.x} ${c.y})`} className="cm-badge">
          <circle r={selected ? 12.5 : 10.5} fill={color} stroke="var(--cm-badge-ring)" strokeWidth={2.2} filter="url(#cm-drop)" />
          <text y={selected ? 4.6 : 4} textAnchor="middle" className="cm-badge-text" style={{ fontSize: selected ? 13.5 : 11.5 }}>
            {b.number}
          </text>
        </g>
      )}
      {labels === 'full' && (
        <text x={c.x} y={c.y + (selected ? 28 : 25)} textAnchor="middle" className={['cm-label', selected ? 'is-selected' : ''].join(' ')}>
          {b.short}
        </text>
      )}
    </g>
  )
}

/* ------------------------------ Neighbourhood ------------------------------ */
function Surroundings({ vb }: { vb: MapViewBox }) {
  const { W, H } = CAMPUS
  const blocks = useMemo(() => {
    const out: { x: number; y: number; w: number; d: number; houses: { x: number; y: number; w: number; d: number }[] }[] = []
    const rnd = rng(911)
    const cols = [-250, -150, W + 70, W + 170]
    for (const cx of cols) {
      for (let cy = -300; cy < H + 300; cy += 118) {
        const w = 84
        const d = 96
        const houses: { x: number; y: number; w: number; d: number }[] = []
        for (let i = 0; i < 4; i++) {
          if (rnd() < 0.22) continue
          const hx = cx + 8 + (i % 2) * 38
          const hy = cy + 8 + Math.floor(i / 2) * 44
          houses.push({ x: hx, y: hy, w: 30 - rnd() * 6, d: 34 - rnd() * 8 })
        }
        out.push({ x: cx, y: cy, w, d, houses })
      }
    }
    // blocks north of the campus
    for (let cx = -40; cx < W + 40; cx += 104) {
      for (let cy = -260; cy < -80; cy += 100) {
        const houses: { x: number; y: number; w: number; d: number }[] = []
        for (let i = 0; i < 4; i++) {
          if (rnd() < 0.25) continue
          houses.push({ x: cx + 8 + (i % 2) * 40, y: cy + 8 + Math.floor(i / 2) * 38, w: 32 - rnd() * 6, d: 30 - rnd() * 6 })
        }
        out.push({ x: cx, y: cy, w: 88, d: 84, houses })
      }
    }
    // south of King Abdulaziz Rd
    for (let cx = -260; cx < W + 260; cx += 112) {
      const houses: { x: number; y: number; w: number; d: number }[] = []
      for (let i = 0; i < 2; i++) if (rnd() > 0.2) houses.push({ x: cx + 10 + i * 44, y: H + 62, w: 34, d: 38 })
      out.push({ x: cx, y: H + 54, w: 96, d: 120, houses })
    }
    return out
  }, [W, H])
  return (
    <g className="cm-around" aria-hidden>
      {blocks.map((bk, i) => (
        <g key={i}>
          <rect x={bk.x} y={bk.y} width={bk.w} height={bk.d} rx={8} fill="var(--cm-block)" />
          {bk.houses.map((h, j) => (
            <rect key={j} x={h.x} y={h.y} width={h.w} height={h.d} rx={2} fill="var(--cm-house)" />
          ))}
        </g>
      ))}
      {/* outer roads */}
      <rect x={vb.x} y={-84} width={vb.w} height={18} fill="var(--map-road)" stroke="var(--map-road-edge)" strokeWidth={1} />
      <rect x={-62} y={vb.y} width={18} height={vb.h} fill="var(--map-road)" stroke="var(--map-road-edge)" strokeWidth={1} />
      <rect x={W + 44} y={vb.y} width={18} height={vb.h} fill="var(--map-road)" stroke="var(--map-road-edge)" strokeWidth={1} />
    </g>
  )
}

/* ---------------------------------- Map ----------------------------------- */
export const CampusMapSVG = memo(function CampusMapSVG({
  selected,
  dim,
  route,
  onBuildingPress,
  labels = 'full',
  youAreHere,
  pins,
  depth = 1,
  className,
  children,
  viewBox,
  you,
  highlight,
  surroundings,
  north = true,
  routeTone = 'walk',
}: CampusMapProps) {
  const routeD = useMemo(() => (route && route.length > 1 ? route.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ') : ''), [route])
  const { W, H } = CAMPUS
  const vb = viewBox ?? MAP_VIEWBOX
  const treeSets = useMemo(() => CAMPUS.greens.map((g, i) => trees(i * 77 + 13, g.x, g.y, g.w, g.d, Math.round((g.w * g.d) / 820))), [])
  const cars = useMemo(() => {
    const rnd = rng(4242)
    return CAMPUS.parking.map((p) => {
      const out: { x: number; y: number; t: number }[] = []
      const step = (p.w - 16) / (p.stalls - 1)
      for (let i = 0; i < p.stalls - 1; i++) {
        const cx = p.x + 8 + step * (i + 0.5)
        if (rnd() < 0.62) out.push({ x: cx, y: p.y + p.d * 0.19, t: Math.floor(rnd() * 4) })
        if (rnd() < 0.55) out.push({ x: cx, y: p.y + p.d * 0.81, t: Math.floor(rnd() * 4) })
      }
      return out
    })
  }, [])
  // order buildings by y so nearer (southern) ones overlap farther ones
  const sorted = useMemo(() => [...BUILDINGS].sort((a, b) => a.fp.y - b.fp.y), [])
  const youHere = you ?? route?.[0] ?? CAMPUS.youAreHere
  const m = CAMPUS.mosque
  const mH = 9 * depth
  const ringPath = `M 22 ${H - 120} L 22 74 Q 22 60 36 60 L ${W - 36} 60 Q ${W - 22} 60 ${W - 22} 74 L ${W - 22} ${H - 120} Q ${W - 22} ${H - 134} ${W - 36} ${H - 134} L 36 ${H - 134} Q 22 ${H - 134} 22 ${H - 120} Z`

  return (
    <svg className={['campusmap', className].filter(Boolean).join(' ')} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} role="img" aria-label="خريطة الحرم الجامعي (تصورية)">
      <defs>
        <filter id="cm-soft" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        <filter id="cm-drop" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="1.2" stdDeviation="1.4" floodOpacity="0.28" />
        </filter>
        <pattern id="cm-paving" width="7" height="7" patternUnits="userSpaceOnUse">
          <rect width="7" height="7" fill="var(--cm-paving)" />
          <path d="M0 7 L7 0" stroke="var(--cm-paving-line)" strokeWidth="0.5" />
        </pattern>
        <pattern id="cm-sand" width="18" height="18" patternUnits="userSpaceOnUse">
          <rect width="18" height="18" fill="var(--map-ground)" />
          <circle cx="4" cy="5" r="0.7" fill="var(--cm-grain)" />
          <circle cx="13" cy="12" r="0.6" fill="var(--cm-grain)" />
          <circle cx="9" cy="16" r="0.5" fill="var(--cm-grain)" />
        </pattern>
        <radialGradient id="cm-dome" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="var(--gold-bright)" />
          <stop offset="100%" stopColor="var(--gold)" />
        </radialGradient>
        <linearGradient id="cm-lawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--cm-lawn-hi)" />
          <stop offset="100%" stopColor="var(--map-green)" />
        </linearGradient>
      </defs>

      {/* ground */}
      <rect x={vb.x} y={vb.y} width={vb.w} height={vb.h} fill="url(#cm-sand)" />
      {surroundings && <Surroundings vb={vb} />}

      {/* external road: King Abdulaziz Rd (official address) */}
      <rect x={Math.min(-20, vb.x)} y={H - 8} width={Math.max(W + 40, vb.w + Math.abs(vb.x))} height={38} fill="var(--map-road)" stroke="var(--map-road-edge)" strokeWidth={1.2} />
      <line x1={Math.min(-20, vb.x)} y1={H + 11} x2={Math.max(W + 20, vb.x + vb.w)} y2={H + 11} stroke="var(--cm-median)" strokeWidth={1.4} strokeDasharray="12 9" />
      <text x={W / 2 + 130} y={H + 26} className="cm-road" textAnchor="middle">
        طريق الملك عبدالعزيز
      </text>
      <text x={W / 2 - 130} y={H + 26} className="cm-road" textAnchor="middle">
        طريق الملك عبدالعزيز
      </text>

      {/* campus lot + boundary fence */}
      <rect x={4} y={40} width={W - 8} height={H - 48} rx={16} fill="var(--cm-lot)" />
      <rect x={4} y={40} width={W - 8} height={H - 48} rx={16} fill="none" stroke="var(--cm-fence)" strokeWidth={1.3} strokeDasharray="1.5 3.5" strokeLinecap="round" />

      {/* internal ring road */}
      <path d={ringPath} fill="none" stroke="var(--map-road-edge)" strokeWidth={14} />
      <path d={ringPath} fill="none" stroke="var(--map-road)" strokeWidth={11.5} />
      <path d={ringPath} fill="none" stroke="var(--cm-lane)" strokeWidth={0.8} strokeDasharray="6 7" />
      {/* access roads to gates and parking */}
      {[W / 2 - 60, W / 2 + 60].map((x) => (
        <g key={x}>
          <path d={`M ${x} ${H - 134} L ${x} ${H - 4}`} stroke="var(--map-road-edge)" strokeWidth={12.5} />
          <path d={`M ${x} ${H - 134} L ${x} ${H - 4}`} stroke="var(--map-road)" strokeWidth={10} />
        </g>
      ))}
      <path d={`M ${Math.min(-20, vb.x)} 330 L 22 330`} stroke="var(--map-road-edge)" strokeWidth={12.5} />
      <path d={`M ${Math.min(-20, vb.x)} 330 L 22 330`} stroke="var(--map-road)" strokeWidth={10} />

      {/* parking */}
      {CAMPUS.parking.map((p, pi) => (
        <g key={p.id}>
          <rect x={p.x} y={p.y} width={p.w} height={p.d} rx={7} fill="var(--map-park)" stroke="var(--map-road-edge)" strokeWidth={0.9} />
          {Array.from({ length: p.stalls }).map((_, i) => {
            const xx = p.x + 8 + (i * (p.w - 16)) / (p.stalls - 1)
            return (
              <g key={i}>
                <line x1={xx} y1={p.y + 4} x2={xx} y2={p.y + p.d * 0.36} stroke="var(--cm-stall)" strokeWidth={0.8} />
                <line x1={xx} y1={p.y + p.d * 0.64} x2={xx} y2={p.y + p.d - 4} stroke="var(--cm-stall)" strokeWidth={0.8} />
              </g>
            )
          })}
          {cars[pi].map((c, i) => (
            <rect key={i} x={c.x - 3.3} y={c.y - 6} width={6.6} height={12} rx={2} className={`cm-car t${c.t}`} />
          ))}
          <g transform={`translate(${p.x + p.w / 2} ${p.y + p.d / 2})`}>
            <rect x={-9.5} y={-9.5} width={19} height={19} rx={5.5} fill="var(--tint)" filter="url(#cm-drop)" />
            <text y={4.6} textAnchor="middle" className="cm-p">
              P
            </text>
          </g>
        </g>
      ))}

      {/* greenery */}
      {CAMPUS.greens.map((g, i) => (
        <g key={i}>
          <rect x={g.x} y={g.y} width={g.w} height={g.d} rx={12} fill="url(#cm-lawn)" />
          <rect x={g.x + 2} y={g.y + 2} width={g.w - 4} height={g.d - 4} rx={10} fill="none" stroke="var(--cm-lawn-edge)" strokeWidth={0.8} />
          {treeSets[i].map((t, j) => (
            <g key={j}>
              <circle cx={t.x + 1.6} cy={t.y + 2.2} r={t.r} fill="var(--cm-shadow)" />
              <circle cx={t.x} cy={t.y} r={t.r} fill="var(--cm-tree)" />
              <circle cx={t.x - t.r * 0.28} cy={t.y - t.r * 0.3} r={t.r * 0.5} fill="var(--cm-tree-hi)" opacity={0.55} />
            </g>
          ))}
        </g>
      ))}

      {/* central walkway (spine) + plaza + cross walkways */}
      <rect x={CAMPUS.spineX - 12} y={150} width={24} height={H - 150} fill="url(#cm-paving)" />
      {[442, 270, 330].map((yy) => (
        <rect key={yy} x={100} y={yy + 6} width={320} height={12} rx={2} fill="url(#cm-paving)" />
      ))}
      <rect x={CAMPUS.plaza.x} y={CAMPUS.plaza.y + 120} width={CAMPUS.plaza.w} height={64} rx={12} fill="url(#cm-paving)" />
      {/* plaza feature: a circular water basin */}
      <g transform={`translate(${CAMPUS.spineX} ${CAMPUS.plaza.y + 152})`}>
        <circle r={15} fill="var(--cm-paving-line)" opacity={0.6} />
        <circle r={12} fill="var(--cm-water)" />
        <circle r={5} fill="none" stroke="var(--cm-water-hi)" strokeWidth={1.2} />
      </g>
      {/* palms along the spine */}
      {PALMS.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y})`}>
          <path d={PALM} transform="translate(1.4 2)" fill="var(--cm-shadow)" />
          <path d={PALM} fill="var(--cm-palm)" />
          <circle r={1.1} fill="var(--cm-palm-core)" />
        </g>
      ))}

      {/* mosque */}
      <g className="cm-mosque">
        <rect x={m.x - 4} y={m.y - 4} width={m.w + 8} height={m.d + 8} rx={6} fill="url(#cm-paving)" />
        {depth > 0.05 && (
          <>
            <path d={`M ${m.x} ${m.y + m.d} L ${m.x + m.w} ${m.y + m.d} L ${m.x + m.w + mH * 0.32} ${m.y + m.d - mH} L ${m.x + mH * 0.32} ${m.y + m.d - mH} Z`} fill="var(--map-bldg-front)" stroke="var(--map-bldg-stroke)" strokeWidth={0.6} />
            <path d={`M ${m.x} ${m.y} L ${m.x} ${m.y + m.d} L ${m.x + mH * 0.32} ${m.y + m.d - mH} L ${m.x + mH * 0.32} ${m.y - mH} Z`} fill="var(--map-bldg-side)" stroke="var(--map-bldg-stroke)" strokeWidth={0.6} />
          </>
        )}
        <rect x={m.x + mH * 0.32} y={m.y - mH} width={m.w} height={m.d} rx={3} fill="var(--map-bldg-top)" stroke="var(--map-bldg-stroke)" />
        <circle cx={m.x + m.w / 2 + mH * 0.32} cy={m.y + m.d / 2 - mH} r={17} fill="url(#cm-dome)" stroke="var(--map-bldg-stroke)" opacity={0.92} />
        <circle cx={m.x + m.w / 2 + mH * 0.32 - 5} cy={m.y + m.d / 2 - mH - 5} r={5} fill="var(--cm-dome-hi)" opacity={0.55} />
        {/* minaret: a slim extruded tower on the north-east corner */}
        {(() => {
          const t = 12
          const tx = m.x + m.w - t - 4
          const ty = m.y + 4
          const tH = Math.max(10, 30 * depth)
          const tox = tH * 0.32
          return (
            <g>
              <path d={`M ${tx} ${ty} L ${tx} ${ty + t} L ${tx + tox} ${ty + t - tH} L ${tx + tox} ${ty - tH} Z`} fill="var(--map-bldg-side)" stroke="var(--map-bldg-stroke)" strokeWidth={0.5} />
              <path d={`M ${tx} ${ty + t} L ${tx + t} ${ty + t} L ${tx + t + tox} ${ty + t - tH} L ${tx + tox} ${ty + t - tH} Z`} fill="var(--map-bldg-front)" stroke="var(--map-bldg-stroke)" strokeWidth={0.5} />
              <rect x={tx + tox} y={ty - tH} width={t} height={t} fill="var(--map-bldg-top)" stroke="var(--map-bldg-stroke)" strokeWidth={0.6} />
              <circle cx={tx + tox + t / 2} cy={ty - tH + t / 2} r={4.2} fill="url(#cm-dome)" />
            </g>
          )
        })()}
        {labels === 'full' && (
          <text x={m.x + m.w / 2} y={m.y + m.d + 17} textAnchor="middle" className="cm-label">
            {m.name}
          </text>
        )}
      </g>

      {/* gates */}
      {CAMPUS.gates.map((g) => (
        <g key={g.id} transform={`translate(${g.x} ${g.y})`}>
          <rect x={-15} y={-5} width={30} height={10} rx={3.5} fill="var(--slate)" />
          <rect x={-11} y={-1.2} width={22} height={2.4} rx={1.2} fill="var(--cm-badge-ring)" opacity={0.7} />
          {labels === 'full' && (
            <text y={g.id === 'g1' ? -12 : 22} x={g.id === 'g2' ? 36 : 0} textAnchor="middle" className="cm-gate">
              {g.name}
            </text>
          )}
        </g>
      ))}

      {/* buildings */}
      {sorted.map((b) => (
        <Block key={b.id} b={b} selected={b.id === selected} emphasized={!!highlight?.includes(b.id)} dim={!!dim && (!!selected || !!highlight?.length)} depth={depth} onPress={onBuildingPress} labels={labels} />
      ))}

      {/* route */}
      {routeD && (
        <g className={['cm-route', routeTone === 'accessible' ? 'is-accessible' : ''].join(' ')}>
          <path d={routeD} fill="none" stroke="var(--cm-route-casing)" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
          <path d={routeD} fill="none" stroke={routeTone === 'accessible' ? 'var(--teal)' : 'var(--tint)'} strokeWidth={6.4} strokeLinecap="round" strokeLinejoin="round" />
          <path d={routeD} fill="none" stroke="var(--cm-route-casing)" strokeWidth={2} strokeLinecap="round" strokeDasharray="0.1 10" className="cm-route-dash" />
          {(() => {
            const e = route![route!.length - 1]
            return (
              <g transform={`translate(${e.x} ${e.y})`} className="cm-route-end">
                <circle r={11} fill="var(--gold-bright)" opacity={0.25} className="cm-pulse" />
                <circle r={7.5} fill="var(--gold)" stroke="var(--cm-badge-ring)" strokeWidth={2.6} filter="url(#cm-drop)" />
                <circle r={2.4} fill="var(--cm-badge-ring)" />
              </g>
            )
          })()}
        </g>
      )}

      {/* pins */}
      {pins?.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y})`} className="cm-pin">
          {p.kind === 'dot' ? (
            <circle r={6.5} fill={TONE_VAR[p.tone ?? 'blue']} stroke="var(--cm-badge-ring)" strokeWidth={2.2} filter="url(#cm-drop)" />
          ) : (
            <g filter="url(#cm-drop)">
              <path d="M 0 0 C -3 -5 -11 -10 -11 -18 A 11 11 0 1 1 11 -18 C 11 -10 3 -5 0 0 Z" fill={TONE_VAR[p.tone ?? 'gold']} stroke="var(--cm-badge-ring)" strokeWidth={2} />
              <circle cy={-18} r={4} fill="var(--cm-badge-ring)" />
            </g>
          )}
          {p.label && (
            <text y={p.kind === 'dot' ? -12 : -35} textAnchor="middle" className="cm-pin-label">
              {p.label}
            </text>
          )}
        </g>
      ))}

      {/* you are here */}
      {youAreHere && (
        <g transform={`translate(${youHere.x} ${youHere.y})`} className="cm-you-g">
          <circle r={18} fill="var(--tint)" opacity={0.16} className="cm-pulse" />
          <circle r={8.5} fill="var(--tint)" stroke="var(--cm-badge-ring)" strokeWidth={3.2} filter="url(#cm-drop)" />
          {labels === 'full' && (
            <text y={-17} textAnchor="middle" className="cm-you">
              أنت هنا
            </text>
          )}
        </g>
      )}

      {/* north arrow */}
      {north && (
        <g transform={`translate(${W - 6} 10)`} className="cm-north">
          <circle r={12} fill="var(--map-bldg-top)" stroke="var(--map-bldg-stroke)" filter="url(#cm-drop)" />
          <path d="M 0 -8 L 3.6 3 L 0 1.2 L -3.6 3 Z" fill="var(--red)" />
          <text y={-15.5} textAnchor="middle" className="cm-gate">
            ش
          </text>
        </g>
      )}
      {children}
    </svg>
  )
})
