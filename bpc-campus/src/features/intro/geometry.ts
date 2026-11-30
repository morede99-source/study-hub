import { BUILDINGS, CAMPUS, roomByCode, type Building } from '@/data/campus'

/* ============================================================================
   Blueprint geometry for the intro's architectural line drawing.
   The CONCEPTUAL campus model (data/campus.ts, meters, north-up) is projected
   into a dimetric "camera" view: plan rotated by THETA, depth compressed by K,
   heights rising straight up. Output units ≈ CSS px at scale 1.
   ========================================================================== */

export const THETA = 17 // degrees: rotation of the plan (shows south + east faces)
export const K = 0.86 // depth compression (camera tilt)
export const S = 0.62 // map meters → px
export const LV = 12.5 // meters per storey (exaggerated a little for presence)

const th = (THETA * Math.PI) / 180
const COS = Math.cos(th)
const SIN = Math.sin(th)
const CX = CAMPUS.W / 2
const CY = 396

export type V2 = [number, number]

/** Project a campus point (x, y meters on the ground, z meters up). */
export function P(x: number, y: number, z = 0): V2 {
  const dx = x - CX
  const dy = y - CY
  const u = dx * COS - dy * SIN
  const v = dx * SIN + dy * COS
  return [u * S, v * K * S - z * S]
}
/** Screen depth used for painter's ordering (bigger = nearer the viewer). */
export const depthOf = (x: number, y: number) => (x - CX) * SIN + (y - CY) * COS

const n1 = (n: number) => (Math.round(n * 10) / 10).toString()
export const pt = (p: V2) => `${n1(p[0])} ${n1(p[1])}`
export const poly = (pts: V2[], close = true) => `M ${pts.map(pt).join(' L ')}${close ? ' Z' : ''}`
export const seg = (a: V2, b: V2) => `M ${pt(a)} L ${pt(b)}`

/** A rounded rectangle lying on the ground (or at height z), sampled as a polygon. */
export function roundRect(x: number, y: number, w: number, d: number, r: number, z = 0): string {
  const pts: V2[] = []
  const corner = (cx: number, cy: number, a0: number) => {
    for (let i = 0; i <= 5; i++) {
      const a = a0 + (i * Math.PI) / 10
      pts.push(P(cx + r * Math.cos(a), cy + r * Math.sin(a), z))
    }
  }
  corner(x + r, y + r, Math.PI)
  corner(x + w - r, y + r, 1.5 * Math.PI)
  corner(x + w - r, y + d - r, 0)
  corner(x + r, y + d - r, 0.5 * Math.PI)
  return poly(pts)
}

/** A circle on the ground (projected ellipse). */
export function ring(cx: number, cy: number, r: number, z = 0, n = 40): string {
  const pts: V2[] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    pts.push(P(cx + r * Math.cos(a), cy + r * Math.sin(a), z))
  }
  return poly(pts)
}

/* --------------------------------- Boxes ---------------------------------- */
export interface Box {
  id: string
  number: number
  levels: number
  /** extrusion in px (screen) */
  hPx: number
  depth: number
  /** outline at ground level (drawn first, then lifted to become the roof) */
  outline: string
  parapet: string
  /** visible faces, collapsed (h = 0) → full height, same path structure for morphing */
  south: [string, string]
  east: [string, string]
  edges: [string, string]
  base: string
  floors: string
  winS: string
  winE: string
  winW: number
  /** extra facade detail (portal, entrance) */
  detail?: string
  /** roof centre at full height */
  top: V2
  /** a facade anchor helper: point on the south face at (fraction along x, z meters) */
  south0: { x0: number; x1: number; y: number }
}

function box(id: string, number: number, x: number, y: number, w: number, d: number, levels: number, hz: number): Box {
  const x0 = x
  const x1 = x + w
  const y0 = y
  const y1 = y + d
  const SW = (z: number) => P(x0, y1, z)
  const SE = (z: number) => P(x1, y1, z)
  const NE = (z: number) => P(x1, y0, z)
  const NW = (z: number) => P(x0, y0, z)
  const face = (a: (z: number) => V2, b: (z: number) => V2, h: number) => poly([a(0), b(0), b(h), a(h)])
  const edges = (h: number) => `${seg(SW(0), SW(h))} ${seg(SE(0), SE(h))} ${seg(NE(0), NE(h))}`
  const inset = 3.2
  const floors: string[] = []
  for (let l = 1; l < levels; l++) floors.push(`M ${pt(SW(l * LV))} L ${pt(SE(l * LV))} L ${pt(NE(l * LV))}`)
  const winS: string[] = []
  const winE: string[] = []
  for (let l = 0; l < levels; l++) {
    const z = l * LV + LV * 0.52
    winS.push(seg(P(x0 + 5, y1, z), P(x1 - 5, y1, z)))
    winE.push(seg(P(x1, y1 - 5, z), P(x1, y0 + 5, z)))
  }
  return {
    id,
    number,
    levels,
    hPx: hz * S,
    depth: depthOf(x + w / 2, y + d / 2),
    outline: poly([NW(0), NE(0), SE(0), SW(0)]),
    parapet: poly([P(x0 + inset, y0 + inset), P(x1 - inset, y0 + inset), P(x1 - inset, y1 - inset), P(x0 + inset, y1 - inset)]),
    south: [face(SW, SE, 0), face(SW, SE, hz)],
    east: [face(SE, NE, 0), face(SE, NE, hz)],
    edges: [edges(0), edges(hz)],
    base: `M ${pt(SW(0))} L ${pt(SE(0))} L ${pt(NE(0))}`,
    floors: floors.join(' '),
    winS: winS.join(' '),
    winE: winE.join(' '),
    winW: LV * S * 0.34,
    top: P(x + w / 2, y + d / 2, hz),
    south0: { x0, x1, y: y1 },
  }
}

