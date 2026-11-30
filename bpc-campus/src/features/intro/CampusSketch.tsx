import { memo, useMemo } from 'react'
import { motion, type Transition } from 'framer-motion'
import { BOXES, MOSQUE, SITE, tag, type Box, type TagSpec } from './geometry'

/* ============================================================================
   The architectural line drawing of the (conceptual) campus.
   Every timing below is in seconds from the moment the intro mounts.
   ========================================================================== */

export type SketchStage = 'logo' | 'plan' | 'camera' | 'welcome' | 'out'

const EASE_DRAW = [0.55, 0.05, 0.25, 1] as const
const EASE_RISE = [0.2, 0.9, 0.25, 1] as const

export interface SketchTiming {
  plan: number // site lines start drawing
  tags: number // room identifiers float in
}

/** Building construction order: from the main gate outwards (b1 first). */
const ORDER = [...BOXES].sort((a, b) => b.depth - a.depth).map((b) => b.id)

const TAGS: TagSpec[] = [tag('2111'), tag('1005'), tag('3104'), tag('6101'), tag('4203', 16), tag('5102'), tag('7001', -18)]

/** Motion props for a stroke that draws itself. (Typed loosely: framer's `pathLength` typing clashes with React's SVG attributes.) */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MotionBag = Record<string, any>
function draw(delay: number, duration = 0.9, ease: readonly number[] = EASE_DRAW): MotionBag {
  return {
    initial: { pathLength: 0, opacity: 0 },
    animate: { pathLength: 1, opacity: 1 },
    transition: { pathLength: { delay, duration, ease }, opacity: { delay, duration: 0.01 } } as Transition,
  }
}
function fade(delay: number, duration = 0.5, to = 1): MotionBag {
  return { initial: { opacity: 0 }, animate: { opacity: to }, transition: { delay, duration } as Transition }
}

/* --------------------------------- Building -------------------------------- */
function Building({ b, t0, focus }: { b: Box; t0: number; focus: boolean }) {
  const riseAt = t0 + 0.34
  const rise: Transition = { delay: riseAt, duration: 0.62, ease: EASE_RISE }
  return (
    <g className={['sk-bldg', focus ? 'is-focus' : ''].join(' ')} data-b={b.id}>
      {/* visible faces grow from the footprint */}
      <motion.path className="sk-face-s" initial={{ d: b.south[0], opacity: 0 }} animate={{ d: b.south[1], opacity: 1 }} transition={{ d: rise, opacity: { delay: riseAt, duration: 0.2 } }} />
      <motion.path className="sk-face-e" initial={{ d: b.east[0], opacity: 0 }} animate={{ d: b.east[1], opacity: 1 }} transition={{ d: rise, opacity: { delay: riseAt, duration: 0.2 } }} />
      {/* windows + floor lines */}
      <motion.path className="sk-win" d={b.winS} style={{ strokeWidth: b.winW }} {...fade(riseAt + 0.5, 0.45)} />
      <motion.path className="sk-win is-side" d={b.winE} style={{ strokeWidth: b.winW }} {...fade(riseAt + 0.55, 0.45)} />
      <motion.path className="sk-floor" d={b.floors} {...fade(riseAt + 0.45, 0.4)} />
      {b.detail && <motion.path className="sk-detail" d={b.detail} {...fade(riseAt + 0.55, 0.4)} />}
      {/* base edges + rising vertical edges */}
      <motion.path className="sk-edge" d={b.base} {...fade(riseAt, 0.15)} />
      <motion.path className="sk-edge" initial={{ d: b.edges[0], opacity: 0 }} animate={{ d: b.edges[1], opacity: 1 }} transition={{ d: rise, opacity: { delay: riseAt, duration: 0.15 } }} />
      {/* outline drawn on the ground, then lifted into the roof */}
      <motion.g initial={{ y: 0 }} animate={{ y: -b.hPx }} transition={rise}>
        <motion.path
          className="sk-roof"
          d={b.outline}
          {...({
            initial: { pathLength: 0, opacity: 0, fillOpacity: 0 },
            animate: { pathLength: 1, opacity: 1, fillOpacity: 1 },
            transition: { pathLength: { delay: t0, duration: 0.42, ease: EASE_DRAW }, opacity: { delay: t0, duration: 0.01 }, fillOpacity: { delay: riseAt + 0.05, duration: 0.45 } },
          } as MotionBag)}
        />
        <motion.path className="sk-parapet" d={b.parapet} {...fade(riseAt + 0.45, 0.4)} />
      </motion.g>
    </g>
  )
}

