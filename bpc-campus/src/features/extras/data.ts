/* ============================================================================
   EXTRAS — data for Digital ID, Library, Lost & Found, Events, Career, and the
   New Student Guide.

   OFFICIAL facts (quoted from bpc.edu.sa, see research notes) are kept in the
   *_OFFICIAL constants with their source URL. Everything else in this file is
   ILLUSTRATIVE DEMO DATA (catalog, loans, found items, opportunities…) and is
   labelled as such wherever it is shown.
   ========================================================================== */
import type { Icon } from '@phosphor-icons/react'
import {
  Backpack,
  Book,
  CreditCard,
  DeviceMobile,
  Eyeglasses,
  Headphones,
  IdentificationCard,
  Key,
  Laptop,
  Package,
  TShirt,
  Wallet,
  Watch,
  Umbrella,
} from '@phosphor-icons/react'
import { today, addDays, startOfDay } from '@/lib/time'
import type { ToneName } from '@/ui'


/* ---------------------- Working days (Sun–Thu in KSA) --------------------- */
/** today(h, m, offset) moved forward to the next working day (Fri → Sun, Sat → Sun). */
export function workday(h: number, m = 0, offset = 0) {
  const d = today(h, m, offset)
  const wd = d.getDay()
  if (wd === 5) d.setDate(d.getDate() + 2)
  if (wd === 6) d.setDate(d.getDate() + 1)
  return d
}
/** today(h, m, offset) moved back to the previous working day (Fri/Sat → Thu). */
export function workdayBack(h: number, m = 0, offset = 0) {
  const d = today(h, m, offset)
  const wd = d.getDay()
  if (wd === 5) d.setDate(d.getDate() - 1)
  if (wd === 6) d.setDate(d.getDate() - 2)
  return d
}
/** Day offsets of the next `n` working days, starting today when today is one. */
export function nextWorkdayOffsets(n = 3): number[] {
  const out: number[] = []
  for (let i = 0; out.length < n && i < 14; i++) {
    const wd = addDays(startOfDay(), i).getDay()
    if (wd !== 5 && wd !== 6) out.push(i)
  }
  return out
}

/* ------------------------------- Sources ---------------------------------- */
export const SRC = {
  library: { label: 'bpc.edu.sa — المكتبة المركزية', url: 'https://www.bpc.edu.sa/ar/centers_arabic/centers_library_ar' },
  vision: { label: 'bpc.edu.sa — الرؤية والرسالة', url: 'https://www.bpc.edu.sa/ar/about_arabic/vision_arabic' },
  creation: { label: 'bpc.edu.sa — نشأة الكليات', url: 'https://www.bpc.edu.sa/ar/about_arabic/creation_arabic' },
  sis: { label: 'sis.bpc.edu.sa — النظام الأكاديمي', url: 'https://sis.bpc.edu.sa/ereg/public/login.xhtml' },
  blackboard: { label: 'buraydah.blackboard.com — Blackboard', url: 'https://buraydah.blackboard.com/' },
  plan: { label: 'bpc.edu.sa — منهج برنامج هندسة الحاسب', url: 'https://www.bpc.edu.sa/pdf_docs/eit/eit_program_curriculum.pdf' },
}

/* ============================== DIGITAL ID ================================ */
export const ID_QR_TEXT = (id: string) => `BPC CAMPUS PROTOTYPE — NOT AN ACCESS CREDENTIAL — ${id}`
/** Demo card validity — end of the current academic year (illustrative). */
export const ID_VALID_UNTIL = 'نهاية العام الجامعي 1448 هـ'
export const ID_ISSUED = '1445 هـ'

