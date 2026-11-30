import { registerSearch, type SearchItem } from '@/lib/search'
import { ServicesScreen } from './ServicesScreen'
import { DepartmentScreen } from './DepartmentScreen'
import { DirectoryScreen } from './DirectoryScreen'
import { ContactScreen } from './ContactScreen'
import { FeedbackScreen } from './FeedbackScreen'
import { FaqScreen } from './FaqScreen'
import { BookingSheet, LetterSheet } from './Sheets'
import { TicketsSheet } from './Tickets'
import { CONTACTS, DEPARTMENTS, FAQS, FAQ_CATS, GROUPS } from './data'

export const serviceScreens = {
  services: ServicesScreen,
  department: DepartmentScreen,
  directory: DirectoryScreen,
  contact: ContactScreen,
  feedback: FeedbackScreen,
  faq: FaqScreen,
  // bottom sheets (nav.openSheet)
  svcBook: BookingSheet,
  svcLetter: LetterSheet,
  svcTickets: TicketsSheet,
}

/* ------------------------------- Smart search ----------------------------- */
registerSearch((): SearchItem[] => {
  const items: SearchItem[] = []
  for (const d of DEPARTMENTS) {
    items.push({
      id: `svc:dept:${d.id}`,
      kind: 'service',
      title: d.name,
      subtitle: `${GROUPS.find((g) => g.id === d.group)?.title} · ${d.purpose}`,
      keywords: [d.short, d.nameEn, ...d.keywords, ...d.helps],
      action: { tab: 'home', screen: 'department', params: { id: d.id } },
      weight: 8,
    })
  }
  for (const f of FAQS) {
    items.push({
      id: `svc:faq:${f.id}`,
      kind: 'faq',
      title: f.q,
      subtitle: FAQ_CATS.find((c) => c.id === f.cat)?.title,
      keywords: [...(f.keywords ?? []), f.a.slice(0, 160)],
      action: { tab: 'home', screen: 'faq', params: { open: f.id } },
    })
  }
  for (const c of CONTACTS) {
    items.push({
      id: `svc:contact:${c.id}`,
      kind: 'service',
      title: `${c.title}${c.label && c.kind !== 'social' ? ` · ${c.label}` : ''}`,
      subtitle: `${c.value}${c.ext ? ` · تحويلة ${c.ext}` : ''}`,
      keywords: [...(c.keywords ?? []), c.copy, 'رقم', 'تواصل', 'دليل التواصل'],
      action: { tab: 'home', screen: 'directory', params: { focus: c.id } },
      weight: c.id === 'main-phone' ? 9 : 2,
    })
  }
  const page = (id: string, title: string, subtitle: string, screen: string, keywords: string[], params?: Record<string, any>, weight = 5): SearchItem => ({
    id: `svc:page:${id}`,
    kind: 'page',
    title,
    subtitle,
    keywords,
    action: { tab: 'home', screen, params },
    weight,
  })
  items.push(
    page('services', 'خدمات الطلاب', 'كل الإدارات والمراكز، المواعيد والبلاغات', 'services', ['خدمات', 'إدارات', 'services']),
    page('directory', 'دليل التواصل', 'الأرقام والتحويلات والبريد الرسمي', 'directory', ['أرقام', 'هاتف', 'تحويلة', 'directory', 'contacts']),
    page('contact', 'تواصل مع الكلية', 'القنوات الرسمية ونموذج الاستفسار', 'contact', ['تواصل', 'استفسار', 'عنوان', 'contact us']),
    page('complaint', 'تقديم شكوى', 'الشكاوى والمقترحات', 'feedback', ['شكوى', 'تظلم', 'complaint'], { type: 'complaint' }),
    page('suggestion', 'تقديم اقتراح', 'الشكاوى والمقترحات', 'feedback', ['اقتراح', 'مقترح', 'فكرة'], { type: 'suggestion' }),
    page('rating', 'تقييم خدمة', 'قيّم تجربتك مع أي إدارة', 'feedback', ['تقييم', 'رضا', 'نجوم'], { type: 'rating' }),
    page('issue', 'بلاغ عطل', 'عطل في قاعة أو معمل أو مرفق', 'feedback', ['عطل', 'خراب', 'تكييف', 'إنترنت', 'صيانة', 'بلاغ'], { type: 'issue' }, 7),
    page('mine', 'بلاغاتي', 'حالة الشكاوى والبلاغات', 'feedback', ['بلاغاتي', 'متابعة', 'حالة البلاغ'], { mine: true }),
    page('faq', 'الأسئلة الشائعة', 'القبول، الاختبارات، الحضور، الرسوم', 'faq', ['أسئلة', 'سؤال', 'faq']),
    page('advisor', 'حجز موعد مع المرشد الأكاديمي', 'قسم الإرشاد الأكاديمي · مكتب كلية الهندسة', 'department', ['موعد', 'مرشد', 'حجز', 'advisor'], { id: 'advising-eit', book: true }, 7),
    page('letter', 'طلب خطاب تعريف', 'خدمة تصورية — شؤون الطلاب', 'services', ['خطاب', 'تعريف', 'إفادة'], { letter: true }),
  )
  return items
})