function Badge({ b, delay }: { b: Box; delay: number }) {
  const lift = 17
  return (
    <g className="sk-badge" transform={`translate(${b.top[0].toFixed(1)} ${b.top[1].toFixed(1)})`}>
      <motion.line className="sk-badge-leader" x1={0} y1={-1} x2={0} y2={-lift + 8.5} {...draw(delay, 0.2)} />
      <motion.g initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: delay + 0.08, type: 'spring', stiffness: 560, damping: 19, mass: 0.7 }}>
        <g transform={`translate(0 ${-lift})`}>
          <circle className="sk-badge-c" r={8.6} />
          <text className="sk-badge-t" y={3.6} textAnchor="middle">
            {b.number}
          </text>
        </g>
      </motion.g>
    </g>
  )
}

function RoomTag({ t, delay, hero }: { t: TagSpec; delay: number; hero: boolean }) {
  const w = 36
  const [lx, ly] = t.label
  // a short drop line from the room's floor on the facade down to the label
  const leader = `M ${t.at[0].toFixed(1)} ${t.at[1].toFixed(1)} L ${lx.toFixed(1)} ${(ly - 8.5).toFixed(1)}`
  return (
    <g className={['sk-tag', hero ? 'is-hero' : ''].join(' ')}>
      <motion.path className="sk-tag-leader" d={leader} {...draw(delay + 0.08, 0.3)} />
      <motion.circle className="sk-tag-dot" cx={t.at[0]} cy={t.at[1]} r={2.1} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay, type: 'spring', stiffness: 600, damping: 20 }} />
      <g transform={`translate(${lx.toFixed(1)} ${ly.toFixed(1)})`}>
        <motion.g initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: delay + 0.24, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}>
          <rect className="sk-tag-pill" x={-w / 2} y={-8.5} width={w} height={17} rx={8.5} />
          <text className="sk-tag-t" y={3.5} textAnchor="middle">
            {t.code}
          </text>
        </motion.g>
      </g>
    </g>
  )
}