/* =============================== LIBRARY ================================== */
/** Published on the Central Library page (days of the week are NOT stated in the source). */
export const LIB_OFFICIAL = {
  morning: { from: [8, 0] as [number, number], to: [14, 45] as [number, number], label: 'الدوام الصباحي', text: '8:00 ص – 2:45 م' },
  evening: { from: [17, 0] as [number, number], to: [20, 0] as [number, number], label: 'الدوام المسائي', text: '5:00 م – 8:00 م' },
  /** published as «063803334 تحويلة: 601» — shown in the normalised format used by the Directory */
  phone: '016 380 3334',
  phonePublished: '063803334',
  tel: 'tel:+966163803334,601',
  ext: '601',
  /** «شروط الإعارة» — row for «الطلبة المنتظمون» */
  loan: { books: 3, days: 15 },
  /** «تجديد الإعارة» */
  renewOnce: true,
  /** «الجزاءات والغرامات» */
  finePerDay: 1,
  fineCapDays: 90,
  /** «60 ريال عن كل شهر تأخير بعد التسعون يوما» */
  finePerMonthAfter: 60,
  classification: 'تصنيف ديوي العشري — الطبعة 21',
  services: [
    { id: 'reading', label: 'الاطلاع العام' },
    { id: 'reference', label: 'الخدمة المرجعية والإرشادية' },
    { id: 'internet', label: 'الإنترنت' },
    { id: 'loan', label: 'الإعارة لأعضاء هيئة التدريس والطلبة بضوابط معينة' },
  ],
  vision: 'التميز في توفير مقومات مصادر التعلم المختلفة وتنظيمها وتوفير سبل استرجاعها بأسرع وقت واقل جهد.',
  cardRule: 'لابد من إبراز البطاقة الجامعية الخاصة بالطلبة لموظف قسم الإعارة لإتمام الإجراءات',
}

export type LibStatus = { open: boolean; label: string; title: string; sub: string }
/** The library page gives hours but no weekdays; like the Services library page we assume Sunday–Thursday. */
export const LIB_DAYS_NOTE = 'لا يحدد المصدر أيام الأسبوع؛ نفترض الأحد – الخميس لحساب حالة الفتح.'
const WD_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
const isLibDay = (wd: number) => wd >= 0 && wd <= 4
/** «غداً» or the weekday name of the next (assumed) opening day. */
function nextLibDay(now: Date) {
  for (let i = 1; i <= 7; i++) {
    const d = (now.getDay() + i) % 7
    if (isLibDay(d)) return i === 1 ? 'غداً' : WD_AR[d]
  }
  return 'غداً'
}
/** The published slot that is open now (assumed Sun–Thu), or null when closed. */
export function libraryOpenSlot(now = new Date()): 'morning' | 'evening' | null {
  if (!isLibDay(now.getDay())) return null
  const m = now.getHours() * 60 + now.getMinutes()
  const mins = (t: [number, number]) => t[0] * 60 + t[1]
  const { morning, evening } = LIB_OFFICIAL
  if (m >= mins(morning.from) && m < mins(morning.to)) return 'morning'
  if (m >= mins(evening.from) && m < mins(evening.to)) return 'evening'
  return null
}
export function libraryStatus(now = new Date()): LibStatus {
  const m = now.getHours() * 60 + now.getMinutes()
  const mins = (t: [number, number]) => t[0] * 60 + t[1]
  const { morning, evening } = LIB_OFFICIAL
  const next = nextLibDay(now)
  if (!isLibDay(now.getDay())) return { open: false, label: 'مغلقة اليوم', title: `تفتح ${next} 8:00 ص`, sub: 'بافتراض الدوام من الأحد إلى الخميس' }
  const slot = libraryOpenSlot(now)
  if (slot === 'morning') return { open: true, label: 'مفتوحة الآن', title: 'تغلق الساعة 2:45 م', sub: 'ثم الدوام المسائي 5:00 – 8:00 م' }
  if (slot === 'evening') return { open: true, label: 'مفتوحة الآن', title: 'الدوام المسائي حتى 8:00 م', sub: `الدوام الصباحي ${next} من 8:00 ص` }
  if (m < mins(morning.from)) return { open: false, label: 'مغلقة الآن', title: 'تفتح الساعة 8:00 ص', sub: 'الدوام الصباحي حتى 2:45 م' }
  if (m < mins(evening.from)) return { open: false, label: 'مغلقة حتى المساء', title: 'تفتح الساعة 5:00 م', sub: 'الدوام المسائي حتى 8:00 م' }
  return { open: false, label: 'مغلقة الآن', title: `تفتح ${next} 8:00 ص`, sub: 'الدوام الصباحي حتى 2:45 م' }
}

