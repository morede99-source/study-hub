import { registerSearch, type SearchItem } from '@/lib/search'
import { ALL_COURSES } from '@/data/studyplan'
import { AcademicHome } from './AcademicHome'
import { StudyPlan } from './StudyPlan'
import { CoursePeek } from './CoursePeek'
import { CourseScreen } from './CourseScreen'
import { Schedule } from './Schedule'
import { Attendance } from './Attendance'
import { AcademicCalendar } from './Calendar'
import { Programs, ProgramScreen } from './Programs'
import { CheckInSheet } from './checkin'
import { PROGRAMS, collegeById, nameAr, statusOf, planEntry, hasOfficialAr, docsOf } from './data'

export const academicScreens = {
  academic: AcademicHome,
  studyPlan: StudyPlan,
  course: CourseScreen,
  schedule: Schedule,
  attendance: Attendance,
  calendar: AcademicCalendar,
  programs: Programs,
  program: ProgramScreen,
  // sheets (opened with nav.openSheet)
  academicCoursePeek: CoursePeek,
  academicCheckIn: CheckInSheet,
}

/* ------------------------------ Smart search ------------------------------ */
const STATUS_AR: Record<string, string> = { completed: 'مكتمل', 'in-progress': 'تدرسه الآن', remaining: 'متبقٍ', elective: 'اختياري' }

registerSearch(() => {
  const items: SearchItem[] = [
    { id: 'page:academic', kind: 'page', title: 'السجل الأكاديمي', subtitle: 'المعدل · الساعات المنجزة · مقررات الفصل', keywords: ['سجل', 'السجل الاكاديمي', 'معدل', 'معدلي', 'المعدل التراكمي', 'ساعات', 'gpa', 'transcript', 'academic record'], action: { tab: 'profile', screen: 'academic' }, weight: 12 },
    { id: 'page:studyplan', kind: 'page', title: 'الخطة الدراسية — هندسة الحاسب', subtitle: '162 ساعة · 10 فصول · خريطة المتطلبات', keywords: ['خطة', 'الخطة الدراسية', 'خطتي', 'متطلبات', 'متطلب سابق', 'التخرج', 'كم باقي', 'study plan', 'curriculum', 'prerequisite', 'degree plan'], action: { tab: 'profile', screen: 'studyPlan' }, weight: 14 },
    { id: 'page:schedule', kind: 'page', title: 'جدولي الدراسي', subtitle: 'محاضرات اليوم والأسبوع مع القاعات', keywords: ['جدول', 'جدولي', 'محاضرات', 'محاضراتي', 'محاضرة', 'كلاس', 'وين محاضرتي', 'schedule', 'timetable', 'classes'], action: { tab: 'profile', screen: 'schedule' }, weight: 14 },
    { id: 'page:attendance', kind: 'page', title: 'الحضور والغياب', subtitle: 'تسجيل الحضور الذكي · نسبة الحضور وحد الحرمان 75%', keywords: ['حضور', 'غياب', 'غيابي', 'حرمان', 'محروم', 'نسبة الحضور', 'تسجيل الحضور', 'سجل حضوري', 'تحضير', 'check in', 'attendance', 'absence'], action: { tab: 'profile', screen: 'attendance' }, weight: 12 },
    { id: 'page:calendar', kind: 'page', title: 'التقويم الأكاديمي', subtitle: 'الحذف والإضافة · الاعتذار · الاختبارات النهائية · الإجازات', keywords: ['تقويم', 'التقويم', 'اجازة', 'إجازة', 'حذف واضافة', 'الحذف والإضافة', 'اعتذار', 'بداية الدراسة', 'نهاية الفصل', 'calendar', 'holiday'], action: { tab: 'profile', screen: 'calendar' }, weight: 12 },
    { id: 'page:programs', kind: 'page', title: 'الكليات والبرامج الأكاديمية', subtitle: `4 كليات · ${PROGRAMS.length} برنامجاً للبكالوريوس في العام 1448هـ`, keywords: ['كليات', 'تخصصات', 'برامج', 'التخصصات المتاحة', 'نسب القبول', 'majors', 'programs', 'colleges'], action: { tab: 'profile', screen: 'programs' }, weight: 10 },
  ]
  for (const c of ALL_COURSES) {
    const st = statusOf(c.code)
    const e = planEntry(c.code)
    items.push({
      id: `course:${c.code}`,
      kind: 'course',
      title: `${nameAr(c)} · ${c.code}`,
      subtitle: `${c.name_en} · ${c.credits} س${e ? ` · ${e.semester.label}` : ''}${st ? ` · ${STATUS_AR[st]}` : ''}`,
      keywords: [c.code, c.code.replace(/(\D+)(\d+)/, '$1 $2'), c.name_en, c.name_ar, hasOfficialAr(c) ? '' : nameAr(c), 'مقرر', 'مادة'].filter(Boolean),
      action: { tab: 'profile', screen: 'course', params: { code: c.code } },
      weight: st === 'in-progress' ? 6 : 2,
    })
  }
  for (const p of PROGRAMS) {
    const col = collegeById(p.college)!
    items.push({
      id: `program:${p.id}`,
      kind: 'program',
      title: p.name,
      subtitle: `${col.name} · بكالوريوس · ${p.years} سنوات${docsOf(p.id).length ? ' · الخطة منشورة (PDF)' : ''}`,
      keywords: [p.nameEn, col.short, col.nameEn, 'تخصص', 'برنامج', 'قسم', p.gender],
      action: { tab: 'profile', screen: 'program', params: { id: p.id } },
      weight: p.mine ? 8 : 4,
    })
  }
  return items
})