/* ---------------------------------- Sketch --------------------------------- */
export const CampusSketch = memo(function CampusSketch({ t, stage, focusId = 'b2' }: { t: SketchTiming; stage: SketchStage; focusId?: string }) {
  const sorted = useMemo(() => [...BOXES].sort((a, b) => a.depth - b.depth), [])
  const start = (id: string) => t.plan + 0.18 + ORDER.indexOf(id) * 0.085
  const riseEnd = (id: string) => start(id) + 0.34 + 0.62
  const zoom = stage === 'camera' || stage === 'welcome' || stage === 'out'
  const p = t.plan

  return (
    <g className={['sk', zoom ? 'is-zoom' : ''].join(' ')}>
      {/* site grid */}
      <motion.path className="sk-grid" d={SITE.grid} mask="url(#sk-fade)" {...fade(p - 0.1, 1.1)} />

      <g className="sk-site">
        {/* King Abdulaziz Rd */}
        <motion.path className="sk-l3" d={SITE.road} {...draw(p, 1.2)} />
        <motion.path className="sk-l3 is-dash" d={SITE.roadMedian} {...fade(p + 0.5, 0.6)} />
        {/* campus lot + ring road */}
        <motion.path className="sk-lot" d={SITE.lot} {...draw(p, 1.25)} />
        <motion.path className="sk-l3" d={SITE.ringOuter} {...draw(p + 0.08, 1.15)} />
        <motion.path className="sk-l3" d={SITE.ringInner} {...draw(p + 0.14, 1.1)} />
        <motion.path className="sk-l3" d={SITE.access} {...draw(p + 0.3, 0.6)} />
        <motion.path className="sk-l3" d={SITE.westRoad} {...draw(p + 0.3, 0.5)} />
        {/* parking */}
        {SITE.parking.map((pk, i) => (
          <g key={i}>
            <motion.path className="sk-l3" d={pk.outline} {...draw(p + 0.35 + i * 0.06, 0.7)} />
            <motion.path className="sk-l4" d={pk.ticks} {...fade(p + 0.7 + i * 0.06, 0.5)} />
          </g>
        ))}
        {/* greens + trees */}
        {SITE.greens.map((g, i) => (
          <motion.path key={i} className="sk-green" d={g} {...draw(p + 0.4 + i * 0.05, 0.8)} />
        ))}
        <motion.g {...fade(p + 0.85, 0.6)}>
          {SITE.trees.map((tr, i) => (
            <circle key={i} className="sk-tree" cx={tr[0]} cy={tr[1]} r={1.9} />
          ))}
        </motion.g>
        {/* walkways: central spine, cross walks, plaza + fountain */}
        <motion.path className="sk-walk" d={SITE.spine} {...draw(p + 0.2, 0.9)} />
        <motion.path className="sk-walk" d={SITE.cross} {...draw(p + 0.4, 0.7)} />
        <motion.path className="sk-walk" d={SITE.plaza} {...draw(p + 0.55, 0.7)} />
        <motion.path className="sk-gold-l" d={SITE.fountain} {...draw(p + 0.7, 0.6)} />
        <motion.path className="sk-gold-l is-soft" d={SITE.fountainIn} {...draw(p + 0.8, 0.5)} />
      </g>

      {/* mosque (drawn behind/in front by depth like everything else) */}
      <g className="sk-mosque">
        <Building b={MOSQUE.hall} t0={p + 0.5} focus={false} />
        <Building b={MOSQUE.minaret} t0={p + 0.62} focus={false} />
        <motion.path className="sk-gold-l is-soft" d={MOSQUE.baseRing} {...fade(p + 1.3, 0.4)} />
        <motion.path className="sk-dome" d={MOSQUE.dome} {...draw(p + 1.35, 0.6)} />
        <motion.path className="sk-gold-l" d={MOSQUE.finial} {...draw(p + 1.8, 0.2)} />
      </g>

      {/* buildings, far → near */}
      {sorted.map((b) => (
        <Building key={b.id} b={b} t0={start(b.id)} focus={zoom && b.id === focusId} />
      ))}

      {/* gates */}
      {SITE.gates.map((g, i) => (
        <g key={g.id}>
          <motion.path className="sk-edge" d={g.pillars} {...draw(p + 0.6 + i * 0.1, 0.3)} />
          <motion.path className="sk-gold-l is-gate" d={g.bar} {...draw(p + 0.85 + i * 0.1, 0.35)} />
        </g>
      ))}

      {/* building numbers */}
      <motion.g className="sk-badges" initial={{ opacity: 1 }} animate={{ opacity: zoom ? 0 : 1 }} transition={{ duration: 0.45 }}>
        {BOXES.map((b) => (
          <Badge key={b.id} b={b} delay={riseEnd(b.id) - 0.05} />
        ))}
      </motion.g>

      {/* room identifiers */}
      <g className="sk-tags">
        {TAGS.map((tg, i) => (
          <motion.g key={tg.code} initial={{ opacity: 1 }} animate={{ opacity: zoom && tg.building !== 2 ? 0 : 1 }} transition={{ duration: 0.45 }}>
            <RoomTag t={tg} delay={t.tags + i * 0.11} hero={tg.code === '2111'} />
          </motion.g>
        ))}
      </g>
    </g>
  )
})

export { TAGS }
