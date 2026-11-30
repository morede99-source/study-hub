/* ============================================================================
   CAMPUS LIFE — events, notifications, tasks. ILLUSTRATIVE DEMO DATA.
   Dates are relative to the real current date so the demo always looks live.
   Shared by Home, Notifications, Events, Assistant.
   ========================================================================== */
import { today as rawToday } from '@/lib/time'

/** Like today(h, m, offset) but never lands on Friday/Saturday (the Saudi weekend). */
function today(h: number, m = 0, offset = 0): Date {
  const d = rawToday(h, m, offset)
  const wd = d.getDay()
  if (offset > 0) {
    if (wd === 5) d.setDate(d.getDate() + 2)
    if (wd === 6) d.setDate(d.getDate() + 1)
  } else if (offset < 0) {
    // past items snap back to Thursday
    if (wd === 5) d.setDate(d.getDate() - 1)
    if (wd === 6) d.setDate(d.getDate() - 2)
  }
  return d
}

export type EventCategory = 'workshop' | 'activity' | 'seminar' | 'college' | 'career'
export const EVENT_CATEGORY_AR: Record<EventCategory, string> = {
  workshop: 'ورش عمل',
  activity: 'أنشطة طلابية',
  seminar: 'ندوات ومحاضرات',
  college: 'فعاليات الكليات',
  career: 'التوظيف والتدريب',
}

export interface CampusEvent {
  id: string
  title: string
  category: EventCategory
  start: Date
  end: Date
  placeId?: string // see PLACES in data/campus.ts
  room?: string
  organizer: string
  description: string
  seats: number
  registered: number
  tone: 'blue' | 'gold' | 'teal' | 'green' | 'indigo' | 'orange'
}

export function campusEvents(): CampusEvent[] {
  return [
    { id: 'ev-cyber', title: 'ورشة: أساسيات اختبار الاختراق الأخلاقي', category: 'workshop', start: today(13, 0, 1), end: today(15, 0, 1), room: '2102', organizer: 'قسم الأمن السيبراني', description: 'ورشة تطبيقية في معمل الأمن السيبراني تتناول مراحل اختبار الاختراق وأدوات الفحص الأساسية، مع تمارين عملية على بيئة معزولة.', seats: 30, registered: 24, tone: 'blue' },
    { id: 'ev-career', title: 'ملتقى التدريب التعاوني لطلاب الهندسة', category: 'career', start: today(10, 0, 3), end: today(13, 0, 3), placeId: 'activities-hall', organizer: 'قسم التخطيط المهني والتوجيه', description: 'لقاء مع جهات التدريب للتعريف بفرص التدريب التعاوني والصيفي، وآلية التقديم والمتطلبات الأكاديمية.', seats: 120, registered: 87, tone: 'gold' },
    { id: 'ev-research', title: 'ندوة: كتابة البحث العلمي ومهارات النشر', category: 'seminar', start: today(11, 0, 5), end: today(12, 30, 5), placeId: 'activities-hall', organizer: 'مركز البحث العلمي', description: 'ندوة تعريفية بمنهجيات البحث وتوثيق المراجع ومعايير النشر في المجلات المحكمة.', seats: 60, registered: 31, tone: 'teal' },
    { id: 'ev-sports', title: 'بطولة الكليات لتنس الطاولة — دور الثمانية', category: 'activity', start: today(16, 0, 6), end: today(18, 0, 6), placeId: 'activities-hall', organizer: 'الأندية الطلابية', description: 'منافسات بين فرق الكليات ضمن الأنشطة الرياضية للفصل الدراسي في قاعة الأنشطة. الحضور مفتوح لجميع الطلاب.', seats: 120, registered: 84, tone: 'green' },
    { id: 'ev-health', title: 'يوم التوعية الصحية', category: 'college', start: today(9, 0, 8), end: today(13, 0, 8), placeId: 'activities-hall', organizer: 'كلية العلوم الطبية التطبيقية', description: 'فحوصات توعوية مجانية وأركان تثقيفية يقدمها طلاب التمريض والعلاج الطبيعي تحت إشراف أعضاء هيئة التدريس.', seats: 300, registered: 96, tone: 'indigo' },
    { id: 'ev-ai', title: 'محاضرة: تطبيقات الذكاء الاصطناعي في الهندسة', category: 'seminar', start: today(12, 0, 10), end: today(13, 30, 10), room: '2112', organizer: 'كلية الهندسة وتقنية المعلومات', description: 'محاضرة عامة عن تطبيقات الذكاء الاصطناعي في الأنظمة المدمجة والشبكات والأمن السيبراني.', seats: 40, registered: 37, tone: 'orange' },
  ]
}
export const eventById = (id: string) => campusEvents().find((e) => e.id === id)

