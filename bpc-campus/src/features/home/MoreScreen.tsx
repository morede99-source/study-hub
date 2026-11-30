import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import type { Icon } from '@phosphor-icons/react'
import {
  MapTrifold,
  MagnifyingGlass,
  Stack,
  Wheelchair,
  Car,
  Coffee,
  Exam,
  Monitor,
  ShieldCheck,
  ListChecks,
  ChartLineUp,
  Path,
  CalendarDots,
  UserCheck,
  CalendarCheck,
  GraduationCap,
  Wallet,
  CreditCard,
  Receipt,
  Lifebuoy,
  AddressBook,
  ChatsCircle,
  Megaphone,
  Wrench,
  Question,
  ChalkboardTeacher,
  Desktop,
  CalendarStar,
  Books,
  Package,
  Briefcase,
  Compass,
  Sparkle,
  UserCircle,
  IdentificationCard,
  Bell,
  GearSix,
  Info,
  QrCode,
  CaretLeft,
} from '@phosphor-icons/react'
import { nav } from '@/app/store'
import { Screen, SearchField, Pressable, IconTile, Pass, EmptyState, Button, OfficialTag, BookStroke, type ToneName } from '@/ui'
import { STUDENT } from '@/data/student'
import { CAMPUS_PHOTOS, PHOTO_CREDIT } from '@/data/photos'
import { normalize, tokens } from '@/lib/arabic'
import { plural } from '@/lib/arabic'
import { APP_NAME, APP_VERSION } from '@/features/profile/shared'
import { useUnreadCount } from './shared'

/* ============================================================================
   MORE — «كل الخدمات»: every feature of the app, grouped.
   ========================================================================== */

interface HubItem {
  label: string
  icon: Icon
  run: () => void
  badge?: string
  keywords?: string[]
}
interface HubGroup {
  id: string
  title: string
  sub: string
  tone: ToneName
  items: HubItem[]
}

const go = (tab: Parameters<typeof nav.go>[0], screen?: string, params?: Record<string, any>) => () => nav.go(tab, screen, params)
const push = (screen: string, params?: Record<string, any>) => () => nav.push(screen, params)

