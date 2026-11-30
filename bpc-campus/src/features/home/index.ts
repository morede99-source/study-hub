import { registerSearch, type SearchAction, type SearchItem } from '@/lib/search'
import { ALL_COURSES } from '@/data/studyplan'
import { CURRENT_COURSES } from '@/data/student'
import { campusEvents, EVENT_CATEGORY_AR } from '@/data/campuslife'
import { fmtDayMonth, fmtTime } from '@/lib/time'
import { CAMPUS } from '@/data/campus'
import { HomeScreen } from './HomeScreen'
import { SearchScreen, creditsLabel } from './SearchScreen'
import { NotificationsScreen } from './NotificationsScreen'
import { MoreScreen } from './MoreScreen'
import { NOTICE_META, notices } from './shared'

export const homeScreens = {
  home: HomeScreen,
  search: SearchScreen,
  notifications: NotificationsScreen,
  more: MoreScreen,
}

/* ============================================================================
   Smart search — app pages (every major screen in the screen contract),
   announcements, events and study-plan courses.
   Screens whose owners already register a page item (exams, assistant, map,
   accessibility, services, directory, contact, feedback, faq) are not repeated.
   ========================================================================== */
const page = (id: string, title: string, subtitle: string, action: SearchAction, keywords: string[], weight = 6): SearchItem => ({
  id: `page:${id}`,
  kind: 'page',
  title,
  subtitle,
  keywords,
  action,
  weight,
})
const home = (screen: string, params?: Record<string, any>): SearchAction => ({ tab: 'home', screen, params })

