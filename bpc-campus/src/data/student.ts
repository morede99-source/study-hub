/* ============================================================================
   DEMO STUDENT — "Murad" (fictional). Every value in this file is
   ILLUSTRATIVE DEMO DATA except where a comment cites an official source.
   ========================================================================== */
import { PROGRAM, currentCourses, progress, courseByCode } from './studyplan'
import { addDays, demoExamStart, startOfDay, today } from '@/lib/time'

export const STUDENT = {
  firstName: 'مراد',
  fullName: 'مراد عبدالله',
  nameEn: 'Murad Abdullah',
  id: '441203117', // demo
  email: 's441203117@bpc.edu.sa', // demo format
  phone: '05X XXX XXXX',
  college: 'كلية الهندسة وتقنية المعلومات', // official name
  collegeId: 'eit',
  department: 'قسم هندسة الحاسب',
  program: PROGRAM.nameAr, // official
  level: 7,
  levelName: 'المستوى السابع',
  year: 'السنة الرابعة',
  semester: 'الفصل الدراسي الأول 1448 هـ',
  admitted: '1445 هـ',
  status: 'منتظم',
  campus: 'شطر الطلاب',
  advisor: 'المرشد الأكاديمي', // role placeholder — no real or invented staff names
  advisorPlaceId: 'advising-eit',
}

export const PROGRESS = progress() // completed / remaining credits, demo GPA

/* ------------------------------ Weekly schedule --------------------------- */
export interface ClassSession {
  id: string
  code: string
  title: string
  titleEn: string
  kind: 'lecture' | 'lab'
  day: 0 | 1 | 2 | 3 | 4 // 0 = Sunday … 4 = Thursday
  start: [number, number]
  end: [number, number]
  room: string // concept room code
  instructor: string // role placeholder (no real or invented staff names)
}

const C = (code: string) => courseByCode(code)!
const nameAr = (code: string) => (code === 'COE455' ? 'أمن الحاسب والشبكات' : C(code).name_ar)

const S = (id: string, code: string, kind: 'lecture' | 'lab', day: ClassSession['day'], start: [number, number], end: [number, number], room: string, instructor: string): ClassSession => ({
  id,
  code,
  title: nameAr(code),
  titleEn: C(code).name_en,
  kind,
  day,
  start,
  end,
  room,
  instructor,
})

export const SCHEDULE: ClassSession[] = [
  // Sunday
  S('s1', 'COE351', 'lecture', 0, [8, 0], [9, 15], '2111', 'أستاذ المقرر'),
  S('s2', 'COE325', 'lecture', 0, [9, 30], [10, 45], '2108', 'أستاذ المقرر'),
  S('s3', 'IC103', 'lecture', 0, [13, 0], [14, 40], '5106', 'أستاذ المقرر'),
  // Monday
  S('m1', 'CS383', 'lecture', 1, [8, 0], [9, 15], '2104', 'أستاذ المقرر'),
  S('m2', 'COE455', 'lecture', 1, [12, 0], [13, 15], '2109', 'أستاذ المقرر'),
  S('m3', 'COE326', 'lab', 1, [13, 30], [15, 20], '2103', 'مشرف المعمل'),
  // Tuesday
  S('t1', 'COE351', 'lecture', 2, [8, 0], [9, 15], '2111', 'أستاذ المقرر'),
  S('t2', 'COE325', 'lecture', 2, [9, 30], [10, 45], '2108', 'أستاذ المقرر'),
  S('t3', 'COE352', 'lab', 2, [11, 0], [12, 50], '2101', 'مشرف المعمل'),
  // Wednesday
  S('w1', 'CS383', 'lecture', 3, [8, 0], [9, 15], '2104', 'أستاذ المقرر'),
  S('w2', 'COE455', 'lecture', 3, [10, 0], [11, 15], '2109', 'أستاذ المقرر'),
  S('w3', 'IC103', 'lecture', 3, [11, 30], [13, 10], '5106', 'أستاذ المقرر'),
]

export const WEEKDAYS_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']

