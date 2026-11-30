/* ============================================================================
   Academic feature — data layer.
   OFFICIAL facts are transcribed from bpc.edu.sa research notes (each block
   cites its source). The demo student's progress, attendance, schedule and
   the current-semester calendar are ILLUSTRATIVE DEMO DATA.
   ========================================================================== */
import {
  CORE_LEVELS,
  OPTION_A,
  OPTION_B,
  ELECTIVES,
  PROGRAM,
  PLAN_SOURCE,
  CURRENT_LEVEL,
  SEMESTER_AR,
  YEAR_AR,
  courseByCode,
  studentPlan,
  progress,
  type PlanCourse,
  type PlanLevel,
  type StudentCourse,
  type CourseStatus,
} from '@/data/studyplan'
import { SCHEDULE, type ClassSession } from '@/data/student'
import type { ToneName } from '@/ui'

export { PROGRAM, PLAN_SOURCE, ELECTIVES, CURRENT_LEVEL }
export type { StudentCourse, CourseStatus, PlanCourse }

/* ------------------------------ Official sources -------------------------- */
export const SRC = {
  plan: { short: 'منهج برنامج هندسة الحاسب', url: PLAN_SOURCE.url },
  majors: { short: 'التخصصات المتاحة 1448هـ', url: 'https://www.bpc.edu.sa/images/academia/centers/admission/admission_department/2-AvailablemajorsLatest_ar.pdf' },
  bylaws: { short: 'لائحة الدراسة والاختبارات', url: 'https://www.bpc.edu.sa/images/academia/centers/admission/admission_department/7-StudyExaminationBylaws_ar.pdf' },
  calendar: { short: 'التقويم الأكاديمي 1447/1448', url: 'https://www.bpc.edu.sa/images/academia/centers/admission/admission_department/4-AcademicCalendar_ar.pdf' },
  ceAr: { short: 'صفحة برنامج هندسة الحاسب', url: 'https://www.bpc.edu.sa/ar/colleges_arabic/eitcollege_arabic/eit_ar_ce' },
}

/* ============================== Categories ================================ */
/** Official course categories (Tables 1–9 of the CE curriculum PDF). */
export type CatId = 'inst' | 'college' | 'computing' | 'core' | 'elective'
export const CATS: { id: CatId; en: string; ar: string; short: string; tone: ToneName; color: string }[] = [
  { id: 'inst', en: 'Buraydah Private Colleges Core Courses', ar: 'متطلبات الكليات', short: 'متطلبات الكليات', tone: 'gold', color: 'var(--gold-bright)' },
  { id: 'college', en: 'College of Engineering and Information Technology Core Courses', ar: 'متطلبات كلية الهندسة وتقنية المعلومات', short: 'متطلبات الكلية', tone: 'teal', color: 'var(--teal)' },
  { id: 'computing', en: 'Computer Programs Core Courses', ar: 'متطلبات برامج الحاسب', short: 'برامج الحاسب', tone: 'indigo', color: 'var(--indigo)' },
  { id: 'core', en: 'Computer Engineering Program Core Courses', ar: 'متطلبات برنامج هندسة الحاسب الإجبارية', short: 'إجباري هندسة الحاسب', tone: 'blue', color: 'var(--tint)' },
  { id: 'elective', en: 'Computer Engineering Program Elective Courses', ar: 'مقررات اختيارية في هندسة الحاسب', short: 'اختياري', tone: 'slate', color: 'var(--slate)' },
]
export const catById = (id: CatId) => CATS.find((c) => c.id === id)!

const CAT_CODES: Record<Exclude<CatId, 'elective'>, string[]> = {
  // Table 2
  inst: ['ARB101', 'ARB103', 'IC101', 'IC102', 'IC103', 'IC104'],
  // Table 3
  college: ['ENG101', 'PSYCH101', 'STAT100', 'PHYS110', 'CSC105', 'ENG102', 'MATH105', 'PHYS115', 'CSC111', 'ENG103'],
  // Table 5
  computing: ['CS181', 'MATH106', 'MATH107', 'STAT325', 'COE390', 'COE223', 'COE351', 'EE301', 'COE352', 'PHYS116', 'COE121', 'COE122', 'IT131', 'CS182', 'CS211', 'CS214', 'MATH208', 'CS222', 'CS383'],
  // Table 6 (+ training options group, Tables 7–8)
  core: ['EE201', 'EE204', 'EE312', 'EE313', 'COE231', 'COE224', 'EE302', 'COE332', 'COE333', 'COE325', 'COE326', 'COE434', 'COE435', 'COE415', 'MATH212', 'COE391', 'COE498', 'COE499', 'COE494', 'COE495', 'COE496'],
}
const ELECTIVE_CODES = new Set(ELECTIVES.map((e) => e.code))

/** Category of a plan course or slot. Option (A) «COE Optional (IV)–(VI)» count in the training group (Table 7). */
export function categoryOf(c: { code: string; name_en: string; slotName?: string }, slotEn?: string): CatId {
  const code = c.code.toUpperCase()
  for (const k of Object.keys(CAT_CODES) as (keyof typeof CAT_CODES)[]) if (CAT_CODES[k].includes(code)) return k
  const en = slotEn ?? c.name_en
  if (/Optional \((IV|V|VI)\)/.test(en) && !ELECTIVE_CODES.has(code)) return 'core'
  return 'elective'
}

/* ======================== Prerequisites & unlocks ========================= */
/** «CS111» is printed in the source for COE231; the plan's course is CSC111. */
const ALIAS: Record<string, string> = { CS111: 'CSC111' }
export const resolveCode = (code: string) => ALIAS[code] ?? code

export function reqNote(r: string): string {
  if (/advisor/i.test(r)) return 'موافقة المرشد الأكاديمي'
  const m = r.match(/(\d+)\s*C\.?H/i)
  if (m) return `إتمام ${m[1]} ساعة معتمدة`
  return r
}
export function splitReqs(c: PlanCourse) {
  const courses: string[] = []
  const notes: string[] = []
  for (const r of c.prereqs ?? []) {
    const code = resolveCode(r)
    if (courseByCode(code)) courses.push(code)
    else notes.push(reqNote(r))
  }
  return { courses, notes, coreqs: (c.coreqs ?? []).filter((x) => courseByCode(x)) }
}

const ALL_PLAN_COURSES: PlanCourse[] = [...CORE_LEVELS, ...OPTION_A, ...OPTION_B].flatMap((l) => l.courses).filter((c) => !/xxx$/i.test(c.code))
/** Courses that list `code` as a prerequisite. */
export function unlocksOf(code: string): string[] {
  const out = new Set<string>()
  for (const c of ALL_PLAN_COURSES) if ((c.prereqs ?? []).map(resolveCode).includes(code)) out.add(c.code)
  return [...out]
}
/** Prerequisite ancestors grouped by depth (1 = direct). */
export function ancestorsOf(code: string): string[][] {
  const levels: string[][] = []
  const seen = new Set<string>([code])
  let frontier = [code]
  while (frontier.length) {
    const next: string[] = []
    for (const f of frontier) {
      const c = courseByCode(f)
      if (!c) continue
      for (const p of splitReqs(c).courses) if (!seen.has(p)) (seen.add(p), next.push(p))
    }
    if (next.length) levels.push(next)
    frontier = next
  }
  return levels
}
export function descendantsOf(code: string): string[] {
  const seen = new Set<string>()
  const stack = [code]
  while (stack.length) {
    const c = stack.pop()!
    for (const u of unlocksOf(c)) if (!seen.has(u)) (seen.add(u), stack.push(u))
  }
  return [...seen]
}

