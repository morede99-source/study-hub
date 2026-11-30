/* ============================================================================
   OFFICIAL STUDY PLAN — Computer Engineering (COE), College of Engineering & IT
   Source: https://www.bpc.edu.sa/pdf_docs/eit/eit_program_curriculum.pdf
   (linked as «منهج البرنامج» on https://www.bpc.edu.sa/ar/colleges_arabic/eitcollege_arabic/eit_ar_ce)
   Transcribed verbatim into studyplan_ce.official.json (course codes, names,
   credit hours, prerequisites). Total: 162 credit hours.

   The demo student's progress (which courses are completed, grades, the
   elective chosen) is ILLUSTRATIVE DEMO DATA layered on top of the official plan.
   ========================================================================== */
import raw from './studyplan_ce.official.json'

export interface PlanCourse {
  code: string
  name_en: string
  name_ar: string
  credits: number
  theory?: number
  practical?: number
  prereqs: string[]
  coreqs?: string[]
}
export interface PlanLevel {
  level: number
  title: string
  year?: number
  term?: string
  option?: 'A' | 'B'
  total_credits_stated?: number
  courses: PlanCourse[]
}

export const PLAN_SOURCE = {
  url: 'https://www.bpc.edu.sa/pdf_docs/eit/eit_program_curriculum.pdf',
  page: 'https://www.bpc.edu.sa/ar/colleges_arabic/eitcollege_arabic/eit_ar_ce',
  label: 'منهج برنامج هندسة الحاسب — bpc.edu.sa',
}

export const PROGRAM = {
  nameAr: 'برنامج بكالوريوس في هندسة الحاسب',
  nameEn: 'Computer Engineering (COE) Program',
  degreeAr: 'بكالوريوس العلوم في هندسة الحاسب',
  totalCredits: (raw as any).total_credits as number, // 162
  semesters: 10,
  years: 5,
  minGpa: '2.00 من 5.00',
  categories: (raw as any).category_totals as { category_en: string; credits: number; percentage: string }[],
}

export const CATEGORY_AR: Record<string, string> = {
  'Buraydah Private Colleges Core Courses': 'متطلبات الكليات',
  'College of Engineering and Information Technology Core Courses': 'متطلبات كلية الهندسة وتقنية المعلومات',
  'Computer Programs Core Courses': 'متطلبات برامج الحاسب',
  'Computer Engineering Program Core Courses': 'متطلبات برنامج هندسة الحاسب الإجبارية',
  'Computer Engineering Program Elective Courses': 'مقررات اختيارية في هندسة الحاسب',
}

const allLevels = (raw as any).levels as PlanLevel[]
/** Semesters 1–8 (common to all students). */
export const CORE_LEVELS: PlanLevel[] = allLevels.filter((l) => !l.option)
/** Fifth year — Option (A) Summer Training / Option (B) CO-OP (official alternatives). */
export const OPTION_A: PlanLevel[] = allLevels.filter((l) => l.option === 'A')
export const OPTION_B: PlanLevel[] = allLevels.filter((l) => l.option === 'B')
export const ELECTIVES: PlanCourse[] = (raw as any).elective_courses as PlanCourse[]

export const SEMESTER_AR = ['الفصل الأول', 'الفصل الثاني', 'الفصل الثالث', 'الفصل الرابع', 'الفصل الخامس', 'الفصل السادس', 'الفصل السابع', 'الفصل الثامن', 'الفصل التاسع', 'الفصل العاشر']
export const YEAR_AR = ['السنة الأولى', 'السنة الثانية', 'السنة الثالثة', 'السنة الرابعة', 'السنة الخامسة']

const COURSE_INDEX = new Map<string, PlanCourse>()
;[...allLevels.flatMap((l) => l.courses), ...ELECTIVES].forEach((c) => {
  if (!c.code.endsWith('xxx') && !COURSE_INDEX.has(c.code)) COURSE_INDEX.set(c.code, c)
})
export const courseByCode = (code: string) => COURSE_INDEX.get(code.toUpperCase().replace(/\s+/g, ''))
export const ALL_COURSES = [...COURSE_INDEX.values()]

/* ----------------------- Demo student progress (DEMO) --------------------- */
export type CourseStatus = 'completed' | 'in-progress' | 'remaining'

/** The demo student is in semester 7 and took COE455 as «COE Optional (I)». */
export const CURRENT_LEVEL = 7
export const CHOSEN_ELECTIVES: Record<string, string> = { '7:COE Optional (I)': 'COE455' }

const GRADES = ['A+', 'A', 'B+', 'A', 'A+', 'B+', 'B', 'A', 'B+', 'A+', 'A', 'C+', 'A', 'B+']
const POINTS: Record<string, number> = { 'A+': 5, A: 4.75, 'B+': 4.5, B: 4, 'C+': 3.5, C: 3, 'D+': 2.5, D: 2, F: 1 }

export interface StudentCourse extends PlanCourse {
  level: number
  status: CourseStatus
  grade?: string // demo
  slotName?: string // for electives: the plan slot label
}

/** The official plan (semesters 1–8 + Option A) annotated with the demo student's status. */
export function studentPlan(): { level: number; title: string; courses: StudentCourse[] }[] {
  let gi = 0
  const levels = [...CORE_LEVELS, ...OPTION_A]
  return levels.map((l) => {
    return {
      level: l.level,
      title: l.term === 'summer' ? 'الفصل الصيفي — التدريب الصيفي' : l.title,
      courses: l.courses.map((c) => {
        const status: CourseStatus = l.option ? 'remaining' : l.level < CURRENT_LEVEL ? 'completed' : l.level === CURRENT_LEVEL ? 'in-progress' : 'remaining'
        const chosen = CHOSEN_ELECTIVES[`${l.level}:${c.name_en}`]
        const base: PlanCourse = chosen ? { ...(courseByCode(chosen) as PlanCourse), name_ar: 'أمن الحاسب والشبكات' } : c
        return {
          ...base,
          level: l.level,
          status,
          grade: status === 'completed' ? GRADES[gi++ % GRADES.length] : undefined,
          slotName: chosen ? c.name_ar || c.name_en : undefined,
        }
      }),
    }
  })
}

export function progress() {
  const plan = studentPlan()
  const all = plan.flatMap((l) => l.courses)
  const completed = all.filter((c) => c.status === 'completed').reduce((s, c) => s + c.credits, 0)
  const inProgress = all.filter((c) => c.status === 'in-progress').reduce((s, c) => s + c.credits, 0)
  const total = PROGRAM.totalCredits
  const graded = all.filter((c) => c.grade)
  const pts = graded.reduce((s, c) => s + POINTS[c.grade!] * c.credits, 0)
  const hrs = graded.reduce((s, c) => s + c.credits, 0)
  return {
    total,
    completed,
    inProgress,
    remaining: total - completed,
    remainingAfterCurrent: total - completed - inProgress,
    percent: completed / total,
    gpa: Math.round((pts / hrs) * 100) / 100, // demo
  }
}

/** Courses the demo student is taking this semester (semester 7). */
export function currentCourses(): StudentCourse[] {
  return studentPlan().find((l) => l.level === CURRENT_LEVEL)!.courses
}
