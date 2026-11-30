/* ============================================================================
   Exams feature data.
   - OFFICIAL texts (rules) are transcribed from bpc.edu.sa documents and carry
     their source; everything else here is ILLUSTRATIVE DEMO DATA.
   ========================================================================== */
import { upcomingExams, workday, classesOn, sessionTimes, type ExamInfo } from '@/data/student'

/* ------------------------------ Official sources -------------------------- */
export const SRC_BYLAWS = {
  tag: 'bpc.edu.sa',
  doc: 'القواعد التنفيذية للائحة الدراسة والاختبارات',
  url: 'https://www.bpc.edu.sa/images/academia/centers/admission/admission_department/7-StudyExaminationBylaws_ar.pdf',
}
export const SRC_CONDUCT = {
  tag: 'bpc.edu.sa',
  doc: 'قواعد السلوك والانضباط الطلابي بكليات بريدة الأهلية',
  url: 'https://www.bpc.edu.sa/pdf_docs/arts/rules_of_conduct.pdf',
}

/** `all`: applies to every exam (midterm, practical, final) · `final`: written for the FINAL exam only. */
export type RuleScope = 'all' | 'final'
export interface OfficialRule {
  id: string
  title: string
  text: string
  ref: string
  src: typeof SRC_BYLAWS
  scope: RuleScope
}

/** Verbatim quotes (checked against the rendered PDF pages — research/calendar_rules.md A3–A5). */
export const OFFICIAL_RULES: OfficialRule[] = [
  // Conduct rules: «في قاعة الاختبار أو المعامل وغيرها أيا كان نمط التعلم» → every exam
  {
    id: 'items',
    title: 'المواد والأجهزة الممنوعة',
    text: 'تجنب المخالفات المنصوص عليها في هذه القواعد كمحاولة الغش أو الشروع فيه أو المساعدة عليه بأية صورة من الصور، أو انتحال شخصية، أو التزوير، أو إدخال مواد، أو أجهزة ممنوعة في قاعة الاختبار أو المعامل وغيرها أيا كان نمط التعلم، مما يستوجب عقوبة تأديبية وفق القواعد.',
    ref: 'المادة الثامنة والثلاثون — البند 4',
    src: SRC_CONDUCT,
    scope: 'all',
  },
  {
    id: 'proctor',
    title: 'الالتزام بإرشادات المراقب',
    text: 'التقيد بالإرشادات التي يوجهها المراقب في قاعة الاختبارات أو المعامل، وعدم الإخلال بالهدوء أثناء أداء الاختبارات.',
    ref: 'المادة الثامنة والثلاثون — البند 5',
    src: SRC_CONDUCT,
    scope: 'all',
  },
  // Study & exam bylaws: these clauses are written for the FINAL exam
  {
    id: 'entry',
    title: 'الدخول إلى الاختبار النهائي والخروج منه',
    text: 'لا يسمح للطالب بدخول الاختبار النهائي بعد خروج أول طالب من الاختبار، كما لا يسمح له بالخروج من الاختبار قبل مضي نصف مدة الاختبار المعتمدة.',
    ref: 'القاعدة التنفيذية للمادة الثلاثين — البند 4',
    src: SRC_BYLAWS,
    scope: 'final',
  },
  {
    id: 'absence',
    title: 'الغياب عن الاختبار النهائي',
    text: 'الطالب الغائب عن الاختبار النهائي تكون درجته صفراً في اختبار المقرر الدراسي الذي يغيب عنه، ويحسب تقديره في ذلك المقرر الدراسي على أساس درجات الأعمال الفصلية التي حصل عليها.',
    ref: 'المادة الحادية والثلاثون',
    src: SRC_BYLAWS,
    scope: 'final',
  },
  {
    id: 'attendance',
    title: 'الحرمان بسبب الغياب',
    text: 'يحرم من دخول الاختبار النهائي إذا قلت نسبة حضوره عن (75%) من غير عذر من إجمالي مجموع ساعات الاتصال لجميع أنشطة المقرر، ويعد الطالب الذي حرم من دخول الاختبار بسبب الغياب راسباً في المقرر الدراسي، ويرصد له تقدير «ح» أو (DN).',
    ref: 'القاعدة التنفيذية للمادة الرابعة عشرة',
    src: SRC_BYLAWS,
    scope: 'final',
  },
  {
    id: 'grades',
    title: 'رصد الدرجات واعتمادها',
    text: 'يرصد مدرس المقرر أو من يكلفه رئيس القسم، الدرجات التي يحصل عليها الطالب في كشوف رصد الدرجات الإلكترونية المعدة لذلك، ويثبتها، ثم يصادق عليها رئيس القسم، ويعتمدها عميد الكلية.',
    ref: 'القاعدة التنفيذية للمادة الثلاثين — البند 7',
    src: SRC_BYLAWS,
    scope: 'final',
  },
  {
    id: 'calendar',
    title: 'موعد الاختبارات النهائية',
    text: 'تعقد الاختبارات النهائية في الفترة المحددة وفق التقويم الأكاديمي المعتمد.',
    ref: 'المادة الثلاثون — البند 1',
    src: SRC_BYLAWS,
    scope: 'final',
  },
]
export const ruleById = (id: string) => OFFICIAL_RULES.find((r) => r.id === id)!
/** Official clauses that apply to every exam (midterms included). */
export const ALL_EXAM_RULES = OFFICIAL_RULES.filter((r) => r.scope === 'all')
/** Official clauses written for the final exam (shown «للاطلاع» on midterm screens). */
export const FINAL_EXAM_RULES = ['entry', 'absence'].map(ruleById)