/* ============================ Semester model ============================== */
export type TrainingOption = 'A' | 'B'
export interface PlanSemester {
  key: string // "s1" … "s10", "sum"
  level: number
  term: 'regular' | 'summer'
  year: number // 1..5
  label: string // الفصل الأول / الفصل الصيفي
  short: string // pill label
  credits: number
  status: CourseStatus
  courses: (StudentCourse & { key: string; cat: CatId; slotEn?: string })[]
}

const OPTION_SLOT_AR: Record<string, string> = {
  'COE Optional (II)': 'مقرر اختياري في هندسة الحاسب',
  'COE Optional (III)': 'مقرر اختياري في هندسة الحاسب',
  'Free Hours (II)': 'ساعات حرة',
}

function levelsFor(option: TrainingOption): PlanLevel[] {
  return [...CORE_LEVELS, ...(option === 'A' ? OPTION_A : OPTION_B)]
}

const PLAN_CACHE: Partial<Record<TrainingOption, PlanSemester[]>> = {}
/** The official plan for the chosen 5th-year option, annotated with the demo student's status. */
export function planSemesters(option: TrainingOption): PlanSemester[] {
  return (PLAN_CACHE[option] ??= buildPlan(option))
}
function buildPlan(option: TrainingOption): PlanSemester[] {
  const annotated = studentPlan() // levels 1–8 + option A, with demo status/grades
  const raw = levelsFor(option)
  return raw.map((l, li) => {
    const isSummer = l.term === 'summer'
    const fromStudent = !l.option ? annotated[li] : undefined
    const courses = l.courses.map((c, ci) => {
      const sc: StudentCourse = fromStudent ? fromStudent.courses[ci] : { ...c, level: l.level, status: 'remaining' }
      const slotEn = /xxx$/i.test(c.code) || sc.slotName ? c.name_en : undefined
      const name_ar = sc.name_ar && sc.name_ar !== '–' ? sc.name_ar : OPTION_SLOT_AR[c.name_en] ?? ''
      return { ...sc, name_ar, key: `${l.level}${isSummer ? 's' : ''}-${ci}`, cat: categoryOf(sc, slotEn), slotEn }
    })
    const statuses = courses.map((c) => c.status)
    const status: CourseStatus = statuses.every((s) => s === 'completed') ? 'completed' : statuses.some((s) => s === 'in-progress') ? 'in-progress' : 'remaining'
    return {
      key: isSummer ? 'sum' : `s${l.level}`,
      level: l.level,
      term: isSummer ? 'summer' : 'regular',
      year: l.year ?? Math.ceil(l.level / 2),
      label: isSummer ? 'الفصل الصيفي' : SEMESTER_AR[l.level - 1],
      short: isSummer ? 'صيفي' : String(l.level),
      credits: courses.reduce((s, c) => s + c.credits, 0),
      status,
      courses,
    }
  })
}
export const yearLabel = (y: number) => YEAR_AR[y - 1] ?? `السنة ${y}`

/** Find a course in the plan (for status / grade / semester), across both options. */
export function planEntry(code: string) {
  const c = code.toUpperCase()
  for (const opt of ['A', 'B'] as TrainingOption[]) {
    for (const s of planSemesters(opt)) {
      const hit = s.courses.find((x) => x.code === c)
      if (hit) return { course: hit, semester: s, option: opt }
    }
  }
  return null
}
export function statusOf(code: string): CourseStatus | 'elective' | undefined {
  const e = planEntry(code)
  if (e) return e.course.status
  if (ELECTIVE_CODES.has(code)) return 'elective'
  return undefined
}
export const isElective = (code: string) => ELECTIVE_CODES.has(code)

/** Completed / in-progress credits per official category (demo progress). */
export function categoryProgress() {
  const sems = planSemesters('A')
  return CATS.map((cat) => {
    const official = PROGRAM.categories.find((c) => c.category_en === cat.en)!
    const cs = sems.flatMap((s) => s.courses).filter((c) => c.cat === cat.id)
    const done = cs.filter((c) => c.status === 'completed').reduce((s, c) => s + c.credits, 0)
    const now = cs.filter((c) => c.status === 'in-progress').reduce((s, c) => s + c.credits, 0)
    return { ...cat, total: official.credits, pct: official.percentage, done, now }
  })
}

/* ================================ Grades ================================== */
/** Official grade scale (Appendix 1 of the bylaws), 5-point weights. */
export const GRADE_SCALE: Record<string, { ar: string; range: string; points: number }> = {
  'A+': { ar: 'ممتاز مرتفع', range: '95 – 100', points: 5 },
  A: { ar: 'ممتاز', range: '90 – أقل من 95', points: 4.75 },
  'B+': { ar: 'جيد جداً مرتفع', range: '85 – أقل من 90', points: 4.5 },
  B: { ar: 'جيد جداً', range: '80 – أقل من 85', points: 4 },
  'C+': { ar: 'جيد مرتفع', range: '75 – أقل من 80', points: 3.5 },
  C: { ar: 'جيد', range: '70 – أقل من 75', points: 3 },
  'D+': { ar: 'مقبول مرتفع', range: '65 – أقل من 70', points: 2.5 },
  D: { ar: 'مقبول', range: '60 – أقل من 65', points: 2 },
  F: { ar: 'راسب', range: 'أقل من 60', points: 1 },
}
/** Official general rating (executive rule, Art. 37) on the 5-point scale. */
export function standing(gpa: number) {
  if (gpa >= 4.5) return 'ممتاز'
  if (gpa >= 3.75) return 'جيد جداً'
  if (gpa >= 2.75) return 'جيد'
  if (gpa >= 2) return 'مقبول'
  return 'دون الحد الأدنى'
}
/** Honours bands (Art. 39). */
export function honours(gpa: number) {
  if (gpa >= 4.75) return 'مرتبة الشرف الأولى'
  if (gpa >= 4.25) return 'مرتبة الشرف الثانية'
  return null
}

export const PROGRESS = progress()

/* ============================== Attendance ================================ */
/** Official minimum attendance (executive rule for Art. 14). */
export const MIN_ATT = 0.75
/** The college council may lift the bar with an accepted excuse if attendance ≥ 50% (rule for Art. 15). */
export const LIFT_ATT = 0.5
export const ATT_RULE =
  'يحرم من دخول الاختبار النهائي إذا قلت نسبة حضوره عن (75%) من غير عذر من إجمالي مجموع ساعات الاتصال لجميع أنشطة المقرر، ويعد الطالب الذي حرم من دخول الاختبار بسبب الغياب راسباً في المقرر الدراسي، ويرصد له تقدير «ح» أو (DN).'