export type BookTopic = 'networks' | 'hardware' | 'programming' | 'math' | 'security' | 'general'
export const TOPIC_AR: Record<BookTopic, string> = {
  networks: 'الشبكات',
  hardware: 'الحاسب والإلكترونيات',
  programming: 'البرمجة والبرمجيات',
  math: 'الرياضيات',
  security: 'الأمن السيبراني',
  general: 'عربي ومتطلبات عامة',
}
export const TOPIC_TONE: Record<BookTopic, ToneName> = {
  networks: 'blue',
  hardware: 'teal',
  programming: 'indigo',
  math: 'orange',
  security: 'red',
  general: 'gold',
}

export interface Book {
  id: string
  title: string
  author: string
  lang: 'en' | 'ar'
  edition?: string
  year: number
  call: string // Dewey call number (the library uses DDC 21 — official)
  topic: BookTopic
  copies: number
  available: number
  /** shelf location (concept) */
  floor: string
  shelf: number
  room: string // concept room code in building 6
  dueBack?: Date // when no copy is available
  course?: string // related course in the official plan
}

const G = 'الدور الأرضي'

export const CATALOG: Book[] = [
  { id: 'kurose', title: 'Computer Networking: A Top-Down Approach', author: 'James F. Kurose, Keith W. Ross', lang: 'en', edition: '8th ed.', year: 2021, call: '004.6 KUR', topic: 'networks', copies: 4, available: 1, floor: G, shelf: 12, room: '6002', course: 'COE351' },
  { id: 'tanenbaum', title: 'Computer Networks', author: 'Andrew S. Tanenbaum, David J. Wetherall', lang: 'en', edition: '5th ed.', year: 2011, call: '004.6 TAN', topic: 'networks', copies: 3, available: 2, floor: G, shelf: 12, room: '6002', course: 'COE351' },
  { id: 'stallings', title: 'Cryptography and Network Security', author: 'William Stallings', lang: 'en', edition: '8th ed.', year: 2020, call: '005.8 STA', topic: 'security', copies: 3, available: 0, floor: G, shelf: 14, room: '6002', dueBack: workday(12, 0, 4), course: 'COE455' },
  { id: 'patterson', title: 'Computer Organization and Design — RISC-V Edition', author: 'David A. Patterson, John L. Hennessy', lang: 'en', edition: '2nd ed.', year: 2020, call: '004.22 PAT', topic: 'hardware', copies: 3, available: 2, floor: G, shelf: 11, room: '6002' },
  { id: 'mano', title: 'Digital Design', author: 'M. Morris Mano, Michael D. Ciletti', lang: 'en', edition: '6th ed.', year: 2018, call: '621.395 MAN', topic: 'hardware', copies: 5, available: 3, floor: G, shelf: 18, room: '6005' },
  { id: 'mazidi', title: 'The 8051 Microcontroller and Embedded Systems', author: 'Muhammad Ali Mazidi et al.', lang: 'en', edition: '2nd ed.', year: 2006, call: '004.165 MAZ', topic: 'hardware', copies: 2, available: 0, floor: G, shelf: 11, room: '6002', dueBack: workday(12, 0, 9), course: 'COE325' },
  { id: 'silberschatz', title: 'Operating System Concepts', author: 'Abraham Silberschatz, Peter B. Galvin, Greg Gagne', lang: 'en', edition: '10th ed.', year: 2018, call: '005.43 SIL', topic: 'programming', copies: 4, available: 3, floor: G, shelf: 13, room: '6002' },
  { id: 'sommerville', title: 'Software Engineering', author: 'Ian Sommerville', lang: 'en', edition: '10th ed.', year: 2015, call: '005.1 SOM', topic: 'programming', copies: 3, available: 1, floor: G, shelf: 13, room: '6002', course: 'CS383' },
  { id: 'clrs', title: 'Introduction to Algorithms', author: 'Thomas H. Cormen et al.', lang: 'en', edition: '4th ed.', year: 2022, call: '005.1 COR', topic: 'programming', copies: 2, available: 1, floor: G, shelf: 13, room: '6002' },
  { id: 'stewart', title: 'Calculus: Early Transcendentals', author: 'James Stewart', lang: 'en', edition: '8th ed.', year: 2015, call: '515 STE', topic: 'math', copies: 6, available: 4, floor: G, shelf: 9, room: '6005' },
  { id: 'oppenheim', title: 'Signals and Systems', author: 'Alan V. Oppenheim, Alan S. Willsky', lang: 'en', edition: '2nd ed.', year: 1996, call: '621.3822 OPP', topic: 'math', copies: 2, available: 2, floor: G, shelf: 18, room: '6005' },
  { id: 'ic104', title: 'النظام السياسي في الإسلام', author: 'مرجع مقرر IC104', lang: 'ar', year: 2019, call: '297.272 نظا', topic: 'general', copies: 8, available: 6, floor: G, shelf: 4, room: '6006', course: 'IC104' },
  { id: 'ic103', title: 'الثقافة الإسلامية', author: 'مرجع متطلبات الكليات', lang: 'ar', year: 2018, call: '297 ثقا', topic: 'general', copies: 10, available: 7, floor: G, shelf: 4, room: '6006', course: 'IC103' },
  { id: 'writing', title: 'مهارات الكتابة والبحث العلمي', author: 'مرجع عام', lang: 'ar', year: 2020, call: '001.42 مها', topic: 'general', copies: 5, available: 0, floor: G, shelf: 3, room: '6006', dueBack: workday(12, 0, 2) },
]
export const bookById = (id: string) => CATALOG.find((b) => b.id === id)