/** Official minimum attendance to sit the final exam (القاعدة التنفيذية للمادة 14). */
export const MIN_ATTENDANCE = 0.75

/** Midterm / practical-exam guidance suggested by the prototype (NOT official — no
 *  standalone «تعليمات الاختبارات» document is published; research/calendar_rules.md §C3). */
export function demoGuidance(mode: TimetableExam['mode']): string[] {
  const base = ['احضر إلى القاعة قبل موعد الاختبار بـ 15 دقيقة على الأقل.', 'أحضر بطاقتك الجامعية أو افتح البطاقة الرقمية في التطبيق للتحقق من هويتك.']
  const end = 'لا تغادر القاعة قبل التسليم وإذن المراقب، والتزم بالهدوء حتى خروج زملائك.'
  if (mode === 'digital')
    return [...base, 'اشحن جهازك بنسبة 80% فأكثر وحدّث التطبيق قبل يوم الاختبار.', 'اتصل بشبكة الاختبارات في القاعة عند طلب المراقب، ولا تغلق التطبيق حتى التسليم.', end]
  if (mode === 'practical') return [...base, 'راجع تجارب المعمل وتقاريرها، والتزم بتعليمات السلامة داخل المعمل.', end]
  return [...base, 'أحضر أدوات الكتابة الخاصة بك، ولا تُدخل الأوراق أو الأجهزة إلا ما يسمح به المراقب.', end]
}

/* --------------------------------- Timetable ------------------------------ */
export type ExamMode = 'digital' | 'paper' | 'practical'
export type TimetableExam = Omit<ExamInfo, 'mode'> & { mode: ExamMode }

type Slot = { start: number; end: number }
const LAST_START_H = 17

/** Shift `start` (30-min steps) past the student's classes and already-placed exams that day;
 *  rolls to the next working day at 9:00 if the day is full. Same idea as data/student `avoidClasses`. */
function freeSlot(start: Date, durationMin: number, taken: Slot[]): Date {
  const d = new Date(start)
  for (let i = 0; i < 24; i++) {
    const end = d.getTime() + durationMin * 60000
    const busy = [
      ...classesOn(d.getDay()).map((c) => {
        const t = sessionTimes(c, d)
        return { start: t.start.getTime(), end: t.end.getTime() }
      }),
      ...taken,
    ].find((b) => d.getTime() < b.end && end > b.start)
    if (!busy) return d
    d.setTime(busy.end + 15 * 60000)
    const m = d.getMinutes()
    d.setMinutes(m === 0 || m === 30 ? m : m < 30 ? 30 : 60, 0, 0)
    if (d.getHours() >= LAST_START_H) {
      d.setDate(d.getDate() + 1)
      while (d.getDay() === 5 || d.getDay() === 6) d.setDate(d.getDate() + 1)
      d.setHours(9, 0, 0, 0)
    }
  }
  return d
}

let ttCache: { day: string; list: TimetableExam[] } | null = null

/** Full exam timetable (demo): the shared upcoming exams (data/student — single source of
 *  truth for their times) + the lab / general-course exams, placed around the student's
 *  classes and the other exams. Computed once per day so every screen agrees. */
export function examTimetable(): TimetableExam[] {
  const key = new Date().toDateString()
  if (ttCache && ttCache.day === key) return ttCache.list
  const base = upcomingExams()
  const taken: Slot[] = base.map((e) => ({ start: e.start.getTime(), end: examEnd(e).getTime() }))
  const place = (n: number, h: number, m: number, durationMin: number) => {
    const at = freeSlot(workday(n, h, m), durationMin, taken)
    taken.push({ start: at.getTime(), end: at.getTime() + durationMin * 60000 })
    return at
  }
  const extra: TimetableExam[] = [
    { id: 'netlab', code: 'COE352', title: 'معمل شبكات الحاسب', titleEn: 'Computer Networks Lab', type: 'الاختبار العملي', start: place(6, 11, 0, 90), durationMin: 90, room: '2101', seat: '7', mode: 'practical', instructor: 'مشرف المعمل' },
    { id: 'mplab', code: 'COE326', title: 'معمل أنظمة الميكروبروسيسور', titleEn: 'Microprocessors Systems Lab', type: 'الاختبار العملي', start: place(7, 10, 0, 90), durationMin: 90, room: '2103', seat: '11', mode: 'practical', instructor: 'مشرف المعمل' },
    { id: 'econ', code: 'IC103', title: 'النظام الاقتصادي في الإسلام', titleEn: 'Economic System in Islam', type: 'الاختبار الفصلي الثاني', start: place(9, 13, 0, 60), durationMin: 60, room: '5106', seat: '31', mode: 'paper', instructor: 'أستاذ المقرر' },
  ]
  const list = [...base, ...extra].sort((a, b) => a.start.getTime() - b.start.getTime())
  ttCache = { day: key, list }
  return list
}
export const examInfo = (id: string) => examTimetable().find((e) => e.id === id)