export const ATT_LIFT_RULE = 'يجوز لمجلس الكلية (التي تقدم المقرر) أو من يفوضه رفع الحرمان والسماح للطالب بدخول الاختبار النهائي شريطة أن يقدم الطالب عذراً يقبله مجلس الكلية، على ألا تقل نسبة الحضور عن (50%).'
/** App-level caution threshold — a prototype suggestion, NOT an official rule. */
export const CAUTION_ATT = 0.85

export interface AbsenceRecord {
  /** week index from the start of the semester (0 = first week) and which weekly session */
  week: number
  session: number
  excused: boolean
  note?: string
}
export interface CourseAttendance {
  code: string
  held: number // sessions held so far (demo)
  absent: number
  planned: number // sessions in the whole semester (demo)
  log: AbsenceRecord[]
}
const A = (week: number, session: number, excused = false, note?: string): AbsenceRecord => ({ week, session, excused, note })
/** Demo attendance — rates match the exams feature (92/88/81/95/86/100/90 %). */
export const ATTENDANCE: CourseAttendance[] = [
  { code: 'COE351', held: 25, absent: 2, planned: 30, log: [A(3, 0, true, 'عذر طبي مقبول'), A(8, 1)] },
  { code: 'COE455', held: 25, absent: 3, planned: 30, log: [A(2, 0), A(5, 1), A(11, 0, true, 'مشاركة في نشاط طلابي')] },
  { code: 'COE325', held: 26, absent: 5, planned: 30, log: [A(1, 0), A(3, 1), A(6, 0, true, 'عذر طبي مقبول'), A(9, 1), A(12, 0)] },
  { code: 'CS383', held: 20, absent: 1, planned: 30, log: [A(4, 1)] },
  { code: 'IC103', held: 22, absent: 3, planned: 30, log: [A(2, 0), A(7, 1), A(11, 0, true, 'ظرف عائلي')] },
  { code: 'COE352', held: 12, absent: 0, planned: 15, log: [] },
  { code: 'COE326', held: 10, absent: 1, planned: 15, log: [A(8, 0)] },
]
/** Date of a logged absence, derived from the course's weekly sessions (always a real class day). */
export function absenceDate(code: string, r: AbsenceRecord) {
  const ss = sessionsOf(code).sort((a, b) => a.day - b.day)
  const s = ss[r.session % Math.max(1, ss.length)]
  const d = new Date(SEMESTER_SPAN.start)
  d.setDate(d.getDate() + r.week * 7 + (s?.day ?? 0))
  // never log an absence on a holiday (e.g. National Day): use the same session the following week
  const holidays = currentCalendar().filter((e) => e.kind === 'holiday').map((e) => e.date.toDateString())
  while (holidays.includes(d.toDateString())) d.setDate(d.getDate() + 7)
  return { date: d, kind: s?.kind ?? 'lecture' }
}
export const attendanceOf = (code: string) => ATTENDANCE.find((a) => a.code === code)
export const attRate = (a: Pick<CourseAttendance, 'held' | 'absent'>) => (a.held - a.absent) / a.held
/** Max absences before falling under 75% of the semester's contact sessions. */
export const allowedAbsences = (a: CourseAttendance) => Math.floor(a.planned * (1 - MIN_ATT))
export function attState(a: CourseAttendance): 'ok' | 'caution' | 'barred' {
  const r = attRate(a)
  if (a.absent > allowedAbsences(a) || r < MIN_ATT) return 'barred'
  if (r < CAUTION_ATT || allowedAbsences(a) - a.absent <= 2) return 'caution'
  return 'ok'
}
export function overallAttendance(list: CourseAttendance[] = ATTENDANCE) {
  const held = list.reduce((s, a) => s + a.held, 0)
  const absent = list.reduce((s, a) => s + a.absent, 0)
  return { held, absent, rate: (held - absent) / held }
}

/* ============================= Schedule helpers =========================== */
export const sessionsOf = (code: string): ClassSession[] => SCHEDULE.filter((s) => s.code === code)
export const minutesOf = (t: [number, number]) => t[0] * 60 + t[1]
export const WEEK_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس']
export const WEEK_SHORT = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس']

/** Instructor per current course (demo) — taken from the schedule. */
export const instructorOf = (code: string) => sessionsOf(code)[0]?.instructor

/* ============================ Academic calendar =========================== */
export type CalKind = 'study' | 'deadline' | 'holiday' | 'exam' | 'results' | 'registration' | 'docs'
export const CAL_KIND: Record<CalKind, { label: string; tone: ToneName }> = {
  study: { label: 'الدراسة', tone: 'blue' },
  deadline: { label: 'موعد نهائي', tone: 'red' },
  holiday: { label: 'إجازة', tone: 'green' },
  exam: { label: 'اختبارات', tone: 'gold' },
  results: { label: 'النتائج', tone: 'indigo' },
  registration: { label: 'التسجيل', tone: 'teal' },
  docs: { label: 'وثائق التخرج', tone: 'slate' },
}
export interface CalEntry {
  id: string
  date: Date
  end?: Date
  title: string
  kind: CalKind
  official: boolean
  /** official Hijri date string as published */
  hijri?: string
  /** published weekday / timing qualifier (e.g. «نهاية دوام يوم الخميس») */
  when?: string
  note?: string
}
const D = (y: number, m: number, d: number) => new Date(y, m - 1, d, 8, 0, 0)

/** Current academic year 1448/1449 — first semester. Only the start date is official; the rest is DEMO. */
export function currentCalendar(): CalEntry[] {
  return [
    { id: 'c-start', date: D(2026, 8, 23), title: 'بداية الدراسة للفصل الدراسي الأول', kind: 'study', official: true, hijri: '1448/03/10', note: 'ورد في التقويم الأكاديمي 1447/1448 بعنوان «بداية الدراسة للعام القادم».' },
    { id: 'c-postpone', date: D(2026, 8, 27), title: 'آخر موعد لتأجيل الفصل الدراسي وطلب إعادة القيد', kind: 'deadline', official: false },
    { id: 'c-adddrop', date: D(2026, 9, 3), title: 'آخر موعد لحذف أو إضافة مقرر', kind: 'registration', official: false },
    { id: 'c-national', date: D(2026, 9, 23), title: 'إجازة اليوم الوطني', kind: 'holiday', official: false },
    { id: 'c-mid2', date: D(2026, 11, 29), end: D(2026, 12, 10), title: 'فترة الاختبارات الفصلية الثانية', kind: 'exam', official: false, note: 'تحددها الأقسام لكل مقرر — راجع مركز الاختبارات.' },
    { id: 'c-withdraw', date: D(2026, 12, 3), title: 'آخر موعد للاعتذار عن مقرر أو عن الفصل الدراسي', kind: 'deadline', official: false, note: 'وفق القواعد التنفيذية: يُقدَّم الاعتذار قبل بداية الاختبارات النهائية بأربعة أسابيع على الأقل.' },
    { id: 'c-reg2', date: D(2026, 12, 13), end: D(2026, 12, 17), title: 'التسجيل المبكر لمقررات الفصل الثاني مع المرشد الأكاديمي', kind: 'registration', official: false },
    { id: 'c-prep', date: D(2026, 12, 20), title: 'بداية اختبارات مواد الإعداد العام', kind: 'exam', official: false },
    { id: 'c-final', date: D(2027, 1, 3), end: D(2027, 1, 14), title: 'الاختبارات النهائية للفصل الأول', kind: 'exam', official: false },
    { id: 'c-midyear', date: D(2027, 1, 14), title: 'بداية إجازة منتصف العام', kind: 'holiday', official: false, when: 'نهاية دوام يوم الخميس' },
    { id: 'c-results', date: D(2027, 1, 17), title: 'إعلان نتائج الفصل الدراسي الأول', kind: 'results', official: false },
    { id: 'c-sem2', date: D(2027, 1, 24), title: 'بداية الدراسة للفصل الدراسي الثاني', kind: 'study', official: false },
  ]
}