const GROUPS: HubGroup[] = [
  {
    id: 'campus',
    title: 'الحرم الجامعي',
    sub: 'الخريطة والمباني والوصول',
    tone: 'teal',
    items: [
      { label: 'خريطة الحرم', icon: MapTrifold, run: go('map'), keywords: ['خريطة', 'map'] },
      { label: 'ابحث عن قاعة', icon: MagnifyingGlass, run: push('search'), keywords: ['قاعة', 'بحث', 'room'] },
      { label: 'مخططات الأدوار', icon: Stack, run: go('map', 'floorPlan', { building: 2, level: 1 }), keywords: ['مخطط', 'دور', 'floor'] },
      { label: 'الوصول الذكي', icon: Wheelchair, run: go('map', 'accessibility'), keywords: ['إعاقة', 'مصعد', 'accessibility'] },
      { label: 'المواقف', icon: Car, run: go('map', 'map', { category: 'parking', _n: 1 }), keywords: ['موقف', 'سيارة', 'parking'] },
      { label: 'الكافتيريا والمرافق', icon: Coffee, run: go('map', 'map', { category: 'food', _n: 2 }), keywords: ['أكل', 'قهوة', 'مصلى', 'مرافق'] },
    ],
  },
  {
    id: 'study',
    title: 'الدراسة',
    sub: 'سجلك وخطتك وجدولك',
    tone: 'blue',
    items: [
      { label: 'السجل الأكاديمي', icon: ChartLineUp, run: push('academic'), keywords: ['معدل', 'gpa', 'درجات'] },
      { label: 'الخطة الدراسية', icon: Path, run: push('studyPlan'), keywords: ['خطة', 'مقررات', 'تخرج'] },
      { label: 'جدولي', icon: CalendarDots, run: push('schedule'), keywords: ['جدول', 'محاضرات'] },
      { label: 'الحضور والغياب', icon: UserCheck, run: push('attendance'), keywords: ['حضور', 'غياب', 'حرمان'] },
      { label: 'التقويم الأكاديمي', icon: CalendarCheck, run: push('calendar'), keywords: ['تقويم', 'إجازة', 'مواعيد'] },
      { label: 'الكليات والبرامج', icon: GraduationCap, run: push('programs'), keywords: ['كليات', 'برامج', 'تخصصات'] },
    ],
  },
  {
    id: 'exams',
    title: 'الاختبارات',
    sub: 'المواعيد والاختبار الرقمي',
    tone: 'gold',
    items: [
      { label: 'مركز الاختبارات', icon: Exam, run: go('exams'), keywords: ['اختبارات', 'امتحانات', 'نتائج'] },
      { label: 'اختبار اليوم', icon: ListChecks, run: push('examDetail', { id: 'net' }), badge: 'اليوم', keywords: ['شبكات', 'COE351', 'اليوم'] },
      { label: 'الاختبار الرقمي الآمن', icon: ShieldCheck, run: () => nav.present('examSession', { id: 'net' }), keywords: ['رقمي', 'آمن', 'secure'] },
      { label: 'لوحة المراقبة', icon: Monitor, run: go('exams', 'examAdmin'), badge: 'إداري', keywords: ['مراقبة', 'مراقب', 'admin'] },
    ],
  },
  {
    id: 'finance',
    title: 'المالية',
    sub: 'الرسوم والسداد',
    tone: 'green',
    items: [
      { label: 'الرسوم الدراسية', icon: Wallet, run: push('finance'), keywords: ['رسوم', 'أقساط', 'منحة'] },
      { label: 'طرق السداد', icon: CreditCard, run: push('payment'), keywords: ['سداد', 'دفع', 'تحويل'] },
      { label: 'إثبات السداد', icon: Receipt, run: push('paymentProof'), keywords: ['إيصال', 'إثبات'] },
    ],
  },
  {
    id: 'services',
    title: 'خدمات الطلاب',
    sub: 'الإدارات والتواصل والبلاغات',
    tone: 'indigo',
    items: [
      { label: 'خدمات الطلاب', icon: Lifebuoy, run: push('services'), keywords: ['إدارات', 'خدمات'] },
      { label: 'الإرشاد الأكاديمي', icon: ChalkboardTeacher, run: push('department', { id: 'advising-eit' }), keywords: ['مرشد', 'موعد', 'advisor'] },
      { label: 'الدعم الفني', icon: Desktop, run: push('department', { id: 'it-support' }), keywords: ['كلمة المرور', 'حساب', 'IT'] },
      { label: 'دليل التواصل', icon: AddressBook, run: push('directory'), keywords: ['أرقام', 'هاتف', 'تحويلة'] },
      { label: 'تواصل مع الكلية', icon: ChatsCircle, run: push('contact'), keywords: ['تواصل', 'استفسار', 'واتساب'] },
      { label: 'الشكاوى والمقترحات', icon: Megaphone, run: push('feedback', { type: 'complaint' }), keywords: ['شكوى', 'اقتراح'] },
      { label: 'بلاغ عطل', icon: Wrench, run: push('feedback', { type: 'issue' }), keywords: ['عطل', 'صيانة', 'تكييف'] },
      { label: 'الأسئلة الشائعة', icon: Question, run: push('faq'), keywords: ['أسئلة', 'faq'] },
    ],
  },
  {
    id: 'life',
    title: 'الحياة الجامعية',
    sub: 'فعاليات ومكتبة وفرص',
    tone: 'orange',
    items: [
      { label: 'الفعاليات', icon: CalendarStar, run: push('events'), keywords: ['ورش', 'ندوات', 'أنشطة'] },
      { label: 'المكتبة', icon: Books, run: push('library'), keywords: ['كتب', 'مذاكرة', 'حجز'] },
      { label: 'المفقودات', icon: Package, run: push('lostFound'), keywords: ['ضايع', 'فقدت', 'lost'] },
      { label: 'التدريب والتوظيف', icon: Briefcase, run: push('career'), keywords: ['تدريب', 'تعاوني', 'وظائف'] },
      { label: 'دليل الطالب الجديد', icon: Compass, run: push('newStudent'), keywords: ['مستجد', 'جديد', 'توجيه'] },
      { label: 'المساعد الذكي', icon: Sparkle, run: go('assistant'), keywords: ['مساعد', 'اسأل', 'ai'] },
    ],
  },
  {
    id: 'account',
    title: 'حسابي',
    sub: 'الملف والهوية والإعدادات',
    tone: 'slate',
    items: [
      { label: 'الملف الشخصي', icon: UserCircle, run: go('profile'), keywords: ['حسابي', 'بياناتي'] },
      { label: 'الهوية الرقمية', icon: IdentificationCard, run: () => nav.present('digitalId'), keywords: ['بطاقة', 'هوية', 'qr'] },
      { label: 'الإشعارات', icon: Bell, run: push('notifications'), keywords: ['تنبيهات'] },
      { label: 'الإعدادات', icon: GearSix, run: push('settings'), keywords: ['الوضع الليلي', 'مظهر'] },
      { label: 'عن التطبيق', icon: Info, run: push('about'), keywords: ['حول', 'مصادر'] },
    ],
  },
]

const TOTAL = GROUPS.reduce((s, g) => s + g.items.length, 0)

function matches(item: HubItem, group: HubGroup, q: string) {
  const hay = normalize([item.label, group.title, ...(item.keywords ?? [])].join(' '))
  const nq = normalize(q)
  if (hay.includes(nq)) return true
  const ts = tokens(q).filter((t) => t.length > 1)
  return ts.length > 0 && ts.every((t) => hay.includes(t))
}

