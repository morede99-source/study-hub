/* ============================================================================
   Map feature helpers: geometry, walking instructions, schedule context.
   All campus geometry is CONCEPTUAL (see data/campus.ts).
   ========================================================================== */
import { BUILDINGS, CAMPUS, PLACES, PLAN, PLAN_M_PER_UNIT, buildingByNumber, directionsTo, directionsToBuilding, levelName, type Building, type Directions, type Place, type Pt, type Room } from '@/data/campus'
import { SCHEDULE, WEEKDAYS_AR, studyDay, upcomingExams, type ClassSession, type ExamInfo } from '@/data/student'
import { fmtTime, fmtWeekday, startOfDay } from '@/lib/time'
import { plural } from '@/lib/arabic'

export type StepIcon = Directions['steps'][number]['icon']

export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)
export const plen = (pts: Pt[]) => pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0)

/** Point (and heading in degrees, 0 = north, clockwise) at fraction t of a polyline. */
export function pointAt(pts: Pt[], t: number): Pt & { angle: number } {
  if (pts.length === 0) return { x: 0, y: 0, angle: 0 }
  if (pts.length === 1) return { ...pts[0], angle: 0 }
  const total = plen(pts)
  let d = Math.max(0, Math.min(1, t)) * total
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const L = dist(a, b)
    if (d <= L || i === pts.length - 1) {
      const f = L ? Math.min(1, d / L) : 0
      const angle = (Math.atan2(b.x - a.x, -(b.y - a.y)) * 180) / Math.PI
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, angle }
    }
    d -= L
  }
  const a = pts[pts.length - 2]
  const b = pts[pts.length - 1]
  return { ...b, angle: (Math.atan2(b.x - a.x, -(b.y - a.y)) * 180) / Math.PI }
}

/** Sub-polyline from t0 to t1 (fractions of length). */
export function slicePath(pts: Pt[], t0: number, t1: number): Pt[] {
  if (pts.length < 2) return pts
  const total = plen(pts)
  const d0 = t0 * total
  const d1 = t1 * total
  const out: Pt[] = [pointAt(pts, t0)]
  let acc = 0
  for (let i = 1; i < pts.length; i++) {
    acc += dist(pts[i - 1], pts[i])
    if (acc > d0 && acc < d1) out.push(pts[i])
  }
  out.push(pointAt(pts, t1))
  return out.map(({ x, y }) => ({ x, y }))
}

/** Rounded figure for spoken turn-by-turn instructions («لمسافة 110 م»). */
export const roundM = (m: number) => (m < 20 ? Math.max(1, Math.round(m)) : Math.round(m / 5) * 5)
/** Distance label. Not rounded to 5 m, so a room's distance reads exactly like
 *  directionsTo(code).totalMeters everywhere in the app (search, assistant…). */