/** Books currently on loan to the demo student (DEMO). Student loan period = 15 days (official). */
export interface Loan {
  bookId: string
  borrowed: Date
  due: Date
}
export const LOANS: Loan[] = [
  { bookId: 'kurose', borrowed: workdayBack(10, 0, -12), due: workday(14, 45, 3) },
  { bookId: 'patterson', borrowed: workdayBack(11, 30, -5), due: workday(14, 45, 10) },
]

/** Study rooms in building 6 (concept layout from data/campus.ts). */
export interface StudyRoom {
  code: string
  name: string
  kind: 'group' | 'quiet'
  capacity: number
  features: string[]
}
export const STUDY_ROOMS: StudyRoom[] = [
  { code: '6102', name: 'غرفة مذاكرة جماعية', kind: 'group', capacity: 6, features: ['شاشة عرض', 'سبورة'] },
  { code: '6103', name: 'غرفة مذاكرة جماعية', kind: 'group', capacity: 8, features: ['شاشة عرض', 'سبورة', 'مقابس كهرباء'] },
  { code: '6104', name: 'المنطقة الهادئة', kind: 'quiet', capacity: 1, features: ['مقعد فردي', 'إضاءة مكتبية'] },
]
/** Slots inside the official hours (morning 8:00–2:45, evening 5:00–8:00). */
export const ROOM_SLOTS: { id: string; label: string; h: number; m: number; evening?: boolean }[] = [
  { id: '08', label: '8:00 ص', h: 8, m: 0 },
  { id: '09', label: '9:00 ص', h: 9, m: 0 },
  { id: '10', label: '10:00 ص', h: 10, m: 0 },
  { id: '11', label: '11:00 ص', h: 11, m: 0 },
  { id: '12', label: '12:00 م', h: 12, m: 0 },
  { id: '13', label: '1:00 م', h: 13, m: 0 },
  { id: '17', label: '5:00 م', h: 17, m: 0, evening: true },
  { id: '18', label: '6:00 م', h: 18, m: 0, evening: true },
  { id: '19', label: '7:00 م', h: 19, m: 0, evening: true },
]
/** Deterministic "taken" slots (demo) so the grid looks realistic. */
export function slotTaken(room: string, dayOffset: number, slot: string) {
  const s = `${room}-${dayOffset}-${slot}`
  let h = 0
  for (const ch of s) h = (h * 33 + ch.charCodeAt(0)) >>> 0
  return h % 3 === 0
}
export interface RoomBooking {
  id: string
  room: string
  dayOffset: number
  slot: string
  people: number
}