/** The only published calendar: 1447/1448 H (2025/2026). OFFICIAL — quoted as published. */
export const OFFICIAL_CALENDAR: { id: string; title: string; code: string; entries: CalEntry[] }[] = [
  {
    id: 'o1',
    title: 'الفصل الدراسي الأول',
    code: '471',
    entries: [
      { id: 'o1-1', date: D(2025, 8, 24), hijri: '1447/03/01', title: 'بداية الدراسة للطلاب الفصل الأول', kind: 'study', official: true },
      { id: 'o1-2', date: D(2025, 8, 28), hijri: '1447/03/05', title: 'آخر موعد لتأجيل الفصل الدراسي الأول وآخر موعد لطلب إعادة القيد', kind: 'deadline', official: true },
      { id: 'o1-3', date: D(2025, 9, 4), hijri: '1447/03/12', title: 'آخر موعد لحذف أو إضافة مقرر لجدول الفصل الأول', kind: 'registration', official: true },
      { id: 'o1-4', date: D(2025, 9, 23), hijri: '1447/04/01', title: 'إجازة اليوم الوطني', kind: 'holiday', official: true },
      { id: 'o1-5', date: D(2025, 10, 12), hijri: '1447/04/20', title: 'إجازة إضافية', kind: 'holiday', official: true },
      { id: 'o1-6', date: D(2025, 11, 20), hijri: '1447/05/29', title: 'إجازة الخريف', kind: 'holiday', official: true, when: 'نهاية دوام يوم الخميس' },
      { id: 'o1-7', date: D(2025, 11, 20), hijri: '1447/05/29', title: 'آخر موعد للاعتذار عن مقرر وعن الفصل الدراسي الأول', kind: 'deadline', official: true },
      { id: 'o1-8', date: D(2025, 11, 30), hijri: '1447/06/09', title: 'بداية الدراسة بعد إجازة الخريف', kind: 'study', official: true },
      { id: 'o1-9', date: D(2025, 12, 11), hijri: '1447/06/20', title: 'إجازة إضافية', kind: 'holiday', official: true },
      { id: 'o1-10', date: D(2025, 12, 14), hijri: '1447/06/23', title: 'إجازة إضافية', kind: 'holiday', official: true },
      { id: 'o1-11', date: D(2025, 12, 21), hijri: '1447/07/01', title: 'بداية اختبارات مواد الإعداد العام للفصل الأول', kind: 'exam', official: true },
      { id: 'o1-12', date: D(2025, 12, 28), hijri: '1447/07/08', title: 'بداية الاختبارات النهائية للفصل الأول', kind: 'exam', official: true },
      { id: 'o1-13', date: D(2026, 1, 8), hijri: '1447/07/19', title: 'نهاية الاختبارات النهائية وبداية إجازة منتصف العام', kind: 'holiday', official: true, when: 'نهاية دوام يوم الخميس' },
      { id: 'o1-14', date: D(2026, 1, 11), hijri: '1447/07/22', title: 'موعد إعلان نتائج الاختبارات للفصل الدراسي الأول', kind: 'results', official: true },
      { id: 'o1-15', date: D(2026, 2, 12), hijri: '1447/08/24', title: 'بداية توزيع وثائق التخرج الفصل الدراسي الأول', kind: 'docs', official: true },
    ],
  },
  {
    id: 'o2',
    title: 'الفصل الدراسي الثاني',
    code: '472',
    entries: [
      { id: 'o2-1', date: D(2026, 1, 18), hijri: '1447/07/29', title: 'بداية الدراسة للطلاب الفصل الثاني', kind: 'study', official: true },
      { id: 'o2-2', date: D(2026, 1, 22), hijri: '1447/08/03', title: 'آخر موعد لتأجيل الفصل الدراسي الثاني وآخر موعد لطلب إعادة القيد', kind: 'deadline', official: true },
      { id: 'o2-3', date: D(2026, 1, 29), hijri: '1447/08/10', title: 'آخر موعد لحذف أو إضافة مقرر لجدول الفصل الثاني', kind: 'registration', official: true },
      { id: 'o2-4', date: D(2026, 2, 22), hijri: '1447/09/05', title: 'إجازة يوم التأسيس', kind: 'holiday', official: true },
      { id: 'o2-5', date: D(2026, 3, 5), hijri: '1447/09/16', title: 'بداية إجازة عيد الفطر', kind: 'holiday', official: true, when: 'نهاية دوام الخميس' },
      { id: 'o2-6', date: D(2026, 3, 29), hijri: '1447/10/10', title: 'بداية الدراسة بعد إجازة عيد الفطر', kind: 'study', official: true },
      { id: 'o2-7', date: D(2026, 5, 7), hijri: '1447/11/20', title: 'آخر موعد للاعتذار عن مقرر وعن الفصل الدراسي الثاني', kind: 'deadline', official: true },
      { id: 'o2-8', date: D(2026, 5, 21), hijri: '1447/12/04', title: 'بداية إجازة عيد الأضحى', kind: 'holiday', official: true, when: 'نهاية دوام الخميس' },
      { id: 'o2-9', date: D(2026, 6, 2), hijri: '1447/12/16', title: 'بداية الدراسة بعد إجازة عيد الأضحى', kind: 'study', official: true },
      { id: 'o2-10', date: D(2026, 6, 7), hijri: '1447/12/21', title: 'بداية اختبارات مواد الإعداد العام للفصل الثاني', kind: 'exam', official: true },
      { id: 'o2-11', date: D(2026, 6, 14), hijri: '1447/12/28', title: 'بداية الاختبارات النهائية للفصل الدراسي الثاني', kind: 'exam', official: true },
      { id: 'o2-12', date: D(2026, 6, 25), hijri: '1448/01/10', title: 'نهاية الاختبارات النهائية وبداية إجازة نهاية العام', kind: 'holiday', official: true, when: 'نهاية دوام يوم الخميس' },
      { id: 'o2-13', date: D(2026, 6, 28), hijri: '1448/01/13', title: 'موعد إعلان نتائج الاختبارات للفصل الدراسي الثاني', kind: 'results', official: true },
      { id: 'o2-14', date: D(2026, 7, 27), hijri: '1448/02/13', title: 'بداية توزيع وثائق التخرج الفصل الدراسي الثاني', kind: 'docs', official: true },
      { id: 'o2-15', date: D(2026, 8, 23), hijri: '1448/03/10', title: 'بداية الدراسة للعام القادم', kind: 'study', official: true, note: 'يرد في المصدر «للعام القادم ١٤٤٧ هـ (٢٠٢٦/٢٠٢٧ م)» كما نُشر.' },
    ],
  },
  {
    id: 'o3',
    title: 'الفصل الدراسي الصيفي',
    code: '473',
    entries: [
      { id: 'o3-1', date: D(2026, 6, 28), hijri: '1448/01/13', title: 'بداية الدراسة، والتسجيل، والحذف، والإضافة وإعادة القيد', kind: 'study', official: true },
      { id: 'o3-2', date: D(2026, 7, 2), hijri: '1448/01/17', title: 'آخر موعد لطلب التسجيل وإعادة القيد وحذف أو إضافة مقرر للفصل الصيفي', kind: 'registration', official: true },
      { id: 'o3-3', date: D(2026, 8, 3), hijri: '1448/02/20', title: 'آخر موعد للاعتذار عن الفصل الدراسي الصيفي أو عن مقرر', kind: 'deadline', official: true, note: 'يذكر المصدر يوم «الخميس» لهذا التاريخ، والتاريخ الميلادي يوافق يوم الإثنين.' },
      { id: 'o3-4', date: D(2026, 8, 16), end: D(2026, 8, 20), hijri: '1448/03/03', title: 'الاختبارات النهائية للفصل الصيفي', kind: 'exam', official: true },
      { id: 'o3-5', date: D(2026, 8, 23), hijri: '1448/03/10', title: 'موعد إعلان نتائج الاختبارات للفصل الدراسي الصيفي', kind: 'results', official: true },
      { id: 'o3-6', date: D(2026, 9, 20), hijri: '1448/04/09', title: 'بداية توزيع وثائق التخرج الفصل الدراسي الصيفي', kind: 'docs', official: true },
    ],
  },
]