registerSearch((): SearchItem[] => {
  const items: SearchItem[] = [
    /* home */
    page('notifications', 'الإشعارات', 'تنبيهات الاختبارات والجدول والرسوم والفعاليات', home('notifications'), ['اشعارات', 'إشعار', 'تنبيهات', 'تنبيه', 'notifications', 'alerts'], 7),
    page('more', 'كل الخدمات', 'جميع خدمات التطبيق في مكان واحد', home('more'), ['الخدمات', 'كل الخدمات', 'المزيد', 'more', 'services', 'menu', 'قائمة']),
    page('search', 'البحث الذكي', 'ابحث عن قاعة أو مبنى أو إدارة أو مقرر', home('search'), ['بحث', 'ابحث', 'search']),
    /* map */
    page('wayfinding-exam', 'الاتجاهات إلى قاعة الاختبار', `من ${CAMPUS.youAreHere.label} إلى القاعة 2111 خطوة بخطوة`, { tab: 'map', screen: 'wayfinding', params: { code: '2111' }, present: true }, ['اتجاهات', 'مسار', 'خذني', 'وصلني', 'كيف اروح', 'وين اروح', 'directions', 'navigate', 'route'], 7),
    page('floorplan-eit', 'مخطط الدور الأول — مبنى الهندسة', 'مبنى 2 · القاعات 2101–2112', { tab: 'map', screen: 'floorPlan', params: { building: 2, level: 1 } }, ['مخطط', 'الدور الأول', 'floor plan', 'مبنى 2', 'الهندسة'], 3),
    /* exams */
    page('exam-today', 'اختبار اليوم: شبكات الحاسب', 'COE351 · القاعة 2111 · الاختبار الفصلي الثاني', { tab: 'exams', screen: 'examDetail', params: { id: 'net' } }, ['اختبار اليوم', 'عندي اختبار', 'امتحان اليوم', 'COE351', 'شبكات'], 9),
    /* academic */
    page('academic', 'السجل الأكاديمي', 'المعدل، الساعات المنجزة، المقررات الحالية', home('academic'), ['السجل', 'الأكاديمي', 'معدل', 'المعدل التراكمي', 'gpa', 'درجات', 'كشف درجات', 'transcript', 'record'], 8),
    page('studyPlan', 'الخطة الدراسية', 'خطة هندسة الحاسب الرسمية · 162 ساعة معتمدة', home('studyPlan'), ['خطة', 'الخطة الدراسية', 'خطتي', 'المقررات المتبقية', 'متطلبات', 'study plan', 'curriculum', 'تخرج'], 8),
    page('schedule', 'جدولي الدراسي', 'محاضرات الأسبوع والقاعات والمحاضرين', home('schedule'), ['جدول', 'جدولي', 'محاضرات', 'محاضرة', 'المحاضرة الجاية', 'schedule', 'timetable', 'classes'], 9),
    page('attendance', 'الحضور والغياب', 'نسب الحضور لكل مقرر وحد الحرمان', home('attendance'), ['حضور', 'غياب', 'حرمان', 'نسبة الحضور', 'غيابي', 'attendance', 'absence'], 7),
    page('calendar', 'التقويم الأكاديمي', 'مواعيد الفصل والإجازات والاختبارات النهائية', home('calendar'), ['تقويم', 'التقويم', 'إجازة', 'اجازة', 'مواعيد', 'calendar', 'holiday'], 7),
    page('programs', 'الكليات والبرامج الأكاديمية', 'الكليات الأربع وبرامج البكالوريوس والدراسات العليا', home('programs'), ['كليات', 'برامج', 'تخصصات', 'تخصص', 'بكالوريوس', 'ماجستير', 'programs', 'majors', 'colleges'], 6),
    /* finance */
    page('finance', 'الرسوم الدراسية', 'الرسوم والأقساط والمنحة الجزئية', home('finance'), ['رسوم', 'الرسوم', 'سداد', 'أقساط', 'قسط', 'فلوس', 'منحة', 'دفع', 'fees', 'tuition', 'payment'], 9),
    page('payment', 'طرق السداد', 'كيف أسدد الرسوم الدراسية', home('payment'), ['طريقة السداد', 'سداد', 'دفع', 'تحويل', 'الصندوق', 'pay'], 6),
    page('paymentProof', 'إرفاق إثبات السداد', 'ارفع إيصال التحويل أو السداد', home('paymentProof'), ['إيصال', 'ايصال', 'إثبات', 'اثبات السداد', 'receipt', 'proof'], 6),
    /* extras */
    page('digitalId', 'الهوية الجامعية الرقمية', 'بطاقتك الرقمية مع رمز QR', { tab: 'home', screen: 'digitalId', present: true }, ['هوية', 'بطاقة', 'بطاقة جامعية', 'الرقم الجامعي', 'qr', 'id card', 'student id'], 8),
    page('library', 'المكتبة المركزية', 'البحث عن الكتب وحجز غرف المذاكرة', home('library'), ['مكتبة', 'كتب', 'كتاب', 'إعارة', 'غرفة مذاكرة', 'حجز غرفة', 'library', 'books'], 6),
    page('lostFound', 'المفقودات والمعثورات', 'أبلغ عن مفقود أو ابحث عن غرض', home('lostFound'), ['مفقودات', 'ضايع', 'ضاع', 'فقدت', 'لقيت', 'lost', 'found'], 6),
    page('events', 'فعاليات الحرم', 'الورش والندوات والأنشطة الطلابية', home('events'), ['فعاليات', 'فعالية', 'ورش', 'ورشة', 'ندوة', 'أنشطة', 'events', 'workshop'], 7),
    page('career', 'التدريب والتوظيف', 'التدريب التعاوني والفرص الوظيفية', home('career'), ['تدريب', 'تعاوني', 'وظائف', 'وظيفة', 'توظيف', 'career', 'internship', 'coop'], 6),
    page('newStudent', 'دليل الطالب الجديد', 'خطوات أسبوعك الأول في الكليات', home('newStudent'), ['طالب جديد', 'مستجد', 'دليل', 'أول يوم', 'orientation', 'freshman'], 6),
    /* profile */
    page('profile', 'حسابي', 'بياناتك الأكاديمية والشخصية', { tab: 'profile', screen: 'profile' }, ['حسابي', 'ملفي', 'الملف الشخصي', 'بياناتي', 'profile', 'account'], 5),
    page('settings', 'الإعدادات', 'المظهر والإشعارات واللغة', home('settings'), ['إعدادات', 'اعدادات', 'الوضع الليلي', 'المظهر', 'إشعارات', 'settings', 'dark mode'], 5),
    page('about', 'عن التطبيق', 'BPC CAMPUS ومصادر البيانات', home('about'), ['عن', 'حول', 'المصادر', 'about', 'version'], 3),
  ]

  /* announcements */
  for (const n of notices()) {
    items.push({
      id: `notice:${n.id}`,
      kind: 'announcement',
      title: n.title,
      subtitle: `${NOTICE_META[n.kind].label} · ${n.body}`,
      keywords: [n.body, NOTICE_META[n.kind].label, 'إعلان', 'تنبيه'],
      action: n.link ?? home('notifications'),
      weight: n.urgent ? 6 : 2,
    })
  }

  /* events */
  for (const e of campusEvents()) {
    items.push({
      id: `event:${e.id}`,
      kind: 'event',
      title: e.title,
      subtitle: `${EVENT_CATEGORY_AR[e.category]} · ${fmtDayMonth(e.start)} · ${fmtTime(e.start)} · ${e.organizer}`,
      keywords: [e.organizer, EVENT_CATEGORY_AR[e.category], e.description, 'فعالية'],
      action: home('event', { id: e.id }),
      weight: 3,
    })
  }

  /* courses of the official Computer Engineering plan */
  const current = new Map(CURRENT_COURSES.map((c) => [c.code, c]))
  for (const c of ALL_COURSES) {
    const nameAr = current.get(c.code)?.name_ar || c.name_ar
    items.push({
      id: `course:${c.code}`,
      kind: 'course',
      title: `${c.code} · ${nameAr || c.name_en}`,
      subtitle: `${creditsLabel(c.credits)}${current.has(c.code) ? ' · تدرسه هذا الفصل' : ''}${nameAr ? '' : ' · مقرر اختياري'}`,
      keywords: [c.code, c.code.replace(/(\D+)(\d+)/, '$1 $2'), c.name_en, nameAr ?? '', 'مقرر', 'مادة', 'course'],
      action: home('course', { code: c.code }),
      weight: current.has(c.code) ? 9 : 2,
    })
  }
  return items
})
