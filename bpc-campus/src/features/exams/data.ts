/* ============================================================================
   Exams feature data.
   - OFFICIAL texts (rules) are transcribed from bpc.edu.sa documents and carry
     their source; everything else here is ILLUSTRATIVE DEMO DATA.
   ========================================================================== */
import { upcomingExams, type ExamInfo } from '@/data/student'
import { addDays, startOfDay } from '@/lib/time'

/* ------------------------------ Official sources -------------------------- */
export const SRC_BYLAWS = {
  tag: 'bpc.edu.sa',
  doc: 'القواعد التنفيذية للائحة الدراسة والاختبارات',
  url: 'https://www.bpc.edu.sa/images/academia/centers/admission/admission_department/7-StudyExaminationBylaws_ar.pdf',
}
export const SRC_CONDUCT = {
  tag: 'bpc.edu.sa',
  doc: 'قواعد السلوك والانضباط الطالبي بكليات بريدة الأهلية',
  url: 'https://www.bpc.edu.sa/pdf_docs/arts/rules_of_conduct.pdf',
}

export interface OfficialRule {
  id: string
  title: string
  text: string
  ref: string
  src: typeof SRC_BYLAWS
}

/** Verbatim quotes (checked against the rendered PDF pages). */
export const OFFICIAL_RULES: OfficialRule[] = [
  {
    id: 'entry',
    title: 'الدخول إلى الاختبار والخروج منه',
    text: 'لا يسمح للطالب بدخول الاختبار النهائي بعد خروج أول طالب من الاختبار، كما لا يسمح له بالخروج من الاختبار قبل مضي نصف مدة الاختبار المعتمدة.',
    ref: 'القاعدة التنفيذية للمادة الثلاثين — البند 4',
    src: SRC_BYLAWS,
  },
  {
    id: 'items',
    title: 'المواد والأجهزة الممنوعة',
    text: 'تجنب المخالفات المنصوص عليها في هذه القواعد كمحاولة الغش أو الشروع فيه أو المساعدة عليه بأية صورة من الصور، أو انتحال شخصية، أو التزوير، أو إدخال مواد، أو أجهزة ممنوعة في قاعة الاختبار أو المعامل وغيرها أيا كان نمط التعلم، مما يستوجب عقوبة تأديبية وفق القواعد.',
    ref: 'المادة الثامنة والثلاثون — البند 4',
    src: SRC_CONDUCT,
  },
  {
    id: 'proctor',
    title: 'الالتزام بإرشادات المراقب',
    text: 'التقيد بالإرشادات التي يوجهها المراقب في قاعة الاختبارات أو المعامل، وعدم الإخلال بالهدوء أثناء أداء الاختبارات.',
    ref: 'المادة الثامنة والثلاثون — البند 5',
    src: SRC_CONDUCT,
  },
  {
    id: 'absence',
    title: 'الغياب عن الاختبار النهائي',
    text: 'الطالب الغائب عن الاختبار النهائي تكون درجته صفراً في اختبار المقرر الدراسي الذي يغيب عنه، ويحسب تقديره في ذلك المقرر الدراسي على أساس درجات الأعمال الفصلية التي حصل عليها.',
    ref: 'المادة الحادية والثلاثون',
    src: SRC_BYLAWS,
  },
  {
    id: 'attendance',
    title: 'الحرمان بسبب الغياب',
    text: 'يحرم من دخول الاختبار النهائي إذا قلت نسبة حضوره عن (75%) من غير عذر من إجمالي مجموع ساعات الاتصال لجميع أنشطة المقرر، ويعد الطالب الذي حرم من دخول الاختبار بسبب الغياب راسباً في المقرر الدراسي، ويرصد له تقدير «ح» أو (DN).',
    ref: 'القاعدة التنفيذية للمادة الرابعة عشرة',
    src: SRC_BYLAWS,
  },
]
export const ruleById = (id: string) => OFFICIAL_RULES.find((r) => r.id === id)!

/** Official minimum attendance to sit the final exam (القاعدة التنفيذية للمادة 14). */
export const MIN_ATTENDANCE = 0.75