/** Current semester span (demo) — used for "semester progress". */
export const SEMESTER_SPAN = { start: D(2026, 8, 23), end: D(2027, 1, 14) }
export function semesterProgress(now = new Date()) {
  const t = (now.getTime() - SEMESTER_SPAN.start.getTime()) / (SEMESTER_SPAN.end.getTime() - SEMESTER_SPAN.start.getTime())
  const week = Math.max(1, Math.ceil((now.getTime() - SEMESTER_SPAN.start.getTime()) / (7 * 864e5)))
  return { value: Math.max(0, Math.min(1, t)), week }
}

/* ========================= Colleges & programmes ========================== */
export type CollegeId = 'eit' | 'pd' | 'ams' | 'arts'
export interface Fee {
  semester: number
  grant: number
  after: number
  pct: string
}
export interface College {
  id: CollegeId
  name: string
  nameEn: string
  short: string
  tone: ToneName
  building: number
  /** Only buildings 1–3 are confirmed by official signage photos; 4–8 are conceptual. */
  buildingOfficial: boolean
  /** Shown when official sources disagree about the building. */
  buildingNote?: string
  founded?: string
  vision: string
  mission: string
  page: string
}
export interface Program {
  id: string
  college: CollegeId
  name: string
  nameEn: string
  years: number
  gender: string
  degree?: string
  credits?: string
  creditsNote?: string
  established?: string
  establishedNote?: string
  description?: string
  head?: string
  headRole?: string
  admission: { hs: number; tahsili?: number; qudrat?: number }
  special?: string
  fee: Fee
  qualification: string
  highlight?: string
  page?: string
  mine?: boolean
}
/** A published programme document (study plan, curriculum, handbook). */
export interface PlanDoc {
  title: string
  meta?: string
  url: string
  kind: 'plan' | 'handbook' | 'guide'
}

export const COLLEGES: College[] = [
  {
    id: 'eit',
    name: 'كلية الهندسة وتقنية المعلومات',
    nameEn: 'College of Engineering and Information Technology',
    short: 'الهندسة وتقنية المعلومات',
    tone: 'blue',
    building: 2,
    buildingOfficial: true,
    vision: 'كلية متميزة بين كليات الهندسة وتقنية المعلومات الأهلية محليا',
    mission: 'تقديم برامج تعليمية في الهندسة وتقنية المعلومات تسهم في سد حاجة سوق العمل، وتحقق المشاركة المجتمعية وفقاً لمعايير الجودة',
    page: 'bpc.edu.sa/ar/colleges_arabic/eitcollege_arabic',
  },
  {
    id: 'pd',
    name: 'كلية الصيدلة وطب الأسنان',
    nameEn: 'College of Dentistry and Pharmacy',
    short: 'الصيدلة وطب الأسنان',
    tone: 'teal',
    building: 3,
    buildingOfficial: true,
    founded: '1425 هـ',
    vision: 'أن تكون كلية طب الاسنان والصيدلة متميزةً في مجالات طب الاسنان والصيدلة، مساهمةً في بناء المجتمع المعرفي على مستوى التعليم العالي إقليمياً ووطنيا.',
    mission: 'تقديم تعليم حديث وفق أعلى المعايير الوطنية لتلبية احتياجات سوق العمل وتقديم خدمات المجتمع في مجال الصيدلة وطب الأسنان',
    page: 'bpc.edu.sa/ar/colleges_arabic/pdcollege_arabic',
  },
  {
    id: 'ams',
    name: 'كلية العلوم الطبية التطبيقية',
    nameEn: 'College of Applied Medical Sciences',
    short: 'العلوم الطبية التطبيقية',
    tone: 'indigo',
    building: 4,
    buildingOfficial: false,
    buildingNote: 'تذكر صفحة الكلية مبنى 4، وتذكر صفحات الأقسام واللوحة في الصورة الرسمية مبنى 5',
    founded: '1426 هـ',
    vision: 'كلية أهلية متميزة في مجال العلوم الطبية التطبيقية على مستوى مؤسسات التعليم العالي الأهلي في المملكة العربية السعودية.',
    mission: 'تقديم تعليم جامعي في مجال العلوم الطبية التطبيقية يسهم في سد حاجة سوق العمل والشراكة المجتمعية وفقاً لمعايير الجودة.',
    page: 'bpc.edu.sa/ar/colleges_arabic/ams_college_arabic',
  },
  {
    id: 'arts',
    name: 'كلية العلوم الإدارية والإنسانية',
    nameEn: 'College of Administrative Sciences and Humanities',
    short: 'العلوم الإدارية والإنسانية',
    tone: 'gold',
    building: 5,
    buildingOfficial: false,
    founded: '1430 هـ',
    vision: 'كلية متميزة بين كليات العلوم الإدارية والإنسانية الأهلية محلياً.',
    mission: 'تقديم برامج تعليمية في العلوم الإدارية والإنسانية، تسهم في سد حاجة سوق العمل، وتحقق المشاركة المجتمعية وفقا لمعايير الجودة الوطنية.',
    page: 'bpc.edu.sa/ar/colleges_arabic/arts_ar_college',
  },
]
export const collegeById = (id: string) => COLLEGES.find((c) => c.id === id)

