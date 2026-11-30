import { registerSearch, type SearchItem } from '@/lib/search'
import { ExamsHome } from './ExamsHome'
import { ExamDetail } from './ExamDetail'
import { ExamSession } from './ExamSession'
import { ExamAdmin, AdminMessageSheet } from './ExamAdmin'
import { ExamAdminStudent } from './ExamAdminStudent'
import { SecureInfoSheet, SourcesSheet } from './parts'
import { examTimetable } from './data'
import { fmtDayMonth, fmtTime } from '@/lib/time'

export const examScreens = {
  exams: ExamsHome,
  examDetail: ExamDetail,
  examSession: ExamSession,
  examAdmin: ExamAdmin,
  examAdminStudent: ExamAdminStudent,
  // sheets (opened with nav.openSheet)
  examSecureInfo: SecureInfoSheet,
  examSources: SourcesSheet,
  examAdminMessage: AdminMessageSheet,
}

/* ------------------------------ Smart search ------------------------------ */
registerSearch(() => {
  const items: SearchItem[] = [
    {
      id: 'page:exams',
      kind: 'page',
      title: 'مركز الاختبارات',
      subtitle: 'الاختبارات القادمة · الجدول · النتائج',
      keywords: ['اختبار', 'اختبارات', 'امتحان', 'امتحانات', 'جدول الاختبارات', 'نتائج', 'درجات', 'exams', 'exam', 'midterm'],
      action: { tab: 'exams', screen: 'exams' },
      weight: 14,
    },
    {
      id: 'page:exam-admin',
      kind: 'page',
      title: 'لوحة مراقبة الاختبارات',
      subtitle: 'تصور إداري — متابعة الجلسات الرقمية مباشرة',
      keywords: ['مراقبة', 'مراقب', 'لوحة', 'الاختبارات الرقمية', 'proctor', 'dashboard', 'admin'],
      action: { tab: 'exams', screen: 'examAdmin' },
      weight: 6,
    },
    {
      id: 'page:exam-secure',
      kind: 'page',
      title: 'الاختبار الرقمي بالوضع الآمن',
      subtitle: 'شبكات الحاسب — اليوم (محاكاة)',
      keywords: ['الوضع الآمن', 'قفل', 'اختبار رقمي', 'secure', 'lockdown', 'single app mode'],
      action: { tab: 'exams', screen: 'examSession', params: { id: 'net' }, present: true },
      weight: 4,
    },
  ]
  for (const e of examTimetable()) {
    items.push({
      id: `exam:${e.id}`,
      kind: 'page',
      title: `اختبار ${e.title}`,
      subtitle: `${e.type} · ${fmtDayMonth(e.start)} · ${fmtTime(e.start)} · القاعة ${e.room}`,
      keywords: [e.code, e.titleEn, e.title, 'اختبار', 'امتحان', 'موعد', e.type, e.room],
      action: { tab: 'exams', screen: 'examDetail', params: { id: e.id } },
      weight: e.id === 'net' ? 12 : 8,
    })
    items.push({
      id: `examroom:${e.id}`,
      kind: 'room',
      title: `قاعة اختبار ${e.title} · ${e.room}`,
      subtitle: `${e.type} · المقعد ${e.seat}`,
      keywords: [e.room, e.code, 'قاعة الاختبار', 'وين اختباري', 'مكان الاختبار', `قاعة ${e.room}`],
      action: { tab: 'map', screen: 'room', params: { code: e.room } },
      weight: 3,
    })
  }
  return items
})