/** The study day to feature as "today": the real date on Sun–Thu, otherwise the next Sunday (labelled). */
export function studyDay(base = new Date()) {
  const d = startOfDay(base)
  const wd = d.getDay() // 0 Sun … 6 Sat
  if (wd <= 4) return { date: d, weekday: wd as ClassSession['day'], isToday: true }
  const add = wd === 5 ? 2 : 1
  return { date: addDays(d, add), weekday: 0 as const, isToday: false }
}

export function sessionTimes(s: ClassSession, date: Date) {
  const st = new Date(date)
  st.setHours(s.start[0], s.start[1], 0, 0)
  const en = new Date(date)
  en.setHours(s.end[0], s.end[1], 0, 0)
  return { start: st, end: en }
}

export function classesOn(weekday: number) {
  return SCHEDULE.filter((s) => s.day === weekday).sort((a, b) => a.start[0] * 60 + a.start[1] - (b.start[0] * 60 + b.start[1]))
}

/* ---------------------------------- Exams --------------------------------- */
export interface ExamInfo {
  id: string
  code: string
  title: string
  titleEn: string
  type: string // e.g. الاختبار الفصلي الثاني
  start: Date
  durationMin: number
  room: string
  seat: string
  mode: 'digital' | 'paper'
  instructor: string
}

/** Next study day (Sun–Thu) on or after today + n days. */
export function workday(n: number, h: number, m = 0): Date {
  const d = today(h, m, n)
  const wd = d.getDay()
  if (wd === 5) d.setDate(d.getDate() + 2)
  if (wd === 6) d.setDate(d.getDate() + 1)
  return d
}

/** Shift a start time forward (30-min steps) until it no longer overlaps that day's classes. */
function avoidClasses(start: Date, durationMin: number): Date {
  const d = new Date(start)
  for (let i = 0; i < 16; i++) {
    const end = d.getTime() + durationMin * 60000
    const clash = classesOn(d.getDay()).find((c) => {
      const t = sessionTimes(c, d)
      return d.getTime() < t.end.getTime() && end > t.start.getTime()
    })
    if (!clash) return d
    const t = sessionTimes(clash, d)
    d.setTime(t.end.getTime() + 15 * 60000)
    const m = d.getMinutes()
    d.setMinutes(m === 0 || m === 30 ? m : m < 30 ? 30 : 60, 0, 0)
  }
  return d
}

let examsCache: { day: string; list: ExamInfo[] } | null = null

/** Upcoming exams (demo). The first one is always "today" so the live demo is coherent.
 *  Times avoid the demo student's classes and weekends; computed once per day so all screens agree. */
export function upcomingExams(): ExamInfo[] {
  const key = new Date().toDateString()
  if (examsCache && examsCache.day === key) return examsCache.list
  const list = buildExams()
  examsCache = { day: key, list }
  return list
}

function buildExams(): ExamInfo[] {
  const first = avoidClasses(demoExamStart(), 60)
  const day = (n: number, h: number, m = 0) => avoidClasses(workday(n, h, m), 75)
  return [
    { id: 'net', code: 'COE351', title: 'شبكات الحاسب', titleEn: 'Computer Networks', type: 'الاختبار الفصلي الثاني', start: first, durationMin: 60, room: '2111', seat: '14', mode: 'digital', instructor: 'أستاذ المقرر' },
    { id: 'sec', code: 'COE455', title: 'أمن الحاسب والشبكات', titleEn: 'Computer and Network Security', type: 'الاختبار الفصلي الثاني', start: day(1, 12), durationMin: 75, room: '2109', seat: '9', mode: 'digital', instructor: 'أستاذ المقرر' },
    { id: 'mp', code: 'COE325', title: 'أنظمة الميكروبروسيسور', titleEn: 'Microprocessors Systems', type: 'الاختبار الفصلي الثاني', start: day(3, 9, 30), durationMin: 75, room: '2108', seat: '22', mode: 'paper', instructor: 'أستاذ المقرر' },
    { id: 'se', code: 'CS383', title: 'هندسة البرمجيات', titleEn: 'Software Engineering', type: 'الاختبار الفصلي الثاني', start: day(8, 8), durationMin: 75, room: '2104', seat: '5', mode: 'paper', instructor: 'أستاذ المقرر' },
  ]
}
export const examById = (id: string) => upcomingExams().find((e) => e.id === id)

export const CURRENT_COURSES = currentCourses()