/* Official tuition (finance research, 1448 AH table). */
const FEE_EIT: Fee = { semester: 30000, grant: 17500, after: 12500, pct: '58.3%' }
const FEE_HEALTH: Fee = { semester: 30000, grant: 15000, after: 15000, pct: '50%' }
const FEE_PHARM: Fee = { semester: 30000, grant: 12000, after: 18000, pct: '40%' }
const FEE_DENT: Fee = { semester: 30000, grant: 11000, after: 19000, pct: '36.6%' }
const FEE_AHS: Fee = { semester: 20000, grant: 10000, after: 10000, pct: '50%' }
export const REGISTRATION_PAYMENT = 2500

const Q_EIT = 'ثانوية عامة [علمي / عام / مسار علوم الحاسب والهندسة] أو دبلوم في نفس المجال بشرط ألا تكون الثانوية شرعي'
const Q_HEALTH = 'ثانوية عامة [علمي / عام / مسار الصحة والحياة] أو دبلوم في نفس التخصص'
const Q_DENT = 'ثانوية عامة [علوم طبيعية / مسار الصحة والحياة]'
const Q_AHS = 'ثانوية عامة [علمي / أدبي / شرعي / عام / مسار إدارة الأعمال] أو دبلوم في نفس المجال'
const BG = 'بنين / بنات'
const EE_DESC = 'تستهدف دراسة الهندسة الكهربائية تخريج متخصصين في شتى مجالات هندسة القوى الكهربائية قادرين على تعزيز التطور السريع الذي تشهده المملكة في هذا المجال الحيوي.'