/* ============================ LOST & FOUND ================================ */
export type LostCat = 'electronics' | 'cards' | 'keys' | 'bags' | 'glasses' | 'books' | 'clothes' | 'other'
export const LOST_CATS: { id: LostCat; label: string; icon: Icon; tone: ToneName }[] = [
  { id: 'electronics', label: 'إلكترونيات', icon: DeviceMobile, tone: 'blue' },
  { id: 'cards', label: 'بطاقات ووثائق', icon: IdentificationCard, tone: 'gold' },
  { id: 'keys', label: 'مفاتيح', icon: Key, tone: 'orange' },
  { id: 'bags', label: 'حقائب ومحافظ', icon: Backpack, tone: 'teal' },
  { id: 'glasses', label: 'نظارات', icon: Eyeglasses, tone: 'indigo' },
  { id: 'books', label: 'كتب ودفاتر', icon: Book, tone: 'green' },
  { id: 'clothes', label: 'ملابس', icon: TShirt, tone: 'slate' },
  { id: 'other', label: 'أخرى', icon: Package, tone: 'slate' },
]
export const lostCat = (id: LostCat) => LOST_CATS.find((c) => c.id === id)!

export interface FoundItem {
  id: string
  cat: LostCat
  icon: Icon
  title: string
  detail: string
  where: string
  building: number
  room?: string
  at: Date
  status: 'waiting' | 'verifying'
  code: string
}
export function foundItems(): FoundItem[] {
  return FOUND_RAW().map((f, i) => ({ ...f, code: `F-${1048 - i * 3}` }))
}
function FOUND_RAW(): Omit<FoundItem, 'code'>[] {
  return [
    { id: 'f-airpods', cat: 'electronics', icon: Headphones, title: 'سماعات لاسلكية بيضاء في علبة شحن', detail: 'علبة شحن بيضاء عليها ملصق صغير. سُلّمت من عامل النظافة.', where: 'مبنى 2 — الدور الأول، قرب القاعة 2111', building: 2, room: '2111', at: workdayBack(13, 20, -1), status: 'waiting' },
    { id: 'f-card', cat: 'cards', icon: CreditCard, title: 'بطاقة صراف بنكية', detail: 'بطاقة باسم طالب. لا تُعرض البيانات حفاظاً على الخصوصية — يتحقق المكتب من الهوية عند الاستلام.', where: 'مبنى 7 — الكافتيريا', building: 7, room: '7001', at: workdayBack(10, 5, -1), status: 'verifying' },
    { id: 'f-keys', cat: 'keys', icon: Key, title: 'مفاتيح سيارة مع ميدالية زرقاء', detail: 'مفتاح سيارة ومفتاحان صغيران على ميدالية زرقاء.', where: 'مواقف الطلاب (P1)', building: 0, at: workdayBack(7, 50, -2), status: 'waiting' },
    { id: 'f-laptop', cat: 'electronics', icon: Laptop, title: 'شاحن حاسب محمول', detail: 'شاحن USB-C بقدرة 65 واط، أسود اللون.', where: 'مبنى 6 — المكتبة المركزية، قاعة الاطلاع', building: 6, room: '6005', at: workdayBack(12, 40, -2), status: 'waiting' },
    { id: 'f-glasses', cat: 'glasses', icon: Eyeglasses, title: 'نظارة طبية بإطار أسود', detail: 'في جراب بني من الجلد.', where: 'مبنى 5 — القاعة 5106', building: 5, room: '5106', at: workdayBack(11, 15, -3), status: 'waiting' },
    { id: 'f-wallet', cat: 'bags', icon: Wallet, title: 'محفظة جلدية بنية', detail: 'محفظة صغيرة دون بطاقات هوية. يُطلب وصف المحتوى عند الاستلام.', where: 'مبنى 1 — منطقة انتظار الاستقبال', building: 1, room: '1001', at: workdayBack(9, 30, -4), status: 'waiting' },
    { id: 'f-watch', cat: 'other', icon: Watch, title: 'ساعة ذكية سوداء', detail: 'سوار رياضي أسود، الشاشة مطفأة.', where: 'الملاعب الرياضية', building: 0, at: workdayBack(17, 10, -5), status: 'waiting' },
    { id: 'f-umbrella', cat: 'other', icon: Umbrella, title: 'مظلة رمادية', detail: 'مظلة قابلة للطي.', where: 'مبنى 2 — المدخل الرئيسي', building: 2, at: workdayBack(8, 20, -6), status: 'waiting' },
    { id: 'f-notebook', cat: 'books', icon: Book, title: 'دفتر محاضرات — شبكات الحاسب', detail: 'دفتر سلكي أزرق عليه ملاحظات مقرر COE351.', where: 'مبنى 2 — القاعة 2108', building: 2, room: '2108', at: workdayBack(10, 50, -6), status: 'waiting' },
  ]
}

