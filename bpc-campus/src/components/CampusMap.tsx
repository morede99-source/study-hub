import { memo, useMemo, type ReactNode } from 'react'
import { BUILDINGS, CAMPUS, type Building, type Pt, type Tone } from '@/data/campus'

/* ============================================================================
   Illustrated campus map (conceptual layout) with extruded 3D buildings,
   roads, parking, greenery, walkways and an animated walking route.
   Coordinates are meters (north-up). See data/campus.ts.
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
}

const LEVEL_H = 7

// deterministic tree positions inside green areas
function trees(seed: number, x: number, y: number, w: number, d: number, n: number) {
  const out: { x: number; y: number; r: number }[] = []
  let s = seed
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
  for (let i = 0; i < n; i++) out.push({ x: x + 6 + rnd() * (w - 12), y: y + 6 + rnd() * (d - 12), r: 3.2 + rnd() * 2.6 })
  return out
}

function Block({ b, selected, dim, depth, onPress, labels }: { b: Building; selected: boolean; dim: boolean; depth: number; onPress?: (b: Building) => void; labels: CampusMapProps['labels'] }) {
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
  const roof = selected ? `color-mix(in srgb, ${color} 22%, var(--map-bldg-top))` : `color-mix(in srgb, ${color} 7%, var(--map-bldg-top))`
  const cx = b.fp.x + b.fp.w / 2 + ox
  const cy = y + d / 2 + oy
  return (
    <g className={['cm-bldg', selected ? 'is-selected' : '', dim && !selected ? 'is-dim' : '', onPress ? 'is-pressable' : ''].join(' ')} onClick={onPress ? () => onPress(b) : undefined} role={onPress ? 'button' : undefined} aria-label={`مبنى ${b.number} — ${b.name}`}>
      {/* soft shadow */}
      {parts.map((p, i) => (
        <rect key={`s${i}`} x={p.x + 3} y={y + 4} width={p.w} height={d} rx={2} fill="rgba(20,30,40,.16)" filter="url(#cm-blur)" />
      ))}
      {parts.map((p, i) => (
        <g key={i}>
          {/* west face */}
          <path d={`M ${p.x} ${y} L ${p.x} ${y + d} L ${p.x + ox} ${y + d + oy} L ${p.x + ox} ${y + oy} Z`} fill="var(--map-bldg-side)" stroke="var(--map-bldg-stroke)" strokeWidth={0.6} />
          {/* south face */}
          <path d={`M ${p.x} ${y + d} L ${p.x + p.w} ${y + d} L ${p.x + p.w + ox} ${y + d + oy} L ${p.x + ox} ${y + d + oy} Z`} fill="var(--map-bldg-front)" stroke="var(--map-bldg-stroke)" strokeWidth={0.6} />
          {/* window bands on south face */}
          {Array.from({ length: b.levels }).map((_, l) => {
            const yy = y + d - (l + 0.55) * LEVEL_H * depth
            return <line key={l} x1={p.x + 3 + ox * ((l + 0.55) / b.levels)} y1={yy} x2={p.x + p.w - 3 + ox * ((l + 0.55) / b.levels)} y2={yy} stroke="var(--map-bldg-stroke)" strokeWidth={1.6} strokeDasharray="5 3" opacity={0.8} />
          })}
          {/* roof */}
          <rect x={p.x + ox} y={y + oy} width={p.w} height={d} fill={roof} stroke={selected ? color : 'var(--map-bldg-stroke)'} strokeWidth={selected ? 1.8 : 0.7} />
          <rect x={p.x + ox + 4} y={y + oy + 4} width={p.w - 8} height={d - 8} fill="none" stroke="var(--map-bldg-stroke)" strokeWidth={0.5} />
        </g>
      ))}
      {/* number badge */}
      {labels !== 'none' && (
        <g transform={`translate(${cx} ${cy})`} className="cm-badge">
          <circle r={selected ? 11 : 9} fill={color} stroke="#fff" strokeWidth={2} />
          <text y={selected ? 4.2 : 3.6} textAnchor="middle" className="cm-badge-text" style={{ fontSize: selected ? 12 : 10.5 }}>
            {b.number}
          </text>
        </g>
      )}
      {labels === 'full' && (
        <text x={cx} y={cy + (selected ? 26 : 22)} textAnchor="middle" className={['cm-label', selected ? 'is-selected' : ''].join(' ')}>
          {b.short}
        </text>
      )}
    </g>
  )
}