export const PROGRAMS: Program[] = [
  /* --- Engineering & IT --- */
  {
    id: 'coe',
    college: 'eit',
    name: 'هندسة الحاسب',
    nameEn: 'Computer Engineering',
    years: 5,
    gender: BG,
    degree: 'بكالوريوس العلوم في هندسة الحاسب',
    credits: '162',
    creditsNote: 'عشرة فصول دراسية',
    established: '1431 هـ',
    establishedNote: 'تذكر الصفحة الإنجليزية 1430',
    description: 'يقدم البرنامج معلومات أساسية ومتكاملة تغطي جميع مجالات هندسة الحاسب. كما يتيح الفرصة للطالب لتلبية اهتماماته وميوله العلمية.',
    head: 'أ.م.د. احمد محمد حلمي عبدالفتاح',
    headRole: 'رئيس القسم',
    admission: { hs: 70, tahsili: 50, qudrat: 50 },
    fee: FEE_EIT,
    qualification: Q_EIT,
    page: 'eit_ar_ce',
    mine: true,
  },
  { id: 'ee-power', college: 'eit', name: 'الهندسة الكهربائية — هندسة القوى الكهربائية', nameEn: 'Electrical Engineering — Electrical Power Engineering', years: 5, gender: 'بنين فقط', degree: 'بكالوريوس الهندسة الكهربائية', credits: '165', creditsNote: 'منها 34 ساعة للسنة التحضيرية', established: '1431 هـ', description: EE_DESC, admission: { hs: 70, tahsili: 50, qudrat: 50 }, fee: FEE_EIT, qualification: Q_EIT, page: 'eit_ar_ee' },
  { id: 'ee-comm', college: 'eit', name: 'الهندسة الكهربائية — الاتصالات والإلكترونيات', nameEn: 'Electrical Engineering — Communications & Electronics', years: 5, gender: 'بنات فقط', degree: 'بكالوريوس الهندسة الكهربائية', credits: '165', creditsNote: 'منها 34 ساعة للسنة التحضيرية', established: '1431 هـ', description: EE_DESC, admission: { hs: 70, tahsili: 50, qudrat: 50 }, fee: FEE_EIT, qualification: Q_EIT, page: 'eit_ar_ee' },
  { id: 'arch', college: 'eit', name: 'الهندسة المعمارية', nameEn: 'Architecture', years: 5, gender: BG, degree: 'بكالوريوس العلوم في الهندسة المعمارية', credits: '176', creditsNote: 'تذكر الصفحة نفسها 134 وحدة في موضع آخر', established: '1441 هـ', description: 'يهدف برنامج الهندسة المعمارية بكليات بريدة إلى تقديم تعليم هندسي متطور ومعتمد يلبي احتياجات سوق العمل ويدعم خطط التنمية الوطنية', admission: { hs: 70, tahsili: 50, qudrat: 50 }, fee: FEE_EIT, qualification: Q_EIT, page: 'eit_ar_civil' },
  {
    id: 'cys',
    college: 'eit',
    name: 'الأمن السيبراني',
    nameEn: 'Cybersecurity',
    years: 4,
    gender: BG,
    degree: 'بكالوريوس العلوم في الأمن السيبراني',
    credits: '134',
    creditsNote: 'وفق الخطة الدراسية — وتذكر صفحة القسم 133',
    established: '1440/1441 هـ',
    description: 'يوفر برنامج الأمن السيبراني متخصصين متميزين في مجال الأمن السيبراني حسب متطلبات سوق العمل، ويساهم في حماية الأنظمة في مجتمع المعلومات الوطني.',
    head: 'أ.د. راشد خليل سالم',
    headRole: 'رئيس القسم',
    admission: { hs: 70, tahsili: 50, qudrat: 50 },
    fee: FEE_EIT,
    qualification: Q_EIT,
    highlight: 'منحت الهيئة الوطنية للأمن السيبراني البرنامج التوافق الكامل مع الإطار السعودي للتعليم العالي في مجال الأمن السيبراني لمدة خمس سنوات تبدأ من 3/11/2024.',
    page: 'eit_ar_csec',
  },
  { id: 'fire', college: 'eit', name: 'هندسة الوقاية والحماية من الحريق', nameEn: 'Fire Protection and Safety Engineering', years: 5, gender: 'بنين فقط', degree: 'بكالوريوس هندسة الوقاية والحماية من الحريق', description: 'بكالوريوس هندسة الوقاية والحماية من الحريق هو برنامج شامل مُصمم لتزويد الطلاب بالمعارف والمهارات اللازمة لمواجهة تحديات السلامة من الحرائق في مختلف القطاعات.', head: 'د. اجيت صبيح', headRole: 'رئيس البرنامج', admission: { hs: 70, tahsili: 50, qudrat: 50 }, fee: FEE_EIT, qualification: Q_EIT, page: 'eit_fs_dept_ar' },
  /* --- Dentistry & Pharmacy --- */
  { id: 'dent', college: 'pd', name: 'طب وجراحة الأسنان', nameEn: 'Dentistry and Surgery', years: 7, gender: BG, degree: 'بكالوريوس طب وجراحة الأسنان', credits: '185', creditsNote: 'على مدى 6 سنوات تليها سنة الامتياز الإجبارية', description: 'طب الأسنان هو أحد فروع الطب، يختص بدراسة وتشخيص ومعالجة أمراض الفم والوجه والفكين والأسنان والأنسجة المحيطة بها والوقاية منها', admission: { hs: 0 }, special: 'ألا تقل النسبة الموزونة عن 70% موزعة على النحو التالي: [30% ثانوية عامة، 40% تحصيلي، 30% قدرات] (على ألا تقل نسبة الاختبار التحصيلي عن 60%).', fee: FEE_DENT, qualification: Q_DENT, page: 'pdcollege_dentistry_program' },
  { id: 'pharmd', college: 'pd', name: 'دكتور صيدلي', nameEn: 'Pharm.D.', years: 6, gender: BG, degree: 'دكتور صيدلي (Pharm.D.)', credits: '197', creditsNote: 'وفق دليل البرنامج', description: 'تمتد فترة الدراسة فيه لست سنوات منها سنة الامتياز، ويدرس فيه الطالب إضافة إلى العلوم الصيدلانية الأساسية علوماً متخصصة برعاية وتثقيف المرضى، ومراقبة وتحليل التأثيرات السريرية للأدوية.', admission: { hs: 80, tahsili: 55, qudrat: 55 }, fee: FEE_PHARM, qualification: Q_HEALTH },
  { id: 'bpharm', college: 'pd', name: 'العلوم الصيدلية', nameEn: 'Pharmaceutical Sciences', years: 5, gender: BG, degree: 'بكالوريوس العلوم الصيدلية', credits: '167', creditsNote: 'وفق دليل البرنامج', description: 'برنامج يدرس الطالب فيه خلال فترة خمس سنوات مجموعة من العلوم المتخصصة في مجالات التأثيرات الدوائية العلاجية والجانبية، الإدارة والرعاية الصيدلانية، استكشاف وتطوير الدواء، تصنيع وضبط جودة الدواء.', admission: { hs: 75, tahsili: 55, qudrat: 55 }, fee: FEE_PHARM, qualification: Q_HEALTH, page: 'pdcollege_pharmacy_program' },
  { id: 'dental-assist', college: 'pd', name: 'مساعد طبيب أسنان', nameEn: 'Dental Assistant', years: 5, gender: BG, degree: 'بكالوريوس', admission: { hs: 70, tahsili: 50, qudrat: 50 }, fee: FEE_HEALTH, qualification: Q_HEALTH },
  /* --- Applied Medical Sciences --- */
  { id: 'nursing', college: 'ams', name: 'التمريض', nameEn: 'Nursing', years: 5, gender: BG, degree: 'بكالوريوس التمريض', credits: '134', creditsNote: 'يتبعها عام من تدريب الامتياز', description: 'يعد البرنامج خريجين قادرين على دمج المعرفة والمهارات والقيم المهنية لتقديم رعاية تمريضية آمنة، وأخلاقية، ومبنية على الأدلة، ومتمحورة حول المريض.', head: 'د. وسام كمال على فرج محمود', headRole: 'رئيس القسم', admission: { hs: 70, tahsili: 50, qudrat: 50 }, fee: FEE_HEALTH, qualification: Q_HEALTH, page: 'ams_ar_nur' },
  { id: 'pt', college: 'ams', name: 'العلاج الطبيعي', nameEn: 'Physical Therapy', years: 5, gender: BG, degree: 'بكالوريوس العلاج الطبيعي', credits: '136', creditsNote: 'وفق الخطة الدراسية', description: 'يعد برنامج بكالوريوس العلاج الطبيعي خريجين يمتلكون المعرفة العلمية والمهارات السريرية والتفكير النقدي اللازم لممارسة العلاج الطبيعي بكفاءة ومهنية.', head: 'د. اسلام حسن فايد', headRole: 'رئيس القسم', admission: { hs: 70, tahsili: 50, qudrat: 50 }, fee: FEE_HEALTH, qualification: Q_HEALTH, page: 'ams_ar_pt' },
  { id: 'him', college: 'ams', name: 'إدارة المعلومات الصحية', nameEn: 'Health Information Management', years: 4.5, gender: BG, degree: 'بكالوريوس العلوم في إدارة المعلومات الصحية (السجلات الطبية)', description: 'يُعنى برنامج إدارة المعلومات الصحية (إدارة السجلات الطبية) بإدارة البيانات الصحية التي يعتمد عليها الأطباء والممرضون وغيرهم من مقدّمي الرعاية الصحية في رعاية المرضى.', admission: { hs: 70, tahsili: 50, qudrat: 50 }, fee: FEE_HEALTH, qualification: Q_HEALTH, page: 'ams_ar_mr' },
  /* --- Administrative & Human Sciences --- */
  { id: 'ba', college: 'arts', name: 'إدارة الأعمال', nameEn: 'Business Administration', years: 4, gender: BG, degree: 'بكالوريوس إدارة الأعمال', credits: '127', creditsNote: 'ثمانية فصول دراسية', description: 'يهدف البرنامج إلى تزويد الطلاب بالمعارف والمهارات في مجال إدارة الأعمال والتي تؤهلهم لإدارة الشركات، والمؤسسات، والمنظمات أو الوحدات الإدارية التي يديرونها ويشرفون عليها.', head: 'د. مصطفى آدم محمد أبكر', headRole: 'رئيس القسم', admission: { hs: 65, qudrat: 45 }, fee: FEE_AHS, qualification: Q_AHS, page: 'arts_ba_ar' },
  { id: 'acc', college: 'arts', name: 'المحاسبة', nameEn: 'Accounting', years: 4, gender: BG, degree: 'بكالوريوس المحاسبة', credits: '124', creditsNote: 'ثمانية فصول · صباحي / مسائي', description: 'إعداد خريجين مؤهلين تأهيلاً علمياً ومهنياً في مجال المحاسبة وتدقيق الحسابات، بما يسهم في سد حاجة سوق العمل، ويحقق المشاركة المجتمعية.', admission: { hs: 65, qudrat: 45 }, fee: FEE_AHS, qualification: Q_AHS, page: 'arts_ar_dept_accounts' },
  { id: 'hrm', college: 'arts', name: 'إدارة الموارد البشرية', nameEn: 'Human Resource Management', years: 4, gender: BG, degree: 'بكالوريوس إدارة الموارد البشرية', credits: '130', creditsNote: 'ثمانية فصول · صباحي ومسائي', description: 'يهدف هذا البرنامج إلى تزويد الطالب بالمبادئ والأسس والنظريات المختلفة في مجال إدارة الموارد البشرية وإلمامه بالأنظمة واللوائح الرسمية التي تنظم تلك الموارد بالمملكة.', head: 'د. السيد عزت السيد صالح', headRole: 'رئيس القسم', admission: { hs: 65, qudrat: 45 }, fee: FEE_AHS, qualification: Q_AHS, page: 'arts_ar_dept_hrm' },
  { id: 'law', college: 'arts', name: 'الحقوق', nameEn: 'Law', years: 4, gender: BG, degree: 'بكالوريوس الحقوق', credits: '135', creditsNote: 'ثمانية فصول · صباحي أو مسائي', description: 'اللغة العربية هي لغة الدراسة، وفي بعض المقررات لغة الدراسة هي اللغة الإنجليزية.', head: 'د. عادل السيد محمد علي', headRole: 'رئيس القسم', admission: { hs: 65, qudrat: 45 }, fee: FEE_AHS, qualification: Q_AHS, page: 'arts_ar_dept_law' },
]
/* ===================== Official programme documents ======================= */
/** Study plans / curricula / handbooks published on bpc.edu.sa (programs.md A3/A5, studyplan.md S1–S6). */
const BPC = 'https://www.bpc.edu.sa'
const EE_CURRICULUM: PlanDoc = { kind: 'plan', title: 'منهج برنامج الهندسة الكهربائية', meta: 'Electrical Engineering Program Curriculum · 165 ساعة', url: `${BPC}/images/academia/colleges/eit/pdfs/program_curriculum.pdf` }
const PROGRAM_DOCS: Record<string, PlanDoc[]> = {
  coe: [{ kind: 'plan', title: 'منهج برنامج هندسة الحاسب', meta: 'Program Structure (Curriculum) · 162 ساعة', url: PLAN_SOURCE.url }],
  'ee-power': [EE_CURRICULUM],
  'ee-comm': [EE_CURRICULUM],
  cys: [{ kind: 'plan', title: 'الخطة الدراسية لبرنامج الأمن السيبراني', meta: 'ثمانية مستويات · 134 ساعة', url: `${BPC}/pdf_docs/eit/cys_study_plan.pdf` }],
  dent: [{ kind: 'plan', title: 'خطة برنامج طب وجراحة الأسنان', meta: 'Bachelor of Dental Surgery Program · 1442', url: `${BPC}/pdf_docs/dentistry/course_specification_1443_dc.pdf` }],
  pharmd: [
    { kind: 'plan', title: 'الخطة الدراسية — دكتور صيدلي', meta: 'Pharm.D. Study Plan · 197 ساعة', url: `${BPC}/pdf_docs/dentistry/study_plan_pharmd.pdf` },
    { kind: 'handbook', title: 'دليل برنامج دكتور صيدلي', meta: 'PharmD Handbook', url: `${BPC}/pdf_docs/pharma/PharmDHB.pdf` },
  ],
  bpharm: [
    { kind: 'plan', title: 'الخطة الدراسية — العلوم الصيدلية', meta: 'B.Pharm Study Plan · 167 ساعة', url: `${BPC}/pdf_docs/dentistry/study_plan_bpharm.pdf` },
    { kind: 'handbook', title: 'دليل برنامج العلوم الصيدلية', meta: 'B.Pharm Handbook', url: `${BPC}/pdf_docs/pharma/BPharmHandBook.pdf` },
  ],
  nursing: [{ kind: 'plan', title: 'الخطة الدراسية لبرنامج التمريض', meta: 'ساعات الخطة 134', url: `${BPC}/pdf_docs/ams/study_plan/nursing_ar.pdf` }],
  pt: [{ kind: 'plan', title: 'الخطة الدراسية لبرنامج العلاج الطبيعي', meta: 'ساعات الخطة 136', url: `${BPC}/pdf_docs/ams/study_plan/physiotherapy_ar.pdf` }],
  him: [{ kind: 'plan', title: 'الخطة الدراسية لإدارة المعلومات الصحية', meta: 'Health Information Management · ثمانية مستويات', url: `${BPC}/pdf_docs/ams/study_plan/him_studyplan.pdf` }],
  acc: [{ kind: 'guide', title: 'الدليل التعريفي لبرنامج المحاسبة', meta: 'يتضمن جداول الخطة الدراسية', url: `${BPC}/pdf_docs/arts/accounts_definition.pdf` }],
  law: [{ kind: 'guide', title: 'الدليل التعريفي لقسم الحقوق', meta: 'يتضمن جدول الخطة الدراسية · 135 ساعة', url: `${BPC}/images/academia/colleges/arts/law/definition_law_department.pdf` }],
}
export const docsOf = (id: string): PlanDoc[] => PROGRAM_DOCS[id] ?? []