export function MoreScreen() {
  const [q, setQ] = useState('')
  const unread = useUnreadCount()
  const filtering = !!normalize(q)
  const groups = useMemo(() => (filtering ? GROUPS.map((g) => ({ ...g, items: g.items.filter((it) => matches(it, g, q)) })).filter((g) => g.items.length) : GROUPS), [q, filtering])

  return (
    <Screen title="كل الخدمات" subtitle={`${plural(TOTAL, ['خدمة واحدة', 'خدمتان', 'خدمات', 'خدمة'])} في ${plural(GROUPS.length, ['قسم واحد', 'قسمين', 'أقسام', 'قسماً'])} — كل ما تحتاجه في الحرم بمكان واحد`}>
      <SearchField value={q} onChange={setQ} placeholder="ابحث في الخدمات" />

      {!filtering && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="hx-heroes">
          <Pass tone="blue" className="hx-id" arc={false} onPress={() => nav.present('digitalId')}>
            <BookStroke width={330} stroke={7} color="rgba(255,255,255,.10)" style={{ position: 'absolute', left: -60, bottom: -38, pointerEvents: 'none' }} />
            <div className="row between" style={{ alignItems: 'flex-start' }}>
              <div>
                <div className="muted t-caption w6">الهوية الجامعية الرقمية · بيانات تجريبية</div>
                <div className="hx-id-name">{STUDENT.fullName}</div>
                <div className="muted t-footnote">{STUDENT.college}</div>
              </div>
              <span className="hx-qr" aria-hidden>
                <QrCode size={34} weight="regular" />
              </span>
            </div>
            <div className="row between hx-id-foot">
              <span>
                <span className="muted t-caption">الرقم الجامعي</span>
                <span className="hx-id-num num">{STUDENT.id}</span>
              </span>
              <span className="hx-id-open">
                عرض البطاقة <CaretLeft size={13} weight="bold" />
              </span>
            </div>
          </Pass>
        </motion.div>
      )}

      {groups.length === 0 ? (
        <EmptyState
          icon={MagnifyingGlass}
          title="لا توجد خدمة بهذا الاسم"
          message="جرّب البحث الذكي في كل التطبيق — يشمل القاعات والإدارات والمقررات."
          action={
            <div style={{ marginTop: 8 }}>
              <Button variant="tinted" icon={MagnifyingGlass} onPress={() => nav.push('search', { q: q.trim(), _n: Date.now() })}>
                ابحث عن «{q.trim()}»
              </Button>
            </div>
          }
        />
      ) : (
        groups.map((g, gi) => (
          <motion.section key={g.id} className="hx-group" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(gi + 1, 8) * 0.04, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
            <div className="hx-group-head">
              <span className="hx-group-bar" style={{ background: `var(--${g.tone === 'blue' ? 'tint' : g.tone})` }} />
              <h2 className="t-headline w7">{g.title}</h2>
              <span className="t-footnote ink-3 grow">{g.sub}</span>
            </div>
            <div className="hx-panel">
              {g.id === 'campus' && !filtering && (
                <Pressable feedback="none" className="hx-photo" onPress={() => nav.go('map')} aria-label="استكشف خريطة الحرم">
                  <img src={CAMPUS_PHOTOS.aerialSunset} alt="صورة جوية لحرم كليات بريدة الأهلية" />
                  <span className="hx-photo-scrim" />
                  <span className="hx-photo-text">
                    <span className="hx-photo-title">حرم كليات بريدة الأهلية</span>
                    <span className="hx-photo-sub">مدينة جامعية بمساحة 250 ألف م² · بريدة، القصيم</span>
                  </span>
                  <span className="hx-photo-tags">
                    <OfficialTag compact source={`${PHOTO_CREDIT} · المساحة: bpc.edu.sa/ar/about_arabic/creation_arabic`} />
                  </span>
                </Pressable>
              )}
              <div className="hx-grid">
                {g.items.map((it) => (
                  <Pressable key={it.label} feedback="scale" className="hx-tile" onPress={it.run} aria-label={it.label}>
                    <span className="hx-tile-icon">
                      <IconTile icon={it.icon} tone={g.tone} size={44} />
                      {it.label === 'الإشعارات' && unread > 0 && <span className="hx-tile-count">{unread}</span>}
                    </span>
                    <span className="hx-tile-label">{it.label}</span>
                    {it.badge && <span className={['hx-tile-badge', it.badge === 'اليوم' ? 'is-gold' : ''].join(' ')}>{it.badge}</span>}
                  </Pressable>
                ))}
              </div>
            </div>
          </motion.section>
        ))
      )}

      {filtering && groups.length > 0 && (
        <Pressable className="hs-ask" onPress={() => nav.push('search', { q: q.trim(), _n: Date.now() })}>
          <span className="hs-ask-icon">
            <MagnifyingGlass size={17} weight="bold" />
          </span>
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="t-subhead w6">ابحث عن «{q.trim()}» في كل التطبيق</div>
            <div className="t-caption ink-3">القاعات والإدارات والمقررات والإعلانات</div>
          </div>
          <CaretLeft size={15} weight="bold" className="list-row-chev" />
        </Pressable>
      )}

      <div className="hx-foot t-caption ink-3">
        <span className="en">{APP_NAME}</span> · {APP_VERSION} — للعرض على إدارة الكليات
      </div>
    </Screen>
  )
}