export const fmtMeters = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)} كم` : `${Math.max(1, Math.round(m))} م`)
export const walkMin = (m: number) => Math.max(1, Math.round(m / 75))
/** Canonical origin of every demo route (CAMPUS.youAreHere). */
export const ROUTE_ORIGIN = `من ${CAMPUS.youAreHere.label}`

/** Unit word placed under / after a figure: «دقيقة / دقائق», «متر / أمتار / متراً». */
export const minutesWord = (n: number) => (n % 100 >= 3 && n % 100 <= 10 ? 'دقائق' : 'دقيقة')
export const metersWord = (n: number) => (n % 100 >= 3 && n % 100 <= 10 ? 'أمتار' : n >= 11 ? 'متراً' : 'متر')
export const floorsLabel = (n: number) => plural(n, ['دور واحد', 'دوران', 'أدوار', 'دوراً'])
export const seatsLabel = (n: number) => plural(n, ['مقعد واحد', 'مقعدان', 'مقاعد', 'مقعداً'])

/* --------------------------- Building provenance -------------------------- */
/**
 * Only buildings 1–3 have an officially confirmed number (signs on the façades
 * in official photos; 2 and 3 also on the college pages). Everything else is a
 * conceptual number. AMS is «4» on its college page but «5» on its department
 * pages and façade sign, so it is explicitly marked as a conflict.
 */
export function numberProvenance(b: Building): { official: boolean; note: string } {
  switch (b.number) {
    case 1:
      return { official: true, note: 'الرقم 1 ظاهر على لوحة مبنى الإدارة في صورة رسمية من bpc.edu.sa.' }
    case 2:
      return { official: true, note: 'الرقم 2 مذكور في صفحات الكلية وظاهر على لوحة المبنى في الصور الرسمية.' }
    case 3:
      return { official: true, note: 'الرقم 3 مذكور في صفحات الكلية وظاهر على لوحة المبنى في الصور الرسمية.' }
    case 4:
      return { official: false, note: 'رقم تصوري: المصادر الرسمية متعارضة؛ صفحة الكلية تذكر «مبنى رقم 4»، بينما تذكر صفحات أقسامها ولوحة المبنى الرقم 5.' }
    case 5:
      return { official: false, note: 'رقم تصوري: صفحات الكلية تذكر «مبنى رقم 5»، لكن صفحات أقسام العلوم الطبية التطبيقية تذكر الرقم نفسه؛ بانتظار تأكيد رسمي.' }
    default:
      return { official: false, note: 'رقم المبنى وموقعه تصوريان لأغراض العرض.' }
  }
}
/** College / central-library names are published on bpc.edu.sa. */
export const nameIsOfficial = (b: Building) => b.kind === 'college' || b.id === 'b6'

/* ------------------------------ Campus routes ----------------------------- */
const MOSQUE_DOOR: Pt = { x: CAMPUS.mosque.x, y: CAMPUS.mosque.y + CAMPUS.mosque.d / 2 }

/** Walking path to the mosque (not a building in the model). */
export function mosquePath(from: Pt = CAMPUS.youAreHere): Pt[] {
  return [from, { x: CAMPUS.spineX, y: from.y }, { x: CAMPUS.spineX, y: 612 }, { x: 382, y: 612 }, { x: 382, y: MOSQUE_DOOR.y }, MOSQUE_DOOR].filter((p, i, a) => i === 0 || dist(p, a[i - 1]) > 0.5)
}

export function routeToBuilding(b: Building) {
  return directionsToBuilding(b)
}

export function routeToMosque() {
  const campus = mosquePath()
  const meters = Math.round(plen(campus))
  return { campus, meters, minutes: walkMin(meters) }
}

/* --------------------------- Walking instructions ------------------------- */
export interface WalkStep {
  icon: StepIcon
  text: string
  meters: number
  /** fraction range of the whole path covered by this step */
  t0: number
  t1: number
}

const DIR_AR = (dx: number, dy: number) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'شرقاً' : 'غرباً') : dy < 0 ? 'شمالاً' : 'جنوباً')

/** Turn-by-turn instructions for an orthogonal campus path. Last step = arrival. */
export function walkSteps(path: Pt[], destination: string, opts: { startLabel?: string; arrival?: string } = {}): WalkStep[] {
  const start = opts.startLabel ?? CAMPUS.youAreHere.label
  const total = plen(path) || 1
  const segs: { a: Pt; b: Pt; L: number; t0: number; t1: number }[] = []
  let acc = 0
  for (let i = 1; i < path.length; i++) {
    const L = dist(path[i - 1], path[i])
    segs.push({ a: path[i - 1], b: path[i], L, t0: acc / total, t1: (acc + L) / total })
    acc += L
  }
  // merge a tiny last leg (facade set-back) into the arrival step
  const tail = segs.length > 1 && segs[segs.length - 1].L < 16 ? segs.pop()! : null
  const steps: WalkStep[] = []
  segs.forEach((s, i) => {
    const dx = s.b.x - s.a.x
    const dy = s.b.y - s.a.y
    const onSpine = Math.abs(s.a.x - CAMPUS.spineX) < 1 && Math.abs(s.b.x - CAMPUS.spineX) < 1
    const next = segs[i + 1]
    const towardSpine = next && Math.abs(s.b.x - CAMPUS.spineX) < 1 && !onSpine
    const m = roundM(s.L)
    if (i === 0) {
      steps.push({ icon: 'walk', text: `من ${start} اتجه ${DIR_AR(dx, dy)}${towardSpine ? ' نحو الممشى الرئيسي' : ''} لمسافة ${m}\u00a0م.`, meters: s.L, t0: s.t0, t1: s.t1 })
    } else {
      const p = segs[i - 1]
      const cross = (p.b.x - p.a.x) * dy - (p.b.y - p.a.y) * dx
      const right = cross > 0
      const where = onSpine ? 'وسر على الممشى الرئيسي' : `واتجه ${DIR_AR(dx, dy)}`
      steps.push({ icon: right ? 'turn-right' : 'turn-left', text: `انعطف ${right ? 'يميناً' : 'يساراً'} ${where} لمسافة ${m}\u00a0م.`, meters: s.L, t0: s.t0, t1: s.t1 })
    }
  })
  let side = ''
  if (tail && segs.length) {
    const p = segs[segs.length - 1]
    const cross = (p.b.x - p.a.x) * (tail.b.y - tail.a.y) - (p.b.y - p.a.y) * (tail.b.x - tail.a.x)
    side = cross > 0 ? ' على يمينك' : ' على يسارك'
  }
  steps.push({ icon: 'pin', text: opts.arrival ?? `${destination}${side}.`, meters: tail?.L ?? 0, t0: tail?.t0 ?? 1, t1: 1 })
  return steps
}

/**
 * The one step list for a room: turn-by-turn campus legs (as in the live
 * navigation) followed by the indoor steps of directionsTo(). Used by the room
 * screen, the map's route card and the navigation, so all show the same steps.
 */
export function roomRouteSteps(d: Directions): { icon: StepIcon; text: string }[] {
  const ws = walkSteps(d.campus, '')
  ws.pop() // arrival at the entrance is the indoor «ادخل من المدخل…» step
  return [...ws.map(({ icon, text }) => ({ icon, text })), ...d.steps.slice(1)]
}

/* ------------------------------ Buildings -------------------------------- */
/** Approximate walking distance between two buildings (orthogonal paths). */
export function buildingDistance(a: Building, b: Building) {
  const m = Math.abs(a.entrance.x - b.entrance.x) + Math.abs(a.entrance.y - b.entrance.y)
  return Math.max(20, Math.round(m / 10) * 10)
}
export function nearbyBuildings(b: Building, n = 3) {
  return BUILDINGS.filter((x) => x.id !== b.id)
    .map((x) => ({ b: x, m: buildingDistance(b, x) }))
    .sort((p, q) => p.m - q.m)
    .slice(0, n)
}

export const placesIn = (b: Building) => PLACES.filter((p) => p.building === b.number)

export function floorSummary(b: Building, level: number) {
  const f = b.floors.find((x) => x.level === level)
  if (!f) return ''
  const count = (k: Room['kind'][]) => f.rooms.filter((r) => k.includes(r.kind)).length
  const parts: string[] = []
  const lec = count(['lecture'])
  const lab = count(['lab'])
  const off = count(['office'])
  const srv = count(['service', 'hall', 'clinic', 'cafe', 'prayer', 'study', 'library'])
  if (lec) parts.push(plural(lec, ['قاعة', 'قاعتان', 'قاعات', 'قاعة']))
  if (lab) parts.push(plural(lab, ['معمل', 'معملان', 'معامل', 'معملاً']))
  if (off) parts.push(plural(off, ['مكتب', 'مكتبان', 'مكاتب', 'مكتباً']))
  if (srv) parts.push(plural(srv, ['مرفق خدمي', 'مرفقان خدميان', 'مرافق خدمية', 'مرفقاً خدمياً']))
  return parts.join(' · ')
}

/** Named offices/departments on a floor (for floor rows). */
export function floorHighlights(b: Building, level: number, max = 2) {
  const f = b.floors.find((x) => x.level === level)
  if (!f) return []
  const seen = new Set<string>()
  return f.rooms
    .filter((r) => r.kind !== 'lecture' && !/مكاتب|قاعة محاضرات|غرفة/.test(r.name))
    .filter((r) => (seen.has(r.name) ? false : (seen.add(r.name), true)))
    .slice(0, max)
    .map((r) => r.name)
}

/* ------------------------------ Departments ------------------------------ */
/** Ids that have a department page in Services. */
export const DEPARTMENT_IDS = new Set(['admissions', 'registration', 'finance', 'student-affairs', 'exams-unit', 'it-support', 'elearning', 'library', 'advising-eit', 'complaints', 'career', 'quality', 'community', 'research', 'reception', 'clinic'])

/* ------------------------------ Room context ----------------------------- */
const nb = (s: string) => s.replace(/ /g, '\u00a0')

export type RoomContext =
  | { kind: 'exam'; exam: ExamInfo; today: boolean; title: string; detail: string }
  | { kind: 'class'; session: ClassSession; title: string; detail: string }

export function roomContext(code: string, now = new Date()): RoomContext | null {
  const exam = upcomingExams().find((e) => e.room === code && e.start.getTime() > now.getTime() - 2 * 3600e3)
  if (exam) {
    const today = startOfDay(exam.start).getTime() === startOfDay(now).getTime()
    return {
      kind: 'exam',
      exam,
      today,
      title: today ? `اختبارك اليوم هنا — ${exam.title} ${nb(fmtTime(exam.start))}` : `اختبار ${exam.title} هنا — ${fmtWeekday(exam.start)} ${nb(fmtTime(exam.start))}`,
      detail: `${exam.type} · ${exam.code} · المقعد ${exam.seat}`,
    }
  }
  const sessions = SCHEDULE.filter((s) => s.room === code)
  if (sessions.length) {
    const { weekday } = studyDay(now)
    const sorted = [...sessions].sort((a, b) => ((a.day - weekday + 7) % 7) - ((b.day - weekday + 7) % 7) || a.start[0] - b.start[0])
    const s = sorted[0]
    const days = [...new Set(sessions.map((x) => WEEKDAYS_AR[x.day]))].join(' و')
    const t = new Date()
    t.setHours(s.start[0], s.start[1], 0, 0)
    const isToday = s.day === weekday
    return {
      kind: 'class',
      session: s,
      title: `${isToday ? 'محاضرتك اليوم هنا' : 'محاضرتك هنا'} — ${s.title} ${nb(fmtTime(t))}`,
      detail: `${s.code} · ${days}`,
    }
  }
  return null
}

/* ------------------------- Same-floor facilities ------------------------- */
export interface NearbyItem {
  id: string
  kind: 'wc' | 'elevator' | 'stairs' | 'lounge' | 'lobby' | 'prayer' | 'cafe' | 'study' | 'exit' | 'clinic' | 'library'
  title: string
  subtitle: string
  meters: number
  code?: string
}

export function sameFloorFacilities(room: Room): NearbyItem[] {
  const b = buildingByNumber(room.building)!
  const f = b.floors.find((x) => x.level === room.level)!
  const along = (x: number) => Math.round((Math.abs(room.door.x - x) + 14) * PLAN_M_PER_UNIT)
  const coreX = PLAN.coreX1 + 30
  const items: NearbyItem[] = [
    { id: 'wc', kind: 'wc', title: 'دورات المياه', subtitle: 'في القلب الخدمي مقابل الدرج', meters: along(PLAN.wc.x + 12) },
    { id: 'elevator', kind: 'elevator', title: 'المصعد', subtitle: 'يخدم جميع الأدوار', meters: along(PLAN.elevatorExit.x) },
    { id: 'stairs', kind: 'stairs', title: 'الدرج الرئيسي', subtitle: 'بجوار المصعد', meters: along(PLAN.coreExit.x) },
  ]
  items.push(
    room.level === 0
      ? { id: 'lobby', kind: 'lobby', title: 'البهو والمدخل الرئيسي', subtitle: 'الاستقبال ومنطقة الانتظار', meters: along(coreX) + 6 }
      : { id: 'lounge', kind: 'lounge', title: 'منطقة الجلوس والمذاكرة', subtitle: f.centerSouth, meters: along(coreX) + 4 },
  )
  const exitX = room.door.x < coreX ? PLAN.wall : PLAN.W - PLAN.wall
  items.push({ id: 'exit', kind: 'exit', title: 'مخرج الطوارئ', subtitle: room.door.x < coreX ? 'نهاية الممر — الجهة الغربية' : 'نهاية الممر — الجهة الشرقية', meters: Math.round((Math.abs(room.door.x - exitX) + 4) * PLAN_M_PER_UNIT) })
  for (const r of f.rooms) {
    if (r.code === room.code) continue
    const k = r.kind === 'prayer' ? 'prayer' : r.kind === 'cafe' ? 'cafe' : r.kind === 'study' ? 'study' : r.kind === 'clinic' && room.building !== 8 ? 'clinic' : r.kind === 'library' ? 'library' : null
    if (!k) continue
    if (items.some((it) => it.kind === k)) continue
    items.push({ id: r.code, kind: k, title: r.name, subtitle: `${r.code} · على نفس الدور`, meters: Math.round((Math.abs(room.door.x - r.door.x) + (r.row === room.row ? 0 : 28)) * PLAN_M_PER_UNIT) + 2, code: r.code })
  }
  return items.sort((a, b) => a.meters - b.meters)
}

/* ------------------------------ Code anatomy ----------------------------- */
export function codeParts(room: Room) {
  return [
    { digit: String(room.building), label: 'المبنى', value: `مبنى ${room.building}` },
    { digit: String(room.level), label: 'الدور', value: levelName(room.level) },
    { digit: String(room.n).padStart(2, '0'), label: 'رقم القاعة', value: `رقم ${room.n}` },
  ]
}

/** Room codes near an invalid code (for helpful suggestions). */
export function suggestionsFor(code: string): string[] {
  const out: string[] = []
  const b = buildingByNumber(Number(code[0]))
  if (b) {
    const lvl = Number(code[1])
    const f = b.floors.find((x) => x.level === lvl) ?? b.floors[0]
    const n = Math.min(12, Math.max(1, Number(code.slice(2)) || 1))
    out.push(f.rooms[n - 1].code)
    if (f.rooms[0].code !== out[0]) out.push(f.rooms[0].code)
  }
  for (const c of ['2111', '1005', '6001']) if (!out.includes(c)) out.push(c)
  return out.slice(0, 3)
}

/* ------------------------------ Places ----------------------------------- */
export function placeRoute(p: Place) {
  if (p.building === 0) return routeToMosque()
  if (p.room) {
    const d = directionsTo(p.room)
    if (d) return { campus: d.campus, meters: d.totalMeters, minutes: d.minutes }
  }
  return routeToBuilding(buildingByNumber(p.building)!)
}

export const shareText = (what: string) => `تم نسخ رابط الموقع: ${what} (محاكاة)`
