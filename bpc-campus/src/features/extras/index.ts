import { registerSearch, type SearchItem } from '@/lib/search'
import { CATALOG, TOPIC_AR, foundItems, opportunities, OPP_KIND_AR } from './data'
import { DigitalIdScreen } from './DigitalId'
import { LibraryScreen, BookSheet, StudyRoomSheet } from './Library'
import { LostFoundScreen, LostReportScreen, FoundSheet } from './LostFound'
import { EventsScreen, EventDetailScreen } from './Events'
import { CareerScreen, OpportunitySheet, SessionSheet, CvSheet } from './Career'
import { NewStudentScreen } from './NewStudent'

export const extraScreens = {
  digitalId: DigitalIdScreen,
  library: LibraryScreen,
  lostFound: LostFoundScreen,
  events: EventsScreen,
  event: EventDetailScreen,
  career: CareerScreen,
  newStudent: NewStudentScreen,
  /* sheets (internal) */
  xBook: BookSheet,
  xStudyRoom: StudyRoomSheet,
  xFound: FoundSheet,
  xOpp: OpportunitySheet,
  xSession: SessionSheet,
  xCv: CvSheet,
  /* internal pushed screens */
  xLostReport: LostReportScreen,
}

/* ============================================================================
   Smart search — library catalog, services, opportunities and found items.
   (Page-level items for these screens and events are registered by home.)
   ========================================================================== */

registerSearch((): SearchItem[] => {
  const home = (screen: string, params?: Record<string, any>) => ({ tab: 'home' as const, screen, params })
  const svc = (id: string, title: string, subtitle: string, action: SearchItem['action'], keywords: string[], weight = 4): SearchItem => ({ id: `xt:${id}`, kind: 'service', title, subtitle, action, keywords, weight })
  const items: SearchItem[] = [
    svc('study-room', 'حجز غرفة مذاكرة', 'المكتبة المركزية · غرف جماعية ومنطقة هادئة', home('library', { room: true }), ['غرفة مذاكرة', 'حجز غرفة', 'قاعة مذاكرة', 'مذاكرة جماعية', 'study room', 'book a room'], 6),
    svc('library-hours', 'مواعيد المكتبة المركزية', 'الدوام الصباحي 8:00 ص – 2:45 م · المسائي 5:00 – 8:00 م', home('library'), ['دوام المكتبة', 'متى تفتح المكتبة', 'ساعات المكتبة', 'library hours'], 6),
    svc('library-renew', 'تجديد إعارة كتاب', 'كتبي المستعارة ومواعيد الإرجاع', home('library'), ['تجديد', 'إعارة', 'ارجاع كتاب', 'كتبي', 'renew', 'loan'], 4),
    svc('library-search', 'البحث في فهرس المكتبة', 'ابحث بالعنوان أو المؤلف أو رقم المقرر', home('library'), ['فهرس', 'كتاب', 'مرجع', 'catalog', 'book'], 4),
    svc('lost-report', 'الإبلاغ عن غرض مفقود', 'المفقودات والمعثورات · مكتب 1009', home('xLostReport'), ['فقدت', 'ضاع', 'ضايع', 'بلاغ مفقود', 'report lost'], 6),
    svc('lost-mine', 'متابعة بلاغات المفقودات', 'حالة بلاغاتك والتطابقات المحتملة', home('lostFound', { tab: 'mine' }), ['بلاغاتي', 'حالة البلاغ', 'مفقوداتي'], 3),
    svc('summer', 'التدريب الصيفي — الخيار (أ)', 'COE391 · ساعة واحدة · يتطلب 65 ساعة معتمدة', home('career', { opt: 'A' }), ['تدريب صيفي', 'COE391', 'summer training'], 5),
    svc('coop', 'التدريب التعاوني — الخيار (ب)', 'COE494 · COE495 · COE496 · يتطلب 85 ساعة معتمدة', home('career', { opt: 'B' }), ['تعاوني', 'كوب', 'COE494', 'COE495', 'co-op', 'coop'], 5),
    svc('cv', 'منشئ السيرة الذاتية', 'سيرة جاهزة من بياناتك الأكاديمية (تصور)', home('career'), ['سيرة ذاتية', 'CV', 'resume', 'cv'], 4),
    svc('guidance', 'حجز جلسة إرشاد مهني', 'مراجعة السيرة، التدريب على المقابلات', home('career'), ['مقابلة', 'ارشاد مهني', 'مرشد مهني', 'interview'], 4),
    svc('wallet', 'إضافة البطاقة الجامعية إلى Apple Wallet', 'تصور — البطاقة الرقمية', { tab: 'home', screen: 'digitalId', present: true }, ['wallet', 'محفظة', 'apple wallet', 'باركود'], 3),
    svc('week1', 'قائمة الأسبوع الأول', 'دليل الطالب الجديد — ست خطوات للبداية', home('newStudent'), ['أول أسبوع', 'اول يوم', 'مستجد', 'checklist'], 4),
  ]
  for (const b of CATALOG) {
    items.push({
      id: `xt:book:${b.id}`,
      kind: 'service',
      title: b.title,
      subtitle: `كتاب · المكتبة المركزية · ${b.call} · ${b.available ? 'متاح' : 'معار حالياً'}`,
      keywords: [b.author, b.call, TOPIC_AR[b.topic], b.course ?? '', 'كتاب', 'مرجع', 'book'],
      action: home('library', { q: b.title }),
      weight: 1,
    })
  }
  for (const o of opportunities()) {
    items.push({
      id: `xt:opp:${o.id}`,
      kind: 'service',
      title: `فرصة: ${o.role}`,
      subtitle: `${OPP_KIND_AR[o.kind]} · ${o.org} · ${o.city}`,
      keywords: [...o.skills, o.sector, 'فرصة', 'تدريب', 'وظيفة', 'internship', 'job'],
      action: home('career'),
      weight: 1,
    })
  }
  for (const f of foundItems()) {
    items.push({
      id: `xt:found:${f.id}`,
      kind: 'service',
      title: `غرض معثور: ${f.title}`,
      subtitle: `${f.where} · المفقودات والمعثورات`,
      keywords: ['معثورات', 'لقيت', 'found', f.where],
      action: home('lostFound', { tab: 'found' }),
      weight: 1,
    })
  }
  return items
})