export const examEnd = (e: { start: Date; durationMin: number }) => new Date(e.start.getTime() + e.durationMin * 60000)

/** Attendance per course this semester (demo). */
export const ATTENDANCE: Record<string, number> = { COE351: 0.92, COE455: 0.88, COE325: 0.81, CS383: 0.95, COE352: 1, COE326: 0.9, IC103: 0.86 }

/* --------------------------------- Results -------------------------------- */
export interface MidtermResult {
  code: string
  title: string
  kind: 'theory' | 'lab'
  score: number
  outOf: number
  avg: number
  max: number
  posted: number // days ago
}
/** Midterm 1 results (demo). */
export const MIDTERM1: MidtermResult[] = [
  { code: 'COE351', title: 'شبكات الحاسب', kind: 'theory', score: 17.5, outOf: 20, avg: 14.2, max: 19.5, posted: 18 },
  { code: 'COE455', title: 'أمن الحاسب والشبكات', kind: 'theory', score: 16, outOf: 20, avg: 13.8, max: 19, posted: 16 },
  { code: 'COE325', title: 'أنظمة الميكروبروسيسور', kind: 'theory', score: 14.5, outOf: 20, avg: 12.9, max: 18.5, posted: 15 },
  { code: 'CS383', title: 'هندسة البرمجيات', kind: 'theory', score: 18.5, outOf: 20, avg: 15.1, max: 20, posted: 14 },
  { code: 'IC103', title: 'النظام الاقتصادي في الإسلام', kind: 'theory', score: 19, outOf: 20, avg: 16.4, max: 20, posted: 12 },
  { code: 'COE352', title: 'معمل شبكات الحاسب', kind: 'lab', score: 9, outOf: 10, avg: 7.8, max: 10, posted: 11 },
  { code: 'COE326', title: 'معمل أنظمة الميكروبروسيسور', kind: 'lab', score: 8, outOf: 10, avg: 7.1, max: 9.5, posted: 10 },
]

/* ------------------------- Readiness checklist (demo) --------------------- */
export interface ReadyItem {
  id: string
  title: string
  sub: string
}
export function readinessItems(mode: ExamMode): ReadyItem[] {
  const study: ReadyItem[] = [
    { id: 'review', title: 'راجعت موضوعات الاختبار', sub: 'الفصول المقررة ومحاضرات الأسابيع الأخيرة' },
    { id: 'practice', title: 'حللت أسئلة تدريبية', sub: 'نماذج سابقة وتمارين الكتاب' },
  ]
  const common: ReadyItem[] = [
    { id: 'id', title: 'جهزت البطاقة الجامعية', sub: 'أو البطاقة الرقمية في التطبيق' },
    { id: 'route', title: 'عرفت موقع القاعة والمسار إليها', sub: 'افتح الخريطة الداخلية قبل الموعد' },
  ]
  if (mode === 'digital')
    return [...study, { id: 'battery', title: 'شحنت الجهاز (80% فأكثر)', sub: 'الاختبار رقمي على جهازك أو جهاز القاعة' }, { id: 'update', title: 'حدّثت التطبيق وسجلت الدخول', sub: 'تجنّب التحديثات صباح يوم الاختبار' }, ...common]
  if (mode === 'practical') return [...study, { id: 'lab', title: 'راجعت تجارب المعمل', sub: 'الإجراءات والتقارير وتعليمات السلامة' }, ...common]
  return [...study, { id: 'tools', title: 'جهزت أدوات الكتابة', sub: 'أقلام وأدوات يسمح بها المراقب' }, ...common]
}

/* -------------------- Admin: other scheduled exams (demo) ------------------ */
export interface AdminExam {
  id: string
  code: string
  title: string
  start: Date
  durationMin: number
  room: string
  students: number
  mode: ExamMode
}
/** Demo cohort sizes per course (fictional). */
const COHORT_SIZE: Record<string, number> = { COE455: 31, COE325: 36, CS383: 40, COE352: 18, COE326: 17, IC103: 44 }

/** The other upcoming sessions of the same cohort — built from the SAME timetable the
 *  student screens use (examTimetable → upcomingExams), so times/rooms always agree. */
export function adminOtherExams(limit = 4): AdminExam[] {
  return examTimetable()
    .filter((e) => e.id !== 'net' && examEnd(e).getTime() > Date.now())
    .slice(0, limit)
    .map((e) => ({ id: e.id, code: e.code, title: e.title, start: e.start, durationMin: e.durationMin, room: e.room, students: COHORT_SIZE[e.code] ?? 30, mode: e.mode }))
}

export const MODE_LABEL: Record<ExamMode, string> = { digital: 'رقمي', paper: 'ورقي', practical: 'عملي' }

/** Proctor of the live session — a ROLE placeholder (no real or invented staff names). */
export const PROCTOR = { role: 'مراقب القاعة' }