export type ReportStatus = 'received' | 'searching' | 'match' | 'returned'
export const REPORT_STEPS: { id: ReportStatus; label: string }[] = [
  { id: 'received', label: 'استُلم البلاغ' },
  { id: 'searching', label: 'قيد البحث' },
  { id: 'match', label: 'تطابق محتمل' },
  { id: 'returned', label: 'تم التسليم' },
]
export interface LostReport {
  id: string
  ref: string
  cat: LostCat
  title: string
  description: string
  building: number
  date: Date
  contact: 'app' | 'email' | 'call'
  status: ReportStatus
  createdAt: Date
  matchId?: string
}
export const DEMO_REPORTS: LostReport[] = [
  { id: 'r-demo', ref: 'LF-48207', cat: 'electronics', title: 'سماعات لاسلكية', description: 'سماعات بيضاء في علبة شحن عليها ملصق صغير، فقدتها بعد محاضرة شبكات الحاسب.', building: 2, date: workdayBack(12, 0, -1), contact: 'app', status: 'match', createdAt: workdayBack(15, 10, -1), matchId: 'f-airpods' },
]

/* =============================== CAREER =================================== */
export type OppKind = 'coop' | 'summer' | 'grad'
export const OPP_KIND_AR: Record<OppKind, string> = { coop: 'تدريب تعاوني', summer: 'تدريب صيفي', grad: 'وظيفة للخريجين' }
export interface Opportunity {
  id: string
  role: string
  org: string // generic — no real company names
  sector: string
  city: string
  kind: OppKind
  duration: string
  deadline: Date
  seats: number
  skills: string[]
  match: number // 0..1 match with the student's plan (demo)
  tone: ToneName
  about: string
}
export function opportunities(): Opportunity[] {
  return [
    { id: 'op-net', role: 'متدرب هندسة شبكات', org: 'مزوّد خدمات اتصالات', sector: 'الاتصالات وتقنية المعلومات', city: 'الرياض', kind: 'coop', duration: 'صيف + فصل دراسي', deadline: today(23, 59, 18), seats: 4, skills: ['شبكات الحاسب', 'التوجيه والتبديل', 'Linux'], match: 0.92, tone: 'blue', about: 'المشاركة في تشغيل ومراقبة الشبكات الأساسية، وإعداد أجهزة التوجيه والتبديل، وتوثيق التغييرات تحت إشراف مهندسين مختصين.' },
    { id: 'op-soc', role: 'متدرب مركز عمليات الأمن السيبراني', org: 'جهة حكومية — قطاع الخدمات الرقمية', sector: 'الأمن السيبراني', city: 'القصيم', kind: 'coop', duration: 'صيف + فصل دراسي', deadline: today(23, 59, 25), seats: 2, skills: ['أمن الشبكات', 'تحليل السجلات', 'SIEM'], match: 0.86, tone: 'red', about: 'متابعة التنبيهات الأمنية وتحليل السجلات ورفع البلاغات، مع التدرّب على إجراءات الاستجابة للحوادث.' },
    { id: 'op-embedded', role: 'متدرب أنظمة مدمجة', org: 'مصنع إلكترونيات وطني', sector: 'التصنيع والإلكترونيات', city: 'بريدة', kind: 'summer', duration: '8 أسابيع', deadline: today(23, 59, 12), seats: 3, skills: ['الميكروكنترولر', 'لغة C', 'الدوائر الرقمية'], match: 0.81, tone: 'teal', about: 'برمجة متحكمات دقيقة واختبار لوحات إلكترونية في خط الإنتاج، والمساهمة في توثيق الاختبارات.' },
    { id: 'op-cloud', role: 'متدرب حوسبة سحابية وعمليات', org: 'شركة حلول تقنية ناشئة', sector: 'البرمجيات والخدمات السحابية', city: 'عن بُعد / الرياض', kind: 'summer', duration: '8 أسابيع', deadline: today(23, 59, 30), seats: 5, skills: ['Linux', 'الحاويات', 'Python'], match: 0.74, tone: 'indigo', about: 'أتمتة النشر ومراقبة الخدمات السحابية، والمشاركة في بناء أدوات داخلية بلغة Python.' },
    { id: 'op-grad', role: 'مهندس حاسب حديث التخرج', org: 'مستشفى تخصصي — إدارة تقنية المعلومات', sector: 'القطاع الصحي', city: 'القصيم', kind: 'grad', duration: 'دوام كامل', deadline: today(23, 59, 40), seats: 1, skills: ['دعم الأنظمة', 'الشبكات', 'التواصل'], match: 0.68, tone: 'green', about: 'دعم الأنظمة الطبية وشبكة المستشفى، ومتابعة طلبات المستخدمين وتحسين جاهزية البنية التحتية.' },
  ]
}
export const oppById = (id: string) => opportunities().find((o) => o.id === id)