/** Operational guidance suggested by the prototype (NOT official). */
export function demoGuidance(mode: TimetableExam['mode']): string[] {
  const base = ['احضر إلى القاعة قبل موعد الاختبار بـ 15 دقيقة على الأقل.', 'أحضر بطاقتك الجامعية أو افتح البطاقة الرقمية في التطبيق للتحقق من هويتك.']
  if (mode === 'digital')
    return [...base, 'اشحن جهازك بنسبة 80% فأكثر وحدّث التطبيق قبل يوم الاختبار.', 'اتصل بشبكة الاختبارات في القاعة عند طلب المراقب، ولا تغلق التطبيق حتى التسليم.']
  if (mode === 'practical') return [...base, 'راجع تجارب المعمل وتقاريرها، والتزم بتعليمات السلامة داخل المعمل.']
  return [...base, 'أحضر أدوات الكتابة الخاصة بك، ولا تُدخل الأوراق أو الأجهزة إلا ما يسمح به المراقب.']
}

/* --------------------------------- Timetable ------------------------------ */
export type ExamMode = 'digital' | 'paper' | 'practical'
export type TimetableExam = Omit<ExamInfo, 'mode'> & { mode: ExamMode }

/** A study day `n` days from today at hh:mm, skipping Friday/Saturday. */
function schoolDay(n: number, h: number, m = 0) {
  let d = addDays(startOfDay(new Date()), n)
  while (d.getDay() === 5 || d.getDay() === 6) d = addDays(d, 1)
  d.setHours(h, m, 0, 0)
  return d
}

/** Full exam timetable (demo): the shared upcoming exams + lab/other courses. */
export function examTimetable(): TimetableExam[] {
  const extra: TimetableExam[] = [
    { id: 'netlab', code: 'COE352', title: 'معمل شبكات الحاسب', titleEn: 'Computer Networks Lab', type: 'الاختبار العملي', start: schoolDay(6, 11), durationMin: 90, room: '2101', seat: '7', mode: 'practical', instructor: 'م. فهد العتيبي' },
    { id: 'mplab', code: 'COE326', title: 'معمل أنظمة الميكروبروسيسور', titleEn: 'Microprocessors Systems Lab', type: 'الاختبار العملي', start: schoolDay(7, 13, 30), durationMin: 90, room: '2103', seat: '11', mode: 'practical', instructor: 'م. خالد إبراهيم' },
    { id: 'econ', code: 'IC103', title: 'النظام الاقتصادي في الإسلام', titleEn: 'Economic System in Islam', type: 'الاختبار الفصلي الثاني', start: schoolDay(9, 13), durationMin: 60, room: '5106', seat: '31', mode: 'paper', instructor: 'د. عبدالرحمن الصالح' },
  ]
  return [...upcomingExams(), ...extra].sort((a, b) => a.start.getTime() - b.start.getTime())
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
export function adminOtherExams(): AdminExam[] {
  const list: AdminExam[] = [
    { id: 'os', code: 'CS222', title: 'أنظمة التشغيل', start: schoolDay(0, 13), durationMin: 60, room: '2105', students: 42, mode: 'digital' },
    { id: 'asm', code: 'COE224', title: 'لغة التجميع', start: schoolDay(1, 9), durationMin: 75, room: '2004', students: 36, mode: 'digital' },
    { id: 'el', code: 'EE312', title: 'إلكترونيات (1)', start: schoolDay(1, 11), durationMin: 90, room: '2110', students: 40, mode: 'paper' },
    { id: 'sec', code: 'COE455', title: 'أمن الحاسب والشبكات', start: schoolDay(2, 12), durationMin: 75, room: '2109', students: 31, mode: 'digital' },
  ]
  return list.sort((a, b) => a.start.getTime() - b.start.getTime())
}

export const MODE_LABEL: Record<ExamMode, string> = { digital: 'رقمي', paper: 'ورقي', practical: 'عملي' }

/** Demo proctor for the live session (fictional). */
export const PROCTOR = { name: 'أ. ناصر الحربي', role: 'مراقب القاعة' }