const PROGRAM_ALIAS: Record<string, string> = { ce: 'coe', cs: 'cys', cyber: 'cys', pharm: 'bpharm' }
export const programById = (id: string) => PROGRAMS.find((p) => p.id === (PROGRAM_ALIAS[id] ?? id))
export const programsOf = (c: CollegeId) => PROGRAMS.filter((p) => p.college === c)

/** CE programme extras (official, bpc.edu.sa CE page). */
export const CE_EXTRA = {
  vision: 'يسعى القسم إلى التفوق في تعليم هندسة الحاسب محليًا وإقليميًا',
  mission: 'تتمثل مهمة برنامج هندسة الحاسب في إعداد الطلاب لتعليم هندسي عالي الجودة من أجل تلبية احتياجات سوق العمل وخدمة المجتمع من خلال التعليم المستمر ونقل التكنولوجيا والاستشارات.',
  careers: ['مهندس كمبيوتر', 'مهندس أنظمة الكمبيوتر', 'مهندس أجهزة الحاسوب', 'مهندس إلكتروني', 'مهندس تحكم', 'مهندس اتصالات', 'مهندس تطبيقات برامج الكمبيوتر', 'مهندس تطوير النظم المدمجة', 'مهندس شبكات الحاسوب', 'محلل ومطور برامج', 'مهندس اختبار وصيانة'],
  graduation: 'إتمام 162 ساعة معتمدة بمعدل تراكمي ورئيسي 2.00 أو أعلى من 5.00، والانتهاء من العمل الأكاديمي الإجباري والاختياري المطلوب من القسم.',
}

/* =========================== Elective names (AR) ========================== */
/** Illustrative Arabic translations — the official source lists electives in English only. */
export const ELECTIVE_AR: Record<string, string> = {
  COE416: 'تصميم أنظمة VLSI باستخدام VHDL',
  COE417: 'تصميم واختبار وتحقق دوائر VLSI',
  COE418: 'الإلكترونيات الرقمية',
  COE427: 'معمارية الحاسب المتقدمة',
  COE428: 'المعالجة المتوازية',
  COE429: 'تصميم المنطق الرقمي المتقدم',
  COE432: 'أنظمة التحكم الرقمي',
  COE436: 'الأنظمة المدمجة المتقدمة',
  COE437: 'أنظمة التشغيل في الزمن الحقيقي',
  COE441: 'الروبوتات والتحكم',
  COE442: 'الذكاء الاصطناعي والنظم الخبيرة',
  COE443: 'الرؤية الحاسوبية والتعرف على الأنماط',
  COE453: 'أنظمة الاتصالات',
  COE454: 'الشبكات اللاسلكية والحوسبة المتنقلة',
  COE455: 'أمن الحاسب والشبكات',
  COE456: 'أنظمة الاتصالات اللاسلكية',
  COE457: 'الحوسبة السحابية',
  COE463: 'معالجة الإشارات الرقمية',
  COE464: 'معالجة الصور والوسائط المتعددة',
  COE492: 'موضوعات خاصة في هندسة الحاسب 1',
  COE493: 'موضوعات خاصة في هندسة الحاسب 2',
}
/** Arabic display name: official Arabic, else illustrative translation for electives, else English. */
export function nameAr(c: { code: string; name_ar?: string; name_en: string }) {
  if (c.name_ar && c.name_ar !== '–') return c.name_ar
  return ELECTIVE_AR[c.code] ?? c.name_en
}
export const hasOfficialAr = (c: { code: string; name_ar?: string }) => !!c.name_ar && c.name_ar !== '–' && !(c.code === 'COE455')