export type NoticeKind = 'exam' | 'academic' | 'finance' | 'event' | 'campus'
export const NOTICE_KIND_AR: Record<NoticeKind, string> = {
  exam: 'الاختبارات',
  academic: 'الأكاديمية',
  finance: 'المالية',
  event: 'الفعاليات',
  campus: 'الحرم الجامعي',
}
export interface CampusNotice {
  id: string
  kind: NoticeKind
  title: string
  body: string
  at: Date
  urgent?: boolean
  link?: { tab: 'home' | 'map' | 'exams' | 'assistant' | 'profile'; screen: string; params?: Record<string, any> }
}

export function campusNotices(): CampusNotice[] {
  return [
    { id: 'n-exam', kind: 'exam', title: 'تذكير: اختبار شبكات الحاسب اليوم', body: 'الاختبار الفصلي الثاني لمقرر COE351 في القاعة 2111 — مبنى 2، الدور الأول. احضر قبل الموعد بـ 15 دقيقة.', at: today(7, 30), urgent: true, link: { tab: 'exams', screen: 'examDetail', params: { id: 'net' } } },
    { id: 'n-room', kind: 'academic', title: 'تغيير قاعة محاضرة COE455', body: 'محاضرة أمن الحاسب والشبكات يوم الأربعاء تُعقد في القاعة 2109 بدلاً من 2106.', at: today(18, 20, -1), link: { tab: 'map', screen: 'room', params: { code: '2109' } } },
    { id: 'n-fee', kind: 'finance', title: 'موعد القسط القادم', body: 'يستحق القسط الثالث من رسوم الفصل خلال 10 أيام. يجب سداد كامل رسوم الفصل قبل تنزيل جدول الفصل التالي.', at: today(10, 0, -1), link: { tab: 'profile', screen: 'finance' } },
    { id: 'n-survey', kind: 'academic', title: 'استبانة تقييم المقررات متاحة', body: 'شارك برأيك في تقييم مقررات الفصل الحالي. تستغرق الاستبانة 3 دقائق.', at: today(9, 15, -2), link: { tab: 'home', screen: 'feedback', params: { type: 'rating' } } },
    { id: 'n-event', kind: 'event', title: 'ملتقى التدريب التعاوني', body: 'التسجيل مفتوح لملتقى التدريب التعاوني لطلاب الهندسة في قاعة الأنشطة.', at: today(12, 0, -2), link: { tab: 'home', screen: 'event', params: { id: 'ev-career' } } },
    { id: 'n-lib', kind: 'campus', title: 'غرف المذاكرة الجماعية', body: 'يمكنك الآن حجز غرف المذاكرة الجماعية في المكتبة المركزية مسبقاً من التطبيق.', at: today(8, 40, -3), link: { tab: 'home', screen: 'library' } },
    { id: 'n-parking', kind: 'campus', title: 'أعمال صيانة في مواقف P2', body: 'تُغلق أجزاء من مواقف الزوار (P2) مؤقتاً. يرجى استخدام مواقف الطلاب (P1).', at: today(7, 50, -4), link: { tab: 'map', screen: 'map' } },
  ]
}

export interface StudentTask {
  id: string
  title: string
  course?: string
  due: Date
  kind: 'assignment' | 'lab' | 'survey' | 'admin'
}
export function studentTasks(): StudentTask[] {
  return [
    { id: 't-sec', title: 'تسليم الواجب الثالث: تحليل ثغرات الشبكة', course: 'COE455', due: today(23, 59, 1), kind: 'assignment' },
    { id: 't-lab', title: 'تقرير معمل الميكروبروسيسور — التجربة 6', course: 'COE326', due: today(12, 0, 2), kind: 'lab' },
    { id: 't-survey', title: 'استبانة تقييم المقررات', due: today(23, 59, 6), kind: 'survey' },
    { id: 't-advisor', title: 'موعد الإرشاد الأكاديمي لتسجيل الفصل القادم', due: today(11, 0, 4), kind: 'admin' },
  ]
}