export const BOXES: Box[] = BUILDINGS.map((b: Building) => {
  const bx = box(b.id, b.number, b.fp.x, b.fp.y, b.fp.w, b.fp.d, b.levels, b.levels * LV)
  if (b.arcade) {
    // ground-floor covered passage through the building (south face portal)
    const yS = b.fp.y + b.fp.d
    const h = LV * 0.82
    bx.detail = `M ${pt(P(b.arcade.x1, yS, 0))} L ${pt(P(b.arcade.x1, yS, h))} L ${pt(P(b.arcade.x2, yS, h))} L ${pt(P(b.arcade.x2, yS, 0))}`
  } else {
    // entrance on the south facade
    const yS = b.fp.y + b.fp.d
    if (b.entrance.y >= yS - 0.5) {
      const h = LV * 0.62
      bx.detail = `M ${pt(P(b.entrance.x - 6, yS, 0))} L ${pt(P(b.entrance.x - 6, yS, h))} L ${pt(P(b.entrance.x + 6, yS, h))} L ${pt(P(b.entrance.x + 6, yS, 0))}`
    }
  }
  return bx
})

/** Mosque: a low prayer hall, a dome and a minaret (concept). */
export const MOSQUE = (() => {
  const m = CAMPUS.mosque
  const hz = LV * 1.25
  const hall = box('mosque', 0, m.x, m.y, m.w, m.d, 1, hz)
  const c = { x: m.x + m.w / 2, y: m.y + m.d / 2 }
  const r = 17
  const baseRing = ring(c.x, c.y, r + 2, hz)
  // dome silhouette: half ellipse above the roof centre
  const ctr = P(c.x, c.y, hz)
  const rx = r * S
  const ry = r * S * 1.05
  const dome = `M ${n1(ctr[0] - rx)} ${n1(ctr[1])} A ${n1(rx)} ${n1(ry)} 0 0 1 ${n1(ctr[0] + rx)} ${n1(ctr[1])} Z`
  const finial = seg([ctr[0], ctr[1] - ry], [ctr[0], ctr[1] - ry - 6])
  // minaret at the north-east corner
  const mx = m.x + m.w - 4
  const my = m.y + 4
  const mh = LV * 4.4
  const minaret = box('minaret', 0, mx - 4, my - 4, 8, 8, 1, mh)
  return { hall, baseRing, dome, finial, minaret, hz, top: P(c.x, c.y, hz) }
})()