export const CampusMapSVG = memo(function CampusMapSVG({ selected, dim, route, onBuildingPress, labels = 'full', youAreHere, pins, depth = 1, className, children }: CampusMapProps) {
  const routeD = useMemo(() => (route && route.length > 1 ? route.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ') : ''), [route])
  const { W, H } = CAMPUS
  const treeSets = useMemo(() => CAMPUS.greens.map((g, i) => trees(i * 77 + 13, g.x, g.y, g.w, g.d, Math.round((g.w * g.d) / 900))), [])
  // order buildings by y so nearer (southern) ones overlap farther ones
  const sorted = useMemo(() => [...BUILDINGS].sort((a, b) => a.fp.y - b.fp.y), [])
  const youHere = route?.[0] ?? CAMPUS.youAreHere

  return (
    <svg className={['campusmap', className].filter(Boolean).join(' ')} viewBox={`-20 -30 ${W + 40} ${H + 70}`} role="img" aria-label="خريطة الحرم الجامعي (تصورية)">
      <defs>
        <filter id="cm-blur" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <pattern id="cm-paving" width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill="var(--map-road)" />
          <path d="M0 8 L8 0" stroke="var(--map-road-edge)" strokeWidth="0.5" opacity=".6" />
        </pattern>
      </defs>

      {/* ground */}
      <rect x={-20} y={-30} width={W + 40} height={H + 70} fill="var(--map-ground)" />
      {/* external road: King Abdulaziz Rd */}
      <rect x={-20} y={H - 6} width={W + 40} height={34} fill="var(--map-road)" stroke="var(--map-road-edge)" strokeWidth={1} />
      <line x1={-20} y1={H + 11} x2={W + 20} y2={H + 11} stroke="var(--gold-bright)" strokeWidth={1.1} strokeDasharray="10 8" opacity={0.7} />
      <text x={W - 10} y={H + 34} className="cm-road" textAnchor="start">طريق الملك عبدالعزيز</text>
      {/* campus boundary */}
      <rect x={4} y={40} width={W - 8} height={H - 48} rx={14} fill="none" stroke="var(--map-road-edge)" strokeWidth={1.4} strokeDasharray="2 3" />

      {/* internal ring road */}
      <path d={`M 22 ${H - 120} L 22 74 Q 22 60 36 60 L ${W - 36} 60 Q ${W - 22} 60 ${W - 22} 74 L ${W - 22} ${H - 120} Q ${W - 22} ${H - 134} ${W - 36} ${H - 134} L 36 ${H - 134} Q 22 ${H - 134} 22 ${H - 120} Z`} fill="none" stroke="var(--map-road-edge)" strokeWidth={13} />
      <path d={`M 22 ${H - 120} L 22 74 Q 22 60 36 60 L ${W - 36} 60 Q ${W - 22} 60 ${W - 22} 74 L ${W - 22} ${H - 120} Q ${W - 22} ${H - 134} ${W - 36} ${H - 134} L 36 ${H - 134} Q 22 ${H - 134} 22 ${H - 120} Z`} fill="none" stroke="var(--map-road)" strokeWidth={11} />
      {/* access roads to gates and parking */}
      <path d={`M ${W / 2 - 60} ${H - 134} L ${W / 2 - 60} ${H}`} stroke="var(--map-road)" strokeWidth={10} />
      <path d={`M ${W / 2 + 60} ${H - 134} L ${W / 2 + 60} ${H}`} stroke="var(--map-road)" strokeWidth={10} />
      <path d={`M -20 330 L 22 330`} stroke="var(--map-road)" strokeWidth={10} />

      {/* parking */}
      {CAMPUS.parking.map((p) => (
        <g key={p.id}>
          <rect x={p.x} y={p.y} width={p.w} height={p.d} rx={6} fill="var(--map-park)" stroke="var(--map-road-edge)" strokeWidth={0.8} />
          {Array.from({ length: p.stalls }).map((_, i) => {
            const xx = p.x + 8 + (i * (p.w - 16)) / (p.stalls - 1)
            return (
              <g key={i}>
                <line x1={xx} y1={p.y + 4} x2={xx} y2={p.y + p.d * 0.34} stroke="var(--map-road-edge)" strokeWidth={0.8} />
                <line x1={xx} y1={p.y + p.d * 0.66} x2={xx} y2={p.y + p.d - 4} stroke="var(--map-road-edge)" strokeWidth={0.8} />
              </g>
            )
          })}
          <g transform={`translate(${p.x + p.w / 2} ${p.y + p.d / 2})`}>
            <rect x={-9} y={-9} width={18} height={18} rx={5} fill="var(--tint)" />
            <text y={4.5} textAnchor="middle" className="cm-p">P</text>
          </g>
        </g>
      ))}

      {/* greenery */}
      {CAMPUS.greens.map((g, i) => (
        <g key={i}>
          <rect x={g.x} y={g.y} width={g.w} height={g.d} rx={10} fill="var(--map-green)" />
          {treeSets[i].map((t, j) => (
            <circle key={j} cx={t.x} cy={t.y} r={t.r} fill="var(--map-green-2)" />
          ))}
        </g>
      ))}

      {/* central walkway (spine) + plaza */}
      <rect x={CAMPUS.plaza.x} y={CAMPUS.plaza.y + 120} width={CAMPUS.plaza.w} height={64} rx={10} fill="url(#cm-paving)" opacity={0.9} />
      <rect x={CAMPUS.spineX - 11} y={150} width={22} height={H - 150} fill="url(#cm-paving)" />
      <line x1={CAMPUS.spineX} y1={160} x2={CAMPUS.spineX} y2={H - 8} stroke="var(--map-road-edge)" strokeWidth={0.6} strokeDasharray="3 4" />
      {/* cross walkways to buildings */}
      {[442, 270, 330].map((yy) => (
        <rect key={yy} x={100} y={yy + 6} width={320} height={12} fill="url(#cm-paving)" opacity={0.85} />
      ))}

      {/* mosque */}
      <g className="cm-mosque">
        <rect x={CAMPUS.mosque.x} y={CAMPUS.mosque.y} width={CAMPUS.mosque.w} height={CAMPUS.mosque.d} rx={4} fill="var(--map-bldg-top)" stroke="var(--map-bldg-stroke)" />
        <circle cx={CAMPUS.mosque.x + CAMPUS.mosque.w / 2} cy={CAMPUS.mosque.y + CAMPUS.mosque.d / 2} r={16} fill="color-mix(in srgb, var(--gold) 26%, var(--map-bldg-top))" stroke="var(--map-bldg-stroke)" />
        <rect x={CAMPUS.mosque.x + CAMPUS.mosque.w - 10} y={CAMPUS.mosque.y - 14} width={7} height={22} rx={2} fill="var(--map-bldg-front)" />
        {labels === 'full' && (
          <text x={CAMPUS.mosque.x + CAMPUS.mosque.w / 2} y={CAMPUS.mosque.y + CAMPUS.mosque.d + 14} textAnchor="middle" className="cm-label">
            {CAMPUS.mosque.name}
          </text>
        )}
      </g>

      {/* gates */}
      {CAMPUS.gates.map((g) => (
        <g key={g.id} transform={`translate(${g.x} ${g.y})`}>
          <rect x={-14} y={-5} width={28} height={10} rx={3} fill="var(--slate)" />
          {labels === 'full' && (
            <text y={g.id === 'g1' ? -10 : 20} x={g.id === 'g2' ? 34 : 0} textAnchor="middle" className="cm-gate">
              {g.name}
            </text>
          )}
        </g>
      ))}

      {/* buildings */}
      {sorted.map((b) => (
        <Block key={b.id} b={b} selected={b.id === selected} dim={!!dim && !!selected} depth={depth} onPress={onBuildingPress} labels={labels} />
      ))}

      {/* route */}
      {routeD && (
        <g className="cm-route">
          <path d={routeD} fill="none" stroke="#fff" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" opacity={0.95} />
          <path d={routeD} fill="none" stroke="var(--tint)" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          <path d={routeD} fill="none" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" strokeDasharray="1 9" className="cm-route-dash" />
          {(() => {
            const e = route![route!.length - 1]
            return (
              <g transform={`translate(${e.x} ${e.y})`}>
                <circle r={7} fill="var(--gold)" stroke="#fff" strokeWidth={2.4} />
              </g>
            )
          })()}
        </g>
      )}

      {/* pins */}
      {pins?.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y})`} className="cm-pin">
          {p.kind === 'dot' ? (
            <circle r={6} fill={TONE_VAR[p.tone ?? 'blue']} stroke="#fff" strokeWidth={2} />
          ) : (
            <path d="M 0 0 C -3 -5 -10 -10 -10 -17 A 10 10 0 1 1 10 -17 C 10 -10 3 -5 0 0 Z" fill={TONE_VAR[p.tone ?? 'gold']} stroke="#fff" strokeWidth={2} />
          )}
          {p.label && (
            <text y={p.kind === 'dot' ? -11 : -32} textAnchor="middle" className="cm-pin-label">
              {p.label}
            </text>
          )}
        </g>
      ))}

      {/* you are here */}
      {youAreHere && (
        <g transform={`translate(${youHere.x} ${youHere.y})`}>
          <circle r={16} fill="var(--tint)" opacity={0.16} className="cm-pulse" />
          <circle r={7.5} fill="var(--tint)" stroke="#fff" strokeWidth={3} />
          {labels === 'full' && (
            <text y={-15} textAnchor="middle" className="cm-you">
              أنت هنا
            </text>
          )}
        </g>
      )}

      {/* north arrow */}
      <g transform={`translate(${W - 4} 8)`} className="cm-north">
        <circle r={11} fill="var(--map-bldg-top)" stroke="var(--map-bldg-stroke)" />
        <path d="M 0 -7 L 3.4 3 L 0 1.2 L -3.4 3 Z" fill="var(--red)" />
        <text y={-14} textAnchor="middle" className="cm-gate">ش</text>
      </g>
      {children}
    </svg>
  )
})