export interface GuidanceSession {
  id: string
  title: string
  sub: string
  minutes: number
  tone: ToneName
  slots: { id: string; at: Date }[]
}
export function guidanceSessions(): GuidanceSession[] {
  return [
    { id: 'cv', title: 'مراجعة السيرة الذاتية', sub: 'جلسة فردية مع مرشد مهني لمراجعة سيرتك وتحسينها', minutes: 30, tone: 'blue', slots: [{ id: 'a', at: workday(10, 0, 1) }, { id: 'b', at: workday(12, 30, 1) }, { id: 'c', at: workday(9, 0, 3) }, { id: 'd', at: workday(11, 0, 4) }] },
    { id: 'interview', title: 'التدريب على المقابلات', sub: 'مقابلة تجريبية مع ملاحظات مكتوبة بعد الجلسة', minutes: 45, tone: 'gold', slots: [{ id: 'a', at: workday(13, 0, 2) }, { id: 'b', at: workday(10, 0, 3) }, { id: 'c', at: workday(12, 0, 5) }] },
    { id: 'coop', title: 'الاستعداد للتدريب التعاوني', sub: 'متطلبات التسجيل وخطوات اختيار جهة التدريب', minutes: 30, tone: 'teal', slots: [{ id: 'a', at: workday(11, 0, 1) }, { id: 'b', at: workday(9, 30, 2) }, { id: 'c', at: workday(13, 0, 4) }] },
  ]
}