/* ------------------------------- Site lines ------------------------------- */
const { W, H } = CAMPUS
export const SITE = (() => {
  const lot = roundRect(4, 40, W - 8, H - 48, 16)
  const ringOuter = roundRect(16, 54, W - 32, H - 174, 20)
  const ringInner = roundRect(28, 66, W - 56, H - 198, 10)
  const spine = `${seg(P(CAMPUS.spineX - 12, 150), P(CAMPUS.spineX - 12, H - 8))} ${seg(P(CAMPUS.spineX + 12, 150), P(CAMPUS.spineX + 12, H - 8))}`
  const cross = [442, 270, 330]
    .map((yy) => `${seg(P(100, yy + 6), P(420, yy + 6))} ${seg(P(100, yy + 18), P(420, yy + 18))}`)
    .join(' ')
  const plaza = roundRect(CAMPUS.plaza.x, CAMPUS.plaza.y + 120, CAMPUS.plaza.w, 64, 12)
  const fountain = ring(CAMPUS.spineX, CAMPUS.plaza.y + 152, 12)
  const fountainIn = ring(CAMPUS.spineX, CAMPUS.plaza.y + 152, 5)
  const access = [W / 2 - 60, W / 2 + 60].map((x) => `${seg(P(x - 5, H - 126), P(x - 5, H - 8))} ${seg(P(x + 5, H - 126), P(x + 5, H - 8))}`).join(' ')
  const westRoad = `${seg(P(-60, 325), P(16, 325))} ${seg(P(-60, 335), P(16, 335))}`
  // King Abdulaziz Rd (official address) along the south edge
  const road = `${seg(P(-260, H + 2), P(W + 260, H + 2))} ${seg(P(-260, H + 30), P(W + 260, H + 30))}`
  const roadMedian = seg(P(-260, H + 16), P(W + 260, H + 16))
  const parking = CAMPUS.parking.map((p) => {
    const ticks: string[] = []
    for (let i = 0; i < p.stalls; i++) {
      const xx = p.x + 8 + (i * (p.w - 16)) / (p.stalls - 1)
      ticks.push(seg(P(xx, p.y + 5), P(xx, p.y + p.d * 0.34)), seg(P(xx, p.y + p.d * 0.66), P(xx, p.y + p.d - 5)))
    }
    return { outline: roundRect(p.x, p.y, p.w, p.d, 7), ticks: ticks.join(' '), c: P(p.x + p.w / 2, p.y + p.d / 2) }
  })
  const greens = CAMPUS.greens.map((g) => roundRect(g.x, g.y, g.w, g.d, 12))
  // deterministic trees inside the greens + palms along the spine
  const trees: V2[] = []
  let s = 7
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280
  void rnd
  for (let y = 176; y <= 724; y += 34) {
    if ((y > 262 && y < 296) || (y > 322 && y < 372) || (y > 436 && y < 470) || (y > 540 && y < 620)) continue
    trees.push(P(CAMPUS.spineX - 18, y), P(CAMPUS.spineX + 18, y))
  }
  // ground grid (site grid), every 40 m
  const grid: string[] = []
  for (let x = -280; x <= W + 280; x += 40) grid.push(seg(P(x, -200), P(x, H + 200)))
  for (let y = -200; y <= H + 200; y += 40) grid.push(seg(P(-280, y), P(W + 280, y)))
  // gates: two pillars + a gold bar
  const gates = CAMPUS.gates.map((g) => {
    const vertical = g.x < 30 // west gate runs north–south
    const a = vertical ? { x: g.x, y: g.y - 12 } : { x: g.x - 16, y: g.y }
    const b = vertical ? { x: g.x, y: g.y + 12 } : { x: g.x + 16, y: g.y }
    const hz = 9
    const pillar = (p: { x: number; y: number }) => seg(P(p.x, p.y, 0), P(p.x, p.y, hz))
    return {
      id: g.id,
      main: g.id === 'g1',
      pillars: `${pillar(a)} ${pillar(b)}`,
      bar: seg(P(a.x, a.y, hz), P(b.x, b.y, hz)),
      at: P(g.x, g.y, hz),
    }
  })
  // north arrow
  const nBase = P(W - 30, 66)
  const nTip = P(W - 30, 66 - 40)
  const len = Math.hypot(nTip[0] - nBase[0], nTip[1] - nBase[1])
  const north = { dx: (nTip[0] - nBase[0]) / len, dy: (nTip[1] - nBase[1]) / len }
  return { lot, ringOuter, ringInner, spine, cross, plaza, fountain, fountainIn, access, westRoad, road, roadMedian, parking, greens, trees, grid: grid.join(' '), gates, north }
})()

/* ---------------------------- Room identifiers ---------------------------- */
export interface TagSpec {
  code: string
  /** anchor on the facade (at the room's floor) */
  at: V2
  /** label centre (in front of the building, below its base line) */
  label: V2
  building: number
}

/** Classroom identifiers that drop in front of their buildings (concept codes). */
export function tag(code: string, dx = 0, gap = 17): TagSpec {
  const r = roomByCode(code)!
  const b = BUILDINGS.find((x) => x.number === r.building)!
  // map the room's slot on the 360-unit floor plan to a point along the south facade
  const f = Math.min(0.9, Math.max(0.1, (r.x + r.w / 2) / 360))
  const x = b.fp.x + f * b.fp.w
  const y = b.fp.y + b.fp.d
  const at = P(x, y, (r.level + 0.5) * LV)
  const base = P(x, y, 0)
  return { code, at, label: [base[0] + dx, base[1] + gap], building: b.number }
}

/* ------------------------------ Content bounds ----------------------------- */
/** Bounds of the buildings (+ badge headroom), the mosque and the main gate, in px.
 *  The site lot, roads and parking are allowed to bleed off the screen edges. */
export const BOUNDS = (() => {
  const pts: V2[] = []
  const add = (x: number, y: number, w: number, d: number, hz: number) =>
    [[x, y], [x + w, y], [x + w, y + d], [x, y + d]].forEach(([px, py]) => pts.push(P(px, py, 0), P(px, py, hz)))
  BUILDINGS.forEach((b) => add(b.fp.x, b.fp.y, b.fp.w, b.fp.d, b.levels * LV + 30))
  const m = CAMPUS.mosque
  add(m.x, m.y, m.w, m.d, LV * 4.4)
  pts.push(P(CAMPUS.gates[0].x, CAMPUS.gates[0].y))
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
})()