export const GRAD_CHECKLIST: { id: string; label: string; sub: string }[] = [
  { id: 'ch-hours', label: 'إكمال 85 ساعة معتمدة', sub: 'شرط التسجيل في COE494 والمشروع COE498 حسب الخطة الرسمية' },
  { id: 'ch-option', label: 'اختيار مسار التدريب (أ أو ب)', sub: 'بالتنسيق مع المرشد الأكاديمي' },
  { id: 'ch-cv', label: 'تحديث السيرة الذاتية', sub: 'استخدم منشئ السيرة أو احجز جلسة مراجعة' },
  { id: 'ch-interview', label: 'حضور جلسة التدريب على المقابلات', sub: 'جلسة واحدة على الأقل قبل التقديم' },
  { id: 'ch-apply', label: 'التقديم على جهة تدريب', sub: 'تابع الفرص المتاحة في هذه الصفحة' },
  { id: 'ch-project', label: 'تحديد فكرة مشروع التخرج', sub: 'COE498 / COE496 حسب المسار' },
]
export const GRAD_DONE_DEFAULT = ['ch-hours', 'ch-option']

/* ============================ NEW STUDENT ================================= */
export const BPC_OFFICIAL = {
  vision: 'كليات متميزة بين مؤسسات التعليم الجامعي الأهلي محلياً.',
  mission: 'تقديم تعليم جامعي يسهم في سد حاجة سوق العمل ويحقق المشاركة المجتمعية وفقاً لمعايير الجودة',
  slogan: 'طلابنا فخرنا',
  colleges: 4,
  area: '250 ألف متر مربع',
  buildings: 8,
}

export const WEEK1_CHECKLIST: { id: string; label: string; sub: string }[] = [
  { id: 'w-sis', label: 'سجّل دخولك في النظام الأكاديمي', sub: 'جدولك وخطتك وبياناتك الأكاديمية' },
  { id: 'w-bb', label: 'افتح مقرراتك على Blackboard', sub: 'المحتوى والواجبات والإعلانات' },
  { id: 'w-id', label: 'احصل على بطاقتك الجامعية', sub: 'تحتاجها لإعارة الكتب من المكتبة' },
  { id: 'w-advisor', label: 'تعرّف على مرشدك الأكاديمي', sub: 'الإرشاد الأكاديمي في مبنى كليتك' },
  { id: 'w-map', label: 'جرّب الوصول إلى قاعاتك', sub: 'استخدم الخريطة قبل أول محاضرة' },
  { id: 'w-lib', label: 'زر المكتبة المركزية', sub: 'غرف مذاكرة وخدمات بحث وإعارة' },
]

/* ------------------------------ Helpers ----------------------------------- */
export function daysFrom(d: Date, from = new Date()) {
  return Math.round((startOfDay(d).getTime() - startOfDay(from).getTime()) / 86400000)
}
export function daysWord(n: number) {
  if (n === 0) return 'اليوم'
  if (n === 1) return 'غداً'
  if (n === -1) return 'أمس'
  if (n === 2) return 'بعد يومين'
  if (n === -2) return 'قبل يومين'
  const a = Math.abs(n)
  const unit = a >= 3 && a <= 10 ? 'أيام' : 'يوماً'
  return n > 0 ? `بعد ${a} ${unit}` : `قبل ${a} ${unit}`
}
export const dayAt = (offset: number) => addDays(startOfDay(), offset)
/** 5-digit deterministic-looking reference number. */
export function makeRef(prefix: string) {
  return `${prefix}-${String(48000 + Math.floor(Math.random() * 1999)).padStart(5, '0')}`
}
