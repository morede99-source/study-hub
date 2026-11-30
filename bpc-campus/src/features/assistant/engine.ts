/* ============================================================================
   «مساعد كليات بريدة» — LOCAL INTENT ENGINE (simulated intelligence)
   ---------------------------------------------------------------------------
   No network, no AI service. A deterministic pipeline:
     1. normalize (Arabic letters/digits/tashkeel, Gulf colloquial, English)
     2. tokenize + clitic stripping + typo-tolerant matching (prefix / Levenshtein)
     3. detect cues (where / how-to-get / when / exam / fees …) and entities
        (rooms, offices, buildings, colleges, facilities, courses, programs)
     4. resolve the intent in priority order, using conversation context for
        follow-ups («كيف أوصل لها؟»)
     5. build a structured answer (lead sentence + visual blocks + actions)
   Official facts come from ./knowledge.ts (verified research notes) and the
   services FAQ bank (read-only); campus layout is conceptual; student data is
   demo — every answer cites which.
   ========================================================================== */
import { normalize, stem, extractRoomCodes, plural } from '@/lib/arabic'
import { search, type SearchResult } from '@/lib/search'
import {
  ALL_ROOMS,
  BUILDINGS,
  CAMPUS,
  PLAN,
  PLAN_M_PER_UNIT,
  KIND_LABEL,
  buildingById,
  buildingByNumber,
  campusPath,
  directionsTo,
  directionsToBuilding,
  explainCode,
  levelName,
  placeById,
  roomByCode,
  type Building,
  type Pt,
} from '@/data/campus'
import { PROGRAM, progress, currentCourses } from '@/data/studyplan'
import { STUDENT, SCHEDULE, upcomingExams, classesOn, sessionTimes, studyDay, workday, WEEKDAYS_AR, type ClassSession, type ExamInfo } from '@/data/student'
import { campusEvents } from '@/data/campuslife'
import { addDays, fmtDayMonth, fmtNum, fmtRelative, fmtSAR, fmtTime, greeting, startOfDay } from '@/lib/time'
import { store } from '@/app/store'
// read-only: the FAQ bank and the student's installment plan live in their own features (single source of truth)
import { FAQS, SOURCES as FAQ_SOURCES, type Faq, type DeptLink } from '@/features/services/data'
import { summarize, getProofs, daysLabel, daysUntil, type InstStatus } from '@/features/finance/data'
import {
  ADMISSION_NOTE,
  ATTENDANCE_RULES,
  CALENDAR,
  COLLEGES,
  CONTACTS,
  DEPT_CONTACTS,
  EXAM_DURATION_RULE,
  EXAM_RULES_ALL,
  EXAM_RULES_FINAL,
  FEES,
  FINALS_RULE,
  GPA_RULES,
  LIBRARY_HOURS,
  MIDTERM_GUIDANCE,
  REMARK_RULE,
  SRC,
  WITHDRAW_RULES,
  collegeById,
  type CollegeId,
  type OfficialCollege,
  type OfficialContact,
  type OfficialProgram,
} from './knowledge'
import type { Act, Answer, Block, EngineCtx, IconKey, Intent, Prov, RowItem, Target, Tone } from './types'

/* =============================== Text layer =============================== */
interface Q {
  raw: string
  n: string
  toks: string[]
  forms: Set<string>
  en: boolean
  codes: string[]
}

function prep(raw: string): Q {
  let n = normalize(raw)
  // "21 11" / "2 1 1 1" → "2111" (people type room numbers with spaces)
  n = n.replace(/(\d)\s+(?=\d)/g, '$1')
  const toks = n.split(' ').filter(Boolean)
  const forms = new Set<string>()
  for (const t of toks) {
    forms.add(t)
    forms.add(stem(t))
    // single-letter clitics: و ب ل ف ك (والمكتبه handled by stem; لمكتب / بمبنى here)
    if (/^[وبلفك]/.test(t) && t.length >= 5) {
      forms.add(t.slice(1))
      forms.add(stem(t.slice(1)))
    }
    if (/^[a-z]{4,}s$/.test(t)) forms.add(t.slice(0, -1))
  }
  const latin = (n.match(/[a-z]/g) ?? []).length
  const arabic = (n.match(/[؀-ۿ]/g) ?? []).length
  return { raw, n, toks, forms, en: latin > arabic, codes: extractRoomCodes(n) }
}

function lev(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 9
  const m = a.length
  const n = b.length
  let prev = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    const cur = [i]
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[n]
}

const isLatin = (w: string) => /^[a-z0-9]+$/.test(w)

/** How well one token matches one keyword word (0 = no match). */
function wordMatch(tok: string, w: string): number {
  if (tok === w) return 1
  if (isLatin(w)) {
    if (w.length >= 4 && tok.startsWith(w) && tok.length - w.length <= 2) return 0.9
    if (w.length >= 6 && tok.length >= 6 && !VOCAB.has(tok) && lev(tok, w) <= 1) return 0.7
    return 0
  }
  // Arabic: suffix pronouns / plurals (اختباري، تعليماته، خطتي، جدولي)
  if (w.length >= 3 && tok.startsWith(w) && tok.length - w.length <= 3) return 0.9
  // typos: one edit for 5+ letters, two edits for 8+ — never for a word we already know
  // (otherwise تسجيل ≈ تاجيل, قاعه ≈ ساعه …)
  if (VOCAB.has(tok)) return 0
  if (w.length >= 5 && tok.length >= 5 && lev(tok, w) <= 1) return 0.7
  if (w.length >= 8 && tok.length >= 8 && lev(tok, w) <= 2) return 0.6
  return 0
}

/** every keyword word of the lexicon (filled once the tables below are built) */
const VOCAB = new Set<string>()

/** Keyword lists are written naturally and normalized once at load. */
type KW = string[][]
const K = (...words: string[]): KW =>
  words.map((p) =>
    normalize(p)
      .split(' ')
      .filter(Boolean)
      .map((w) => stem(w)),
  )

/** Best score of any keyword (multi-word keywords need every word; score scales with length). */
function hit(q: Q, kw: KW): number {
  let best = 0
  for (const words of kw) {
    let total = 0
    let ok = true
    for (const w of words) {
      let s = 0
      for (const f of q.forms) {
        const m = wordMatch(f, w)
        if (m > s) s = m
        if (s === 1) break
      }
      if (!s) {
        ok = false
        break
      }
      total += s
    }
    if (ok && total > best) best = total
  }
  return best
}

/* ================================ Lexicon ================================= */
const W = {
  where: K('وين', 'وينه', 'وينها', 'وينهم', 'فين', 'اين', 'مكان', 'موقع', 'دلني', 'دليني', 'اروح', 'where', 'location', 'located', 'find'),
  directions: K('كيف اوصل', 'اوصل', 'وصلني', 'طريق', 'وديني', 'ودني', 'خذني', 'ملاحه', 'اتجاهات', 'directions', 'route', 'navigate', 'navigation', 'get to', 'take me', 'how to go'),
  office: K('مكتب', 'اداره', 'وحده', 'office', 'unit', 'desk'),
  exam: K('اختبار', 'اختبارات', 'امتحان', 'امتحانات', 'ميدترم', 'فاينل', 'كويز', 'exam', 'test', 'midterm', 'final', 'quiz'),
  instr: K('تعليمات', 'قوانين', 'قواعد', 'شروط', 'انظمه', 'لائحه', 'ممنوع', 'مسموح', 'rules', 'instructions', 'allowed', 'policy', 'bring'),
  today: K('اليوم', 'الحين', 'الان', 'today', 'now'),
  tomorrow: K('بكره', 'بكرا', 'باكر', 'باجر', 'غدا', 'غدوه', 'tomorrow'),
  next: K('الجاي', 'الجايه', 'القادم', 'القادمه', 'التالي', 'التاليه', 'next', 'upcoming', 'coming'),
  countdown: K('كم باقي', 'كم بقي', 'متى', 'when', 'how long', 'time left'),
  list: K('اختباراتي', 'امتحاناتي', 'جدول الاختبارات', 'كل الاختبارات', 'my exams', 'exam schedule'),
  schedule: K('جدول', 'جدولي', 'محاضره', 'محاضرات', 'محاضرتي', 'محاضراتي', 'كلاس', 'كلاسات', 'حصه', 'حصص', 'دروس', 'schedule', 'class', 'lecture', 'timetable'),
  have: K('عندي', 'لدي', 'وش عندي', 'have i'),
  courses: K('مقرراتي', 'موادي', 'مقررات الفصل', 'مواد الفصل', 'وش اخذ', 'my courses', 'courses'),
  creditsStrong: K('ساعات معتمده', 'خطتي', 'خطت', 'خطه دراسيه', 'الخطه', 'اتخرج', 'تخرج', 'تخرجي', 'credit', 'credits', 'graduate', 'graduation', 'study plan'),
  hoursWord: K('ساعه', 'ساعات', 'ساعتين', 'hours', 'hour'),
  remain: K('باقي', 'متبقي', 'بقي', 'بقى', 'كم', 'خلصت', 'انهيت', 'انجزت', 'remaining', 'left', 'completed'),
  gpa: K('معدلي', 'المعدل التراكمي', 'تراكمي', 'معدل', 'gpa'),
  highschool: K('ثانوي', 'ثانويه', 'قدرات', 'تحصيلي', 'موزونه', 'aptitude'),
  fees: K('رسوم', 'سداد', 'اسدد', 'يسدد', 'تسديد', 'ادفع', 'دفع', 'قسط', 'اقساط', 'فلوس', 'مبلغ', 'تكلفه', 'تكاليف', 'سعر', 'فاتوره', 'منحه', 'منح جزئيه', 'tuition', 'fees', 'fee', 'pay', 'payment', 'cost', 'installment'),
  admission: K('نسبه القبول', 'شروط القبول', 'نسب القبول', 'متطلبات القبول', 'قبول', 'نسبه', 'نسب', 'admission requirements', 'requirements', 'admission'),
  programs: K('تخصص', 'تخصصات', 'برامج', 'برنامج', 'اقسام', 'majors', 'major', 'programs', 'program', 'specializations', 'departments', 'وش ادرس'),
  reg: K('تسجيل', 'التسجيل', 'اسجل', 'الحذف والاضافه', 'حذف واضافه', 'حذف', 'اضافه', 'registration', 'register', 'enroll', 'add drop'),
  when: K('متى', 'موعد', 'مواعيد', 'تاريخ', 'يبدا', 'تبدا', 'بدايه', 'ينتهي', 'نهايه', 'اخر موعد', 'when', 'date', 'start', 'deadline', 'begin'),
  calendar: K('تقويم', 'التقويم', 'اجازه', 'اجازات', 'عطله', 'calendar', 'holiday', 'vacation'),
  withdraw: K('اعتذار', 'اعتذر', 'انسحاب', 'انسحب', 'تاجيل', 'اجل الفصل', 'withdraw', 'postpone', 'drop course'),
  attendance: K('غياب', 'غيابي', 'حضور', 'حرمان', 'محروم', 'غبت', 'اغيب', 'attendance', 'absence', 'absent'),
  events: K('فعاليه', 'فعاليات', 'ورشه', 'ورش', 'انشطه', 'نشاط', 'ندوه', 'ندوات', 'ملتقى', 'بطوله', 'events', 'event', 'workshop', 'activities'),
  lost: K('ضاع', 'ضاعت', 'ضايع', 'ضايعه', 'فقدت', 'افقد', 'مفقود', 'مفقودات', 'معثورات', 'ضيعت', 'lost', 'missing', 'found'),
  contact: K('رقم', 'ارقام', 'رقمهم', 'تواصل', 'اتواصل', 'اتصل', 'اتصال', 'هاتف', 'تلفون', 'ايميل', 'بريد', 'واتس', 'واتساب', 'contact', 'phone', 'email', 'whatsapp', 'call', 'number', 'reach'),
  id: K('بطاقتي', 'البطاقه الجامعيه', 'الهويه الجامعيه', 'هويتي', 'بطاقه', 'id card', 'student id', 'digital id'),
  greet: K('السلام', 'سلام', 'هلا', 'مرحبا', 'مرحبتين', 'اهلا', 'هاي', 'صباح الخير', 'مساء الخير', 'hi', 'hello', 'hey', 'salam'),
  thanks: K('شكرا', 'مشكور', 'مشكوره', 'يعطيك العافيه', 'تسلم', 'جزاك الله', 'الله يعطيك', 'thanks', 'thank', 'thx'),
  identity: K('وش الخدمات', 'الخدمات اللي تقدمها', 'تقدمها', 'من انت', 'مين انت', 'وش انت', 'ايش انت', 'انت مين', 'عرف بنفسك', 'وش تقدر', 'ايش تقدر', 'وش تسوي', 'تقدر تساعدني', 'كيف تساعدني', 'who are you', 'what can you do', 'what are you', 'help me', 'help'),
  duration: K('مده', 'مدته', 'مدتها', 'كم ساعه', 'كم يطول', 'duration', 'how long'),
  semester: K('الفصل', 'الترم', 'الفصل الدراسي', 'semester', 'term'),
  hours: K('hours', 'دوام', 'دوامهم', 'تفتح', 'يفتح', 'يقفل', 'تقفل', 'مفتوح', 'مفتوحه', 'اوقات', 'opening hours', 'open', 'close'),
  nearest: K('اقرب', 'قريب', 'nearest', 'closest', 'near'),
  parking: K('مواقف', 'موقف', 'باركنق', 'باركينج', 'سيارتي', 'سياره', 'اوقف', 'parking', 'park'),
  years: K('كم سنه', 'كم سنة', 'مده الدراسه', 'سنوات الدراسه', 'how many years', 'how long is'),
  restroom: K('دورات مياه', 'دوره مياه', 'دورات المياه', 'حمام', 'حمامات', 'تواليت', 'wc', 'toilet', 'restroom', 'bathroom', 'washroom'),
  mosque: K('جامع', 'مسجد', 'مصلى', 'مصلي', 'اصلي', 'صلاه', 'mosque', 'prayer', 'pray'),
  pronoun: K('لها', 'له', 'لهم', 'هناك', 'نفسه', 'نفسها', 'there'),
  balance: K('رصيدي', 'رصيد', 'المتبقي علي', 'المتبقي', 'باقي علي', 'كم علي', 'المستحق علي', 'المبلغ المتبقي', 'القسط الجاي', 'القسط القادم', 'القسط التالي', 'متى القسط', 'my balance', 'balance', 'owe', 'outstanding', 'next installment', 'left to pay'),
  results: K('النتايج', 'نتايج', 'النتيجه', 'نتيجتي', 'نتيجه', 'results', 'result', 'grades out'),
  final: K('النهايي', 'النهاييه', 'نهايي', 'نهاييه', 'النهاييات', 'فاينل', 'الفاينل', 'final', 'finals'),
  // («المحاضر» is left out: it would match «محاضرة»)
  staff: K('دكتور', 'الدكتور', 'دكتوره', 'الدكتوره', 'الدكاتره', 'استاذ', 'الاستاذ', 'استاذه', 'instructor', 'professor', 'lecturer', 'doctor', 'dr'),
}

/* -------------------------------- Entities -------------------------------- */
const PLACE_SYN: Record<string, KW> = {
  'dental-clinics': K('عيادات الاسنان', 'علاج اسنان', 'dental clinic'),
  'finance-cashier': K('الصندوق', 'صندوق', 'كاشير', 'cashier'),
  finance: K('الماليه', 'الاداره الماليه', 'الحسابات', 'finance', 'financial', 'accounts office'),
  admissions: K('القبول والمنح', 'اداره القبول', 'القبول', 'admission office', 'admissions', 'grants'),
  registration: K('الشؤون التعليميه', 'الشئون التعليميه', 'التسجيل', 'registrar', 'educational affairs'),
  'student-affairs': K('شؤون الطلاب', 'شئون الطلاب', 'شون الطلاب', 'شؤون الطلبه', 'خطاب تعريف', 'خطاب', 'اوراقي', 'معامله', 'معاملتي', 'student affairs'),
  'exams-unit': K('وحده الاختبارات', 'مكتب الاختبارات', 'قسم الاختبارات', 'exams unit', 'examinations unit', 'اعذار'),
  'it-support': K('الدعم الفني', 'دعم فني', 'الدعم التقني', 'واي فاي', 'الواي فاي', 'الانترنت', 'wifi', 'كلمه المرور', 'كلمه السر', 'باسورد', 'الايميل الجامعي', 'it support', 'technical support', 'helpdesk', 'password'),
  elearning: K('التعلم الالكتروني', 'التعليم الالكتروني', 'بلاك بورد', 'بلاكبورد', 'blackboard', 'lms', 'elearning', 'e learning'),
  'advising-eit': K('الارشاد الاكاديمي', 'ارشاد اكاديمي', 'المرشد الاكاديمي', 'المرشد', 'مرشدي', 'advisor', 'advising'),
  complaints: K('شكوى', 'شكاوى', 'شكوي', 'اشتكي', 'مقترح', 'مقترحات', 'اقتراح', 'complaint', 'complaints', 'suggestion'),
  orientation: K('طالب جديد', 'طلاب جدد', 'مستجد', 'مستجدين', 'orientation', 'new student'),
  library: K('المكتبه', 'مكتبه', 'كتب', 'اعاره', 'استعاره', 'library', 'books'),
  research: K('البحث العلمي', 'مركز البحث', 'مركز الابحاث', 'research'),
  cafeteria: K('كافتيريا', 'كافيتريا', 'كفتيريا', 'مطعم', 'اكل', 'قهوه', 'كوفي', 'فطور', 'غداء', 'cafeteria', 'cafe', 'coffee', 'food', 'canteen', 'lunch'),
  clinic: K('العياده', 'عياده', 'عيادات', 'اسعاف', 'اسعافات', 'طبيب', 'ممرض', 'تعبان', 'clinic', 'first aid', 'nurse', 'sick'),
  clubs: K('الانديه', 'نادي', 'clubs', 'club'),
  career: K('الارشاد المهني', 'التدريب التعاوني', 'تدريب تعاوني', 'تعاوني', 'وظايف', 'وظائف', 'توظيف', 'career', 'internship', 'coop', 'jobs'),
  'activities-hall': K('قاعه الانشطه', 'activities hall'),
  quality: K('الجوده', 'الجوده والتطوير', 'quality'),
  community: K('خدمات المجتمع', 'خدمه المجتمع', 'تطوع', 'community service'),
  awareness: K('الوعي الفكري'),
  'labs-dept': K('المعامل والتجهيزات', 'التجهيزات'),
  'dean-eit': K('عماده الكليه', 'عميد الكليه', 'العميد', 'عماده', 'dean'),
  reception: K('الاستقبال', 'استقبال', 'خدمه العملاء', 'reception', 'help desk', 'front desk'),
}

const BUILDING_SYN: Record<string, KW> = {
  b1: K('مبنى الاداره', 'المبنى الرئيسي', 'الاداره الرئيسيه', 'الاداره', 'admin building', 'administration building', 'main building'),
  b2: K('كليه الهندسه', 'الهندسه', 'هندسه', 'كليتي', 'كليتنا', 'الكليه حقتي', 'my college', 'engineering', 'eit'),
  b3: K('كليه الصيدله', 'الصيدله', 'صيدله', 'كليه طب الاسنان', 'طب الاسنان', 'pharmacy', 'dentistry'),
  b4: K('العلوم الطبيه', 'علوم طبيه', 'الطبيه التطبيقيه', 'التمريض', 'تمريض', 'العلاج الطبيعي', 'applied medical', 'nursing'),
  b5: K('العلوم الاداريه', 'علوم اداريه', 'الاداريه والانسانيه', 'الانسانيه', 'الحقوق', 'حقوق', 'المحاسبه', 'محاسبه', 'اداره الاعمال', 'الموارد البشريه', 'business', 'law', 'accounting', 'humanities'),
  b7: K('مركز الخدمات الطلابيه', 'الخدمات الطلابيه', 'student services', 'student center'),
}

const COLLEGE_SYN: Record<CollegeId, KW> = {
  eit: K('كليه الهندسه', 'الهندسه', 'هندسه', 'حاسب', 'سيبراني', 'معماريه', 'كهربائيه', 'حريق', 'engineering', 'eit', 'computer', 'cyber'),
  pd: K('الصيدله', 'صيدله', 'صيدلي', 'طب الاسنان', 'اسنان', 'pharmacy', 'dentistry', 'dental'),
  ams: K('العلوم الطبيه', 'علوم طبيه', 'الطبيه التطبيقيه', 'تمريض', 'علاج طبيعي', 'معلومات صحيه', 'سجلات طبيه', 'nursing', 'medical', 'physical therapy'),
  arts: K('العلوم الاداريه', 'علوم اداريه', 'الانسانيه', 'حقوق', 'قانون', 'محاسبه', 'اداره الاعمال', 'الموارد البشريه', 'business', 'law', 'accounting'),
}

/** program name → keywords (for admission thresholds of a specific program). */
const PROGRAM_SYN: { college: CollegeId; index: number; kw: KW }[] = [
  { college: 'eit', index: 0, kw: K('هندسه الحاسب', 'هندسه حاسب', 'computer engineering') },
  { college: 'eit', index: 1, kw: K('الامن السيبراني', 'امن سيبراني', 'سيبراني', 'cybersecurity', 'cyber security') },
  { college: 'eit', index: 2, kw: K('الهندسه المعماريه', 'معماريه', 'عماره', 'architecture') },
  { college: 'eit', index: 3, kw: K('هندسه القوى', 'القوى الكهربائيه', 'electrical power') },
  { college: 'eit', index: 4, kw: K('الاتصالات والالكترونيات', 'اتصالات', 'communications') },
  { college: 'eit', index: 5, kw: K('الوقايه والحمايه', 'الحريق', 'fire protection') },
  { college: 'pd', index: 0, kw: K('طب وجراحه الاسنان', 'طب الاسنان', 'dentistry') },
  { college: 'pd', index: 1, kw: K('دكتور صيدلي', 'فارم دي', 'pharmd', 'pharm d') },
  { college: 'pd', index: 2, kw: K('العلوم الصيدليه', 'علوم صيدليه', 'pharmaceutical sciences') },
  { college: 'pd', index: 3, kw: K('مساعد طبيب اسنان', 'مساعد طبيب', 'dental assistant') },
  { college: 'ams', index: 0, kw: K('التمريض', 'تمريض', 'nursing') },
  { college: 'ams', index: 1, kw: K('العلاج الطبيعي', 'علاج طبيعي', 'physical therapy', 'physiotherapy') },
  { college: 'ams', index: 2, kw: K('المعلومات الصحيه', 'السجلات الطبيه', 'health information') },
  { college: 'arts', index: 0, kw: K('اداره الاعمال', 'business administration') },
  { college: 'arts', index: 1, kw: K('المحاسبه', 'محاسبه', 'accounting') },
  { college: 'arts', index: 2, kw: K('الموارد البشريه', 'موارد بشريه', 'human resource') },
  { college: 'arts', index: 3, kw: K('الحقوق', 'حقوق', 'قانون', 'law') },
]

for (const kw of [...Object.values(W), ...Object.values(PLACE_SYN), ...Object.values(BUILDING_SYN), ...Object.values(COLLEGE_SYN), ...PROGRAM_SYN.map((p) => p.kw)]) {
  for (const words of kw) for (const w of words) VOCAB.add(w)
}
;['قاعه', 'ساعه', 'مكتب', 'مبنى', 'كليه', 'دور', 'غرفه', 'معمل'].forEach((w) => VOCAB.add(w))

function best<T extends string>(q: Q, table: Record<T, KW>): { id: T; s: number } | null {
  let out: { id: T; s: number } | null = null
  for (const id of Object.keys(table) as T[]) {
    const s = hit(q, table[id])
    if (s > (out?.s ?? 0)) out = { id, s }
  }
  return out
}

function detectProgram(q: Q): { college: OfficialCollege; program: OfficialProgram } | null {
  let out: { college: CollegeId; index: number; s: number } | null = null
  for (const p of PROGRAM_SYN) {
    const s = hit(q, p.kw)
    if (s > (out?.s ?? 0)) out = { college: p.college, index: p.index, s }
  }
  if (!out) return null
  const c = collegeById(out.college)
  return { college: c, program: c.programs[out.index] }
}

function detectBuildingNumber(q: Q): Building | undefined {
  const m = q.n.match(/(?:مبني|مبنى|المبني|المبنى|building|bldg)\s*(?:رقم\s*)?(\d)(?!\d)/)
  return m ? buildingByNumber(Number(m[1])) : undefined
}

/** Course mentioned by code (COE351) or by a distinctive word of its title (شبكات). */
function detectCourse(q: Q): ClassSession | undefined {
  const m = q.n.match(/\b([a-z]{2,4})\s?(\d{3})\b/)
  if (m) {
    const code = `${m[1].toUpperCase()}${m[2]}`
    const s = SCHEDULE.find((c) => c.code === code)
    if (s) return s
  }
  const STOP = new Set(['انظمه', 'هندسه', 'حاسب', 'علوم', 'مقدمه'])
  let out: { s: ClassSession; score: number } | undefined
  const seen = new Set<string>()
  for (const c of SCHEDULE) {
    if (seen.has(c.code)) continue
    seen.add(c.code)
    const words = normalize(c.title)
      .split(' ')
      .map(stem)
      .filter((w) => w.length >= 4 && !STOP.has(w))
    if (!words.length) continue
    const hits = words.filter((w) => hit(q, [[w]]) >= 0.9).length
    const score = hits / words.length
    if (hits && score > (out?.score ?? 0)) out = { s: c, score }
  }
  return out?.s
}

/** A named room such as «معمل الشبكات» or «مرسم العمارة». */
const ROOM_CUE = K('معمل', 'مختبر', 'مرسم', 'قاعه', 'غرفه', 'lab', 'studio', 'room')
const NAMED_ROOMS = (() => {
  const seen = new Set<string>()
  const STOP = new Set(['معمل', 'قاعه', 'غرفه', 'مرسم', 'منطقه', 'مكاتب', 'اداريه', 'اعضاء', 'هيئه', 'تدريس'])
  return ALL_ROOMS.filter((r) => r.kind !== 'lecture' && !r.placeId && !seen.has(r.name) && (seen.add(r.name), true)).map((r) => ({
    code: r.code,
    words: normalize(r.name)
      .split(' ')
      .map(stem)
      .filter((w) => w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w)),
  }))
})()
function detectNamedRoom(q: Q): string | undefined {
  if (!hit(q, ROOM_CUE)) return undefined
  let out: { code: string; score: number } | undefined
  for (const r of NAMED_ROOMS) {
    if (!r.words.length) continue
    const hits = r.words.filter((w) => hit(q, [[w]]) >= 0.9).length
    const score = hits / r.words.length
    if (score >= 0.5 && score > (out?.score ?? 0)) out = { code: r.code, score }
  }
  return out?.code
}

const WEEKDAY_KW: KW[] = [K('الاحد', 'sunday'), K('الاثنين', 'الاتنين', 'monday'), K('الثلاثاء', 'الثلاثا', 'tuesday'), K('الاربعاء', 'الاربعا', 'wednesday'), K('الخميس', 'thursday'), K('الجمعه', 'friday'), K('السبت', 'saturday')]
function weekdayOf(q: Q): number | undefined {
  const i = WEEKDAY_KW.findIndex((kw) => hit(q, kw) >= 0.9)
  return i >= 0 ? i : undefined
}

/* ================================ Helpers ================================= */
const LV = ['الأرضي', 'الأول', 'الثاني', 'الثالث']
const lvShort = (l: number) => LV[l] ?? String(l)
const DEPT_IDS = new Set(['admissions', 'registration', 'finance', 'student-affairs', 'exams-unit', 'it-support', 'elearning', 'library', 'advising-eit', 'complaints', 'career', 'quality', 'community', 'research', 'reception', 'clinic'])
const deptOf = (placeId: string) => (placeId === 'finance-cashier' ? 'finance' : DEPT_IDS.has(placeId) ? placeId : undefined)

const sameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime()

const go = (tab: 'home' | 'map' | 'exams' | 'assistant' | 'profile', screen?: string, params?: Record<string, any>): Target => ({ t: 'go', tab, screen, params })
const push = (screen: string, params?: Record<string, any>): Target => ({ t: 'push', screen, params })
const present = (screen: string, params?: Record<string, any>): Target => ({ t: 'present', screen, params })
const ask = (text: string): Target => ({ t: 'ask', text })

const official = (s: { title: string; url: string }): Prov => ({ kind: 'official', title: s.title, url: s.url })
const CONCEPT_LAYOUT: Prov = { kind: 'concept', title: 'المواقع وأرقام القاعات من المخطط التصوري للحرم (ليست مخططاً معمارياً رسمياً)' }
const DEMO_STUDENT: Prov = { kind: 'demo', title: 'بيانات الطالب (الجدول والاختبارات والتقدم) توضيحية لأغراض العرض' }

function A(p: Partial<Answer> & Pick<Answer, 'intent' | 'lead'>): Answer {
  return { thinking: 'يكتب…', blocks: [], actions: [], related: [], sources: [], followups: [], ...p }
}

/** Where a building sits on the (conceptual) campus, in plain words. */
function positionOf(b: Building): string {
  const cx = b.fp.x + b.fp.w / 2
  const cy = b.fp.y + b.fp.d / 2
  if (cy > 520) return 'قرب البوابة الرئيسية جنوب الحرم'
  if (cy < 170) return cx < CAMPUS.spineX ? 'في الجهة الشمالية الغربية من الحرم' : 'في الجهة الشمالية من الحرم'
  if (Math.abs(cx - CAMPUS.spineX) < 70) return 'وسط الحرم بجوار الممشى الرئيسي'
  return cx < CAMPUS.spineX ? 'غرب الممشى الرئيسي' : 'شرق الممشى الرئيسي'
}

/** Map viewport around a building + optional route (map units). */
function focusFor(pts: Pt[], pad = 26) {
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  const x = Math.min(...xs) - pad
  const y = Math.min(...ys) - pad
  return { x, y, w: Math.max(...xs) - x + pad, h: Math.max(...ys) - y + pad }
}
const bldgPts = (b: Building): Pt[] => [
  { x: b.fp.x, y: b.fp.y - b.levels * 7 },
  { x: b.fp.x + b.fp.w + b.levels * 2.4, y: b.fp.y + b.fp.d },
]

const contactItems = (cs: OfficialContact[]) => cs.map((c) => ({ kind: c.kind, label: c.label, value: c.value }))
const GENERAL_CONTACTS = [CONTACTS.main, CONTACTS.email, CONTACTS.whatsapp]

/** Map focus around the destination: the building + the last stretch of the route. */
const nearEnd = (route: Pt[], r = 150) => {
  const e = route[route.length - 1]
  return route.filter((p) => Math.hypot(p.x - e.x, p.y - e.y) <= r)
}
/* Arabic counted nouns (plural() from @/lib/arabic: 1 · 2 · 3–10 · 11+) */
export const hrs = (n: number) => plural(n, ['ساعة واحدة', 'ساعتين', 'ساعات', 'ساعة'])
const mins = (n: number) => plural(n, ['دقيقة واحدة', 'دقيقتين', 'دقائق', 'دقيقة'])
const seats = (n: number) => plural(n, ['مقعد واحد', 'مقعدان', 'مقاعد', 'مقعداً'])
const programsN = (n: number) => plural(n, ['برنامج واحد', 'برنامجان', 'برامج', 'برنامجاً'])
const examsN = (n: number) => plural(n, ['اختبار واحد', 'اختباران', 'اختبارات', 'اختباراً'])
const lecturesN = (n: number) => plural(n, ['محاضرة واحدة', 'محاضرتان', 'محاضرات', 'محاضرة'])
const coursesN = (n: number) => plural(n, ['مقرر واحد', 'مقرران', 'مقررات', 'مقرراً'])
const termsN = (n: number) => plural(n, ['فصل واحد', 'فصلين', 'فصول', 'فصلاً'])
const buildingsN = (n: number) => plural(n, ['مبنى واحد', 'مبنيين', 'مبانٍ', 'مبنى'])
/** «5 سنوات» · «4 سنوات ونصف» (4.5 in the official majors table) */
const yearsText = (y: string) => {
  const n = Number(y)
  const whole = Math.floor(n)
  const base = plural(whole, ['سنة واحدة', 'سنتين', 'سنوات', 'سنة'])
  return n % 1 ? `${base} ونصف` : base
}
/** «نحو 8 دقائق مشياً (555 م) من مواقف الطلاب (P1)» — the canonical room distance (directionsTo). */
const walkFrom = (minutes: number, meters?: number) => `نحو **${mins(minutes)}** مشياً${meters ? ` (${meters} م)` : ''} من ${CAMPUS.youAreHere.label}`

/* English replies (core intents) */
const LV_EN = ['ground floor', 'first floor', 'second floor', 'third floor']
const lvEn = (l: number) => LV_EN[l] ?? `floor ${l}`
const fmtTimeEn = (d: Date) => new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(d).toLowerCase()
const fmtDateEn = (d: Date) => new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(d)
const sar = (n: number) => `${fmtNum(n)} SAR`
const walkEn = (minutes: number, meters?: number) => `about a **${minutes}-minute walk**${meters ? ` (${meters} m)` : ''} from Student Parking (P1)`
/** pick the English lead when the question was asked in English */
const say = (q: Q, ar: string, en: string) => (q.en ? en : ar)

/** «2025/12/28» (official calendar) → «الأحد 28 ديسمبر 2025» */
const gregAr = (g: string) => {
  const [y, m, d] = g.split('/').map(Number)
  const dt = new Date(y, m - 1, d)
  return `${WEEKDAYS_AR[dt.getDay()]} ${fmtDayMonth(dt)} ${y}`
}
/** «الأحد – الخميس · 8:00 ص – 2:30 م» → two rows */
const hoursRows = (h: string) => {
  const [days, time] = h.split(' · ')
  return time ? [{ label: 'أيام العمل', value: days }, { label: 'ساعات العمل', value: time }] : [{ label: 'أوقات العمل', value: h }]
}

const nameWithEn = (ar: string, en: string | undefined, q: Q) => (q.en && en ? `${ar} (${en})` : ar)

/* =============================== Answers ================================== */

/* ---------------------------------- Rooms --------------------------------- */
function roomAnswer(code: string, q: Q, directions: boolean): Answer {
  const r = roomByCode(code)!
  if (r.placeId) return placeAnswer(r.placeId, q, directions)
  const b = buildingByNumber(r.building)!
  const d = directionsTo(code)!
  const isLecture = r.kind === 'lecture'
  const label = isLecture ? `قاعة ${code}` : nameWithEn(r.name, r.nameEn, q)
  let lead = isLecture
    ? `**قاعة ${code}** موجودة في **مبنى ${b.number}**، ${b.name}، **${levelName(r.level)}**.`
    : `**${label}** (${code}) في **مبنى ${b.number}**، ${b.name}، **${levelName(r.level)}**.`
  if (directions) lead += ` الطريق إليها ${walkFrom(d.minutes, d.totalMeters)}.`
  if (q.en) {
    lead = isLecture
      ? `**Room ${code}** is in **Building ${b.number}** (${b.nameEn}), on the **${lvEn(r.level)}**.`
      : `The **${r.nameEn ?? r.name}** (${code}) is in **Building ${b.number}** (${b.nameEn}), on the **${lvEn(r.level)}**.`
    lead += directions ? ` It's ${walkEn(d.minutes, d.totalMeters)}.` : ` The floor plan and details below are in Arabic.`
  }

  const blocks: Block[] = [
    { k: 'plan', building: b.number, level: r.level, highlight: code, route: d.plan, caption: `${levelName(r.level)} · مبنى ${b.number}` },
    {
      k: 'facts',
      items: [
        { label: 'المبنى', value: String(b.number), sub: b.short },
        { label: 'الدور', value: lvShort(r.level), sub: r.level === 0 ? 'بجوار المدخل' : r.level === 1 ? 'درج أو مصعد' : 'مصعد متاح' },
        { label: isLecture ? 'القاعة' : 'الرقم', value: code, sub: r.capacity ? seats(r.capacity) : KIND_LABEL[r.kind] },
      ],
    },
  ]
  if (directions) blocks.push({ k: 'steps', items: d.steps.map((s) => ({ icon: s.icon as IconKey, text: s.text })), meta: `${d.minutes} د · ${d.totalMeters} م` })

  const sources: Prov[] = [CONCEPT_LAYOUT]
  const exam = upcomingExams().find((e) => e.room === code)
  if (exam) {
    const today = sameDay(exam.start, new Date())
    blocks.push({ k: 'notice', tone: 'gold', icon: 'exam', title: today ? 'لديك اختبار في هذه القاعة اليوم' : 'لديك اختبار في هذه القاعة', text: `${exam.title} (${exam.code}) — ${today ? 'اليوم' : fmtDayMonth(exam.start)} الساعة ${fmtTime(exam.start)} · المقعد ${exam.seat}.` })
  }
  const classes = SCHEDULE.filter((s) => s.room === code)
  if (classes.length) {
    const days = [...new Set(classes.map((c) => WEEKDAYS_AR[c.day]))].join(' و')
    blocks.push({ k: 'rows', title: 'محاضراتك في هذه القاعة', prov: 'demo', items: [{ icon: 'cap', tone: 'blue', title: classes[0].title, en: classes[0].code, sub: `${days} · ${fmtTime(sessionTimes(classes[0], new Date()).start)}`, to: go('profile', 'course', { code: classes[0].code }) }] })
  }
  if (exam || classes.length) sources.push(DEMO_STUDENT)

  return A({
    intent: 'room',
    thinking: 'أبحث في مخطط الحرم…',
    lead,
    blocks,
    actions: [
      { label: 'ابدأ الملاحة', icon: 'nav', to: present('wayfinding', { code }), primary: true },
      { label: 'عرض الموقع', icon: 'pin', to: go('map', 'room', { code }) },
      { label: 'مخطط الدور', icon: 'plan', to: go('map', 'floorPlan', { building: b.number, level: r.level, highlight: code }) },
    ],
    related: [
      { label: 'أقرب دورات مياه', icon: 'wc', to: ask('وين أقرب دورات مياه؟') },
      { label: 'مسار ميسّر بالمصعد', icon: 'elevator', to: present('wayfinding', { code, accessible: true }) },
      { label: 'الكافتيريا', icon: 'coffee', to: ask('وين الكافتيريا؟') },
    ],
    sources,
    followups: directions ? ['وين أقرب دورات مياه؟', 'وش عندي محاضرات اليوم؟', 'متى اختباري الجاي؟'] : ['كيف أوصل لها؟', 'وين أقرب دورات مياه؟', 'وش عندي محاضرات اليوم؟'],
    entity: { type: 'room', code },
    en: q.en,
  })
}

function roomInvalid(code: string, q: Q): Answer {
  const why = explainCode(code)
  const reason = why.ok ? '' : why.reason
  const b = buildingByNumber(Number(code[0]))
  const lvl = Number(code[1])
  const floor = b?.floors.find((f) => f.level === lvl) ?? b?.floors[0]
  const near = floor ? floor.rooms.filter((r) => r.kind === 'lecture' || r.kind === 'lab').slice(-3) : []
  return A({
    intent: 'room-invalid',
    thinking: 'أبحث في مخطط الحرم…',
    lead: `لم أجد **القاعة ${code}** في مخطط الحرم. ${reason}`,
    blocks: [
      { k: 'notice', tone: 'slate', icon: 'info', title: 'كيف تقرأ رقم القاعة؟', text: 'الرقم المكوّن من 4 أرقام: الأول رقم المبنى، الثاني رقم الدور، والأخيران رقم القاعة. مثال: 2111 = مبنى 2، الدور الأول، القاعة 11.' },
      ...(near.length
        ? [{ k: 'rows' as const, title: b ? `قاعات في ${b.short}` : 'قاعات مقترحة', items: near.map<RowItem>((r) => ({ icon: r.kind === 'lab' ? 'laptop' : 'door', tone: 'blue', title: r.kind === 'lecture' ? `القاعة ${r.code}` : `${r.name} · ${r.code}`, sub: `مبنى ${r.building} · ${levelName(r.level)}`, to: ask(`وين قاعة ${r.code}؟`) })) }]
        : []),
    ],
    actions: [{ label: 'تصفح الخريطة', icon: 'map', to: go('map', 'map'), primary: true }],
    sources: [CONCEPT_LAYOUT],
    followups: ['وين قاعة 2111؟', 'وين كلية الهندسة؟'],
    en: q.en,
  })
}

/* --------------------------------- Courses -------------------------------- */
function courseAnswer(c: ClassSession, q: Q, directions: boolean): Answer {
  const sessions = SCHEDULE.filter((s) => s.code === c.code)
  const days = [...new Set(sessions.map((s) => WEEKDAYS_AR[s.day]))].join(' و')
  const r = roomByCode(c.room)!
  const b = buildingByNumber(r.building)!
  const base = roomAnswer(c.room, q, directions)
  return {
    ...base,
    intent: 'course',
    thinking: 'أراجع جدولك الدراسي…',
    lead: `${c.kind === 'lab' ? 'معمل' : 'محاضرة'} **${c.title}** (${c.code}) في **القاعة ${c.room}** — مبنى ${b.number}، ${levelName(r.level)}، أيام **${days}** الساعة **${fmtTime(sessionTimes(c, new Date()).start)}**.`,
    blocks: base.blocks.filter((x) => x.k !== 'rows'),
    actions: [base.actions[0], base.actions[1], { label: 'تفاصيل المقرر', icon: 'book', to: go('profile', 'course', { code: c.code }) }],
    sources: [DEMO_STUDENT, CONCEPT_LAYOUT],
    followups: ['كيف أوصل لها؟', 'متى اختباري الجاي؟', 'وش عندي محاضرات اليوم؟'],
  }
}

/* ------------------------- Advisor & instructors ------------------------- */
/* Staff are shown by ROLE only («المرشد الأكاديمي», «أستاذ المقرر», «مشرف المعمل») — no names. */
const FACULTY_OFFICE = '2202'

function advisorAnswer(q: Q, directions: boolean): Answer {
  const p = placeById(STUDENT.advisorPlaceId)!
  const r = roomByCode(p.room!)!
  const base = placeAnswer(p.id, q, directions)
  return {
    ...base,
    thinking: 'أراجع بياناتك الأكاديمية…',
    lead: say(
      q,
      `مرشدك الأكاديمي في **${p.name}** — **مبنى ${r.building}**، **${levelName(r.level)}**، مكتب **${r.code}**. في التطبيق الفعلي يظهر اسم مرشدك ومواعيد ساعاته المكتبية بعد الربط بنظام الطلاب.`,
      `Your academic advisor is in **${p.nameEn}** — **Building ${r.building}**, **${lvEn(r.level)}**, office **${r.code}**. In the live app your advisor's name and office hours appear once it's linked to the student system.`,
    ),
    sources: [{ kind: 'demo', title: 'ارتباط الطالب بمرشد أكاديمي توضيحي — لا تُعرض أسماء أعضاء هيئة التدريس في النموذج' }, CONCEPT_LAYOUT],
    followups: ['كيف أوصل لها؟', 'كم باقي لي ساعة في خطتي؟', 'كيف أعتذر عن مقرر؟'],
  }
}

/** «وين مكتب دكتور الشبكات؟» → the course's instructor (by role) and the faculty offices. */
function instructorAnswer(q: Q, directions: boolean, c?: ClassSession): Answer {
  const r = roomByCode(FACULTY_OFFICE)!
  const base = roomAnswer(FACULTY_OFFICE, q, directions)
  const role = c?.kind === 'lab' ? 'مشرف معمل' : 'أستاذ مقرر'
  return {
    ...base,
    intent: 'place',
    thinking: 'أراجع جدولك الدراسي…',
    lead: c
      ? `${role} **${c.title}** (${c.code}) تجده في **مكاتب أعضاء هيئة التدريس** — **مبنى ${r.building}**، **${levelName(r.level)}** (${r.code}–2203)، أو بعد المحاضرة في **القاعة ${c.room}**.`
      : `**مكاتب أعضاء هيئة التدريس** لكلية الهندسة في **مبنى ${r.building}**، **${levelName(r.level)}** (${r.code}–2203).`,
    blocks: base.blocks.filter((b) => b.k !== 'rows' && b.k !== 'notice'),
    actions: c ? [base.actions[0], base.actions[1], { label: 'تفاصيل المقرر', icon: 'book', to: go('profile', 'course', { code: c.code }) }] : base.actions,
    sources: [{ kind: 'demo', title: 'المحاضرون يظهرون بالصفة فقط (أستاذ المقرر / مشرف المعمل) — بيانات توضيحية' }, CONCEPT_LAYOUT],
    followups: ['كيف أوصل لها؟', 'مين مرشدي؟', 'وش عندي اليوم؟'],
  }
}

/* --------------------------------- Places --------------------------------- */
const DEPT_NOTE: Record<string, { title: string; text: string; tone: 'slate' | 'gold' | 'blue' }> = {
  finance: { tone: 'gold', title: 'السداد والاستفسارات', text: `${FEES.cashier} لا توجد أرقام تواصل منشورة للإدارة المالية على الموقع الرسمي.` },
  'finance-cashier': { tone: 'gold', title: 'عن الصندوق', text: `«الصندوق» هو جهة السداد الوحيدة المسمّاة في المصادر الرسمية: تُسدَّد فيه دفعة التسجيل 2,500 ريال، ويُسلَّم إيصال السداد لإدارة القبول.` },
  'student-affairs': { tone: 'slate', title: 'بيانات التواصل', text: 'لا توجد أرقام أو بريد منشور لشؤون الطلاب على الموقع الرسمي — استخدم القنوات العامة للكليات.' },
  'it-support': { tone: 'slate', title: 'بيانات التواصل', text: 'لا يوجد رقم أو بريد منشور للدعم الفني على الموقع الرسمي.' },
  'exams-unit': { tone: 'slate', title: 'لوائح الاختبارات', text: 'تعليمات الاختبارات الرسمية منشورة في «القواعد التنفيذية للائحة الدراسة والاختبارات».' },
  complaints: { tone: 'slate', title: 'القناة الرسمية', text: 'القناة العامة المنشورة هي نموذج «اترك لنا رسالة» في صفحة «اتصل بنا» بالموقع الرسمي، ويمكنك أيضاً إرسال شكوى أو مقترح من التطبيق.' },
}

function placeAnswer(id: string, q: Q, directions: boolean, focusHours = false, asService = false): Answer {
  const p = placeById(id)
  if (!p) return fallback(q)
  if (id === 'mosque') return mosqueAnswer(q, directions)
  const b = buildingByNumber(p.building)!
  const r = p.room ? roomByCode(p.room) : undefined
  const name = nameWithEn(p.name, q.en ? p.nameEn : undefined, q)
  const occupiesBuilding = b.name === p.name || (b.kind === 'library' && id === 'library')
  const d = p.room ? directionsTo(p.room) : null
  const route = campusPath(b)

  let lead = occupiesBuilding
    ? `**${name}** تشغل **مبنى ${b.number}** ${positionOf(b)}${r ? `، ومكتب ${r.name} في **${levelName(r.level)}** (${r.code})` : ''}.`
    : `**${name}** في **مبنى ${b.number}** — ${b.name}، **${levelName(p.level)}**${p.room ? `، ${p.kind === 'facility' || p.kind === 'clinic' ? 'رقم' : 'مكتب'} **${p.room}**` : ''}.`
  if (id === 'finance-cashier') lead = `السداد يتم في **الصندوق** — مبنى ${b.number}، ${b.name}، **${levelName(p.level)}**، مكتب **${p.room}** بجوار الإدارة المالية.`
  if (id === 'complaints' && asService) lead = `تقدر ترفع **شكوى أو مقترح** مباشرة من التطبيق وتتابع حالتها، أو تراجع مكتب **${p.name}** في مبنى ${b.number}، ${levelName(p.level)} (${p.room}).`
  if (directions && d) lead += ` الطريق إليها ${walkFrom(d.minutes, d.totalMeters)}.`
  if (focusHours) {
    lead =
      id === 'library'
        ? `دوام **المكتبة المركزية** الصباحي من **${LIBRARY_HOURS.morning}**، والمسائي من **${LIBRARY_HOURS.evening}** — حسب صفحتها الرسمية، التي لا تحدد أيام الأسبوع. وتقع على المخطط التصوري في **مبنى ${b.number}**${r ? `، ومكتب الإعارة في ${levelName(r.level)} (${r.code})` : ''}.`
        : `أوقات عمل **${p.name}** (توضيحية): ${b.hours}. ${lead}`
  }
  if (q.en) {
    const where = occupiesBuilding
      ? `occupies **Building ${b.number}** on the campus map${r ? `; its front desk is on the **${lvEn(r.level)}** (${r.code})` : ''}`
      : `is in **Building ${b.number}** (${b.nameEn}), on the **${lvEn(p.level)}**${p.room ? `, ${p.kind === 'facility' || p.kind === 'clinic' ? 'no.' : 'office'} **${p.room}**` : ''}`
    lead = `The **${p.nameEn}** ${where}.`
    if (focusHours && id === 'library') lead = `The **Central Library** is open **8:00 am – 2:45 pm** (morning) and **5:00 – 8:00 pm** (evening), per its official page. It's in **Building ${b.number}** on the concept map.`
    if (directions && d) lead += ` It's ${walkEn(d.minutes, d.totalMeters)}.`
  }

  const blocks: Block[] = []
  if (directions) {
    blocks.push({ k: 'map', focus: focusFor([...nearEnd(route), ...bldgPts(b)], 34), selected: b.id, route, youAreHere: true, caption: `من ${CAMPUS.youAreHere.label} إلى مبنى ${b.number}` })
  } else if (r) {
    blocks.push({ k: 'plan', building: b.number, level: r.level, highlight: r.code, route: d?.plan, caption: `${levelName(r.level)} · مبنى ${b.number}` })
  }
  blocks.push({
    k: 'facts',
    items: [
      { label: 'المبنى', value: String(b.number), sub: b.short },
      { label: 'الدور', value: lvShort(p.level), sub: p.level === 0 ? 'بجوار المدخل' : 'درج أو مصعد' },
      { label: p.kind === 'facility' || p.kind === 'clinic' ? 'الرقم' : 'المكتب', value: p.room ?? '—', sub: r ? KIND_LABEL[r.kind] : undefined },
    ],
  })
  if (directions && d) blocks.push({ k: 'steps', items: d.steps.map((s) => ({ icon: s.icon as IconKey, text: s.text })), meta: `${d.minutes} د · ${d.totalMeters} م` })

  const sources: Prov[] = []
  if (id === 'library') {
    blocks.push({ k: 'hours', prov: 'official', rows: [{ label: 'الدوام الصباحي', value: LIBRARY_HOURS.morning }, { label: 'الدوام المسائي', value: LIBRARY_HOURS.evening }] })
    sources.push(official(SRC.library))
  } else {
    blocks.push({ k: 'hours', prov: 'demo', rows: hoursRows(b.hours) })
  }

  const note = DEPT_NOTE[id]
  if (note) blocks.push({ k: 'notice', tone: note.tone, icon: id.startsWith('finance') ? 'wallet' : 'info', title: note.title, text: note.text })
  if (id === 'student-affairs') {
    blocks.push({ k: 'tags', title: 'أقسام إدارة شؤون الطلاب والخريجين (رسمي)', items: ['الأنشطة الطلابية', 'التخطيط المهني والتوجيه', 'الإرشاد الأكاديمي', 'شؤون الخريجين'] })
    sources.push(official(SRC.eduAffairs))
  }
  const dept = deptOf(id)
  const deptContacts = dept ? DEPT_CONTACTS[dept] : undefined
  if (deptContacts) {
    blocks.push({ k: 'contacts', title: 'قنوات التواصل الرسمية', items: contactItems(deptContacts) })
    deptContacts.forEach((c) => sources.push(official(c.source)))
  } else if (id === 'finance' || id === 'finance-cashier' || id === 'student-affairs' || id === 'it-support') {
    blocks.push({ k: 'contacts', title: 'القنوات العامة للكليات', items: contactItems(GENERAL_CONTACTS) })
    sources.push(official(SRC.contact))
  }
  if (id.startsWith('finance')) sources.push(official(SRC.majors))
  if (id === 'elearning') sources.push(official(SRC.elearning))
  if (p.official && !sources.some((s) => s.kind === 'official')) sources.push({ kind: 'official', title: `اسم الجهة «${p.name}» كما يرد في الموقع الرسمي`, url: 'https://www.bpc.edu.sa/ar/' })
  sources.push(CONCEPT_LAYOUT)

  const actions: Act[] = []
  if (id === 'complaints' && asService) actions.push({ label: 'إرسال شكوى', icon: 'chat', to: push('feedback', { type: 'complaint' }), primary: true }, { label: 'تقديم مقترح', icon: 'sparkle', to: push('feedback', { type: 'suggestion' }) })
  if (p.room) actions.push({ label: 'ابدأ الملاحة', icon: 'nav', to: present('wayfinding', { code: p.room }), primary: true })
  actions.push({ label: 'عرض الموقع', icon: 'pin', to: go('map', 'place', { id }), primary: !p.room })
  if (id === 'complaints' && asService) actions.splice(2)
  const SPECIAL: Record<string, Act> = {
    library: { label: 'خدمات المكتبة', icon: 'book', to: push('library') },
    'lost-found': { label: 'أبلغ عن مفقود', icon: 'package', to: push('lostFound') },
    career: { label: 'التدريب والتوظيف', icon: 'briefcase', to: push('career') },
    complaints: { label: 'إرسال شكوى', icon: 'chat', to: push('feedback', { type: 'complaint' }) },
    clubs: { label: 'الفعاليات', icon: 'megaphone', to: push('events') },
    'activities-hall': { label: 'الفعاليات', icon: 'megaphone', to: push('events') },
    orientation: { label: 'دليل الطالب الجديد', icon: 'student', to: push('newStudent') },
    'finance-cashier': { label: 'الرسوم والمدفوعات', icon: 'wallet', to: go('profile', 'finance') },
  }
  if (SPECIAL[id] && !(id === 'complaints' && asService)) actions.push(SPECIAL[id])
  else if (dept) actions.push({ label: 'تفاصيل الإدارة', icon: 'info', to: push('department', { id: dept }) })

  // related: neighbours in the same building + topical shortcuts
  const related: Answer['related'] = []
  if (id === 'finance') related.push({ label: 'كيف أسدد الرسوم؟', icon: 'wallet', to: ask('كيف أسدد الرسوم؟') })
  if (id === 'finance') related.push({ label: 'الصندوق', icon: 'receipt', to: ask('وين الصندوق؟') })
  if (id === 'admissions') related.push({ label: 'شروط القبول', icon: 'cap', to: ask('وش شروط القبول؟') })
  if (id === 'registration') related.push({ label: 'مواعيد التسجيل', icon: 'calendar', to: ask('متى يبدأ التسجيل؟') })
  if (id === 'elearning') related.push({ label: 'فتح Blackboard', icon: 'web', to: { t: 'toast', title: 'buraydah.blackboard.com', body: 'رابط منصة Blackboard الرسمي — يُفتح في المتصفح في التطبيق الفعلي.', tone: 'info' } })
  for (const other of b.floors.flatMap((f) => f.rooms).filter((x) => x.placeId && x.placeId !== id && x.placeId !== 'finance-cashier')) {
    if (related.length >= 4) break
    const op = placeById(other.placeId!)
    if (op) related.push({ label: op.name, icon: 'pin', to: ask(`وين ${op.name}؟`) })
  }

  const followups = [
    ...(directions ? [] : ['كيف أوصل لها؟']),
    ...(id.startsWith('finance') ? ['كيف أسدد الرسوم؟'] : []),
    ...(dept && !id.startsWith('finance') ? ['وش أرقام التواصل؟'] : []),
    ...(id === 'library' && !focusHours ? ['متى تفتح المكتبة؟'] : []),
    'وين أقرب دورات مياه؟',
  ].slice(0, 3)

  return A({
    intent: directions ? 'directions' : 'place',
    thinking: 'أبحث في مخطط الحرم…',
    lead,
    blocks,
    actions: actions.slice(0, 3),
    related,
    sources: dedupe(sources),
    followups,
    entity: { type: 'place', id },
    en: q.en,
  })
}

function dedupe(ps: Prov[]): Prov[] {
  const seen = new Set<string>()
  return ps.filter((p) => {
    const k = p.kind + p.title
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

/* -------------------------------- Buildings ------------------------------- */
/** Building numbers 1–3 match the official signage; 4+ are conceptual (AMS: the official pages conflict). */
const collegeBuildingProv = (c: OfficialCollege): Prov =>
  c.buildingOfficial
    ? { kind: 'official', title: `«مبنى رقم ${c.building}» كما في صفحة ${c.name} ولوحة المبنى في الصور الرسمية`, url: c.page }
    : { kind: 'concept', title: c.buildingNote ?? `رقم مبنى ${c.name} على المخطط التصوري — غير مؤكد من مصدر رسمي` }

function buildingAnswer(id: string, q: Q, directions: boolean): Answer {
  const b = buildingById(id)!
  if (b.kind === 'library') return placeAnswer('library', q, directions)
  if (b.id === 'b8') return placeAnswer('dental-clinics', q, directions)
  const college = COLLEGES.find((c) => c.buildingId === b.id)
  const { campus: route, meters, minutes } = directionsToBuilding(b)
  const name = nameWithEn(b.name, q.en ? b.nameEn : undefined, q)
  let lead = `**${name}** في **مبنى ${b.number}**${b.number >= 4 ? ' على المخطط التصوري' : ''}، ${positionOf(b)}.`
  if (college) lead += ` وتضم **${programsN(college.programs.length)} بكالوريوس** متاحة للعام 1448هـ.`
  if (directions) lead += ` الطريق إليها ${walkFrom(minutes, meters)}.`
  if (q.en) {
    lead = `The **${b.nameEn}** is **Building ${b.number}** on the campus map.`
    if (college) lead += ` It offers **${college.programs.length} bachelor's programs** for 1448 AH.`
    if (directions) lead += ` It's ${walkEn(minutes, meters)}.`
  }

  const blocks: Block[] = [
    { k: 'map', focus: focusFor([...nearEnd(route), ...bldgPts(b)], 34), selected: b.id, route, youAreHere: true, caption: `مبنى ${b.number} · ${minutes} د مشياً من P1` },
    { k: 'facts', items: [{ label: 'المبنى', value: String(b.number), sub: b.short }, { label: 'الأدوار', value: String(b.levels), sub: 'مصعد متاح' }, { label: 'المسافة', value: `${meters} م`, sub: `${minutes} د مشياً` }] },
  ]
  if (college) {
    if (!college.buildingOfficial && college.buildingNote) blocks.push({ k: 'notice', tone: 'slate', icon: 'info', title: 'رقم المبنى', text: college.buildingNote })
    blocks.push({ k: 'rows', title: 'البرامج الأكاديمية', prov: 'official', items: college.programs.map<RowItem>((p) => ({ icon: 'cap', tone: 'blue', title: p.name, value: yearsText(p.years), sub: p.gender, to: ask(`كم نسبة القبول في ${p.name}؟`) })) })
  } else {
    blocks.push({ k: 'tags', title: 'المرافق', items: b.facilities })
  }
  blocks.push({ k: 'hours', prov: 'demo', rows: hoursRows(b.hours) })

  const sources: Prov[] = []
  if (college) sources.push(collegeBuildingProv(college), official(SRC.majors))
  sources.push(CONCEPT_LAYOUT)

  return A({
    intent: directions ? 'directions' : 'building',
    thinking: 'أبحث في مخطط الحرم…',
    lead,
    blocks,
    actions: [
      { label: 'عرض المبنى', icon: 'building', to: go('map', 'building', { id: b.id }), primary: true },
      { label: 'مخطط الأدوار', icon: 'plan', to: go('map', 'floorPlan', { building: b.number, level: 0 }) },
      ...(college ? [{ label: 'البرامج', icon: 'cap' as IconKey, to: go('profile', 'programs') }] : []),
    ],
    related: b.floors
      .flatMap((f) => f.rooms)
      .filter((r) => r.placeId)
      .slice(0, 3)
      .map((r) => ({ label: placeById(r.placeId!)?.name ?? r.name, icon: 'pin' as IconKey, to: ask(`وين ${placeById(r.placeId!)?.name ?? r.name}؟`) })),
    sources,
    followups: college ? [`وش تخصصات ${college.name}؟`, 'كم رسوم الهندسة؟', 'وين قاعة 2111؟'].filter((x) => college.id === 'eit' || !x.includes('الهندسة')) : ['وين المكتبة؟', 'وين قاعة 2111؟'],
    entity: { type: 'building', id: b.id },
    en: q.en,
  })
}

/* -------------------------------- Facilities ------------------------------ */
function parkingAnswer(q: Q): Answer {
  const [p1, p2, p3] = CAMPUS.parking
  const toAdmin = directionsToBuilding(buildingByNumber(1)!)
  const notice = { k: 'notice' as const, tone: 'orange' as const, icon: 'warning' as IconKey, title: 'تنبيه من الحرم', text: 'أعمال صيانة في أجزاء من مواقف الزوار (P2) — استخدم مواقف الطلاب (P1).' }
  return A({
    intent: 'parking',
    thinking: 'أبحث في مخطط الحرم…',
    lead: `أقرب مواقف لك هي **${p1.name}** بجوار البوابة الرئيسية على طريق الملك عبدالعزيز، وتبعد عن مبنى الإدارة نحو **${mins(toAdmin.minutes)}** مشياً.`,
    blocks: [
      {
        k: 'map',
        focus: { x: 20, y: 520, w: 480, h: 220 },
        pins: [
          { x: p1.x + p1.w / 2, y: p1.y - 4, label: 'P1 · الطلاب', tone: 'blue', kind: 'dot' },
          { x: p2.x + p2.w / 2, y: p2.y - 4, label: 'P2 · الزوار', tone: 'orange', kind: 'dot' },
        ],
        youAreHere: false,
        caption: 'المواقف الجنوبية عند البوابة الرئيسية',
      },
      {
        k: 'rows',
        items: [
          { icon: 'car', tone: 'blue', title: p1.name, sub: 'الأقرب للبوابة الرئيسية ومبنى الإدارة', badge: { text: 'متاح', tone: 'green' } },
          { icon: 'car', tone: 'orange', title: p2.name, sub: 'بجوار الجامع والبوابة الرئيسية', badge: { text: 'صيانة جزئية', tone: 'orange' } },
          { icon: 'car', tone: 'slate', title: p3.name, sub: 'شمال الحرم بجوار المكتبة المركزية' },
        ],
      },
      notice,
    ],
    actions: [
      { label: 'عرض الخريطة', icon: 'map', to: go('map', 'map'), primary: true },
      { label: 'الوصول الميسّر', icon: 'elevator', to: go('map', 'accessibility') },
    ],
    sources: [CONCEPT_LAYOUT, { kind: 'demo', title: 'حالة المواقف وتنبيه الصيانة توضيحية' }],
    followups: ['وين مبنى الإدارة؟', 'كيف أوصل للمكتبة؟'],
    entity: { type: 'parking' },
    en: q.en,
  })
}

function restroomAnswer(q: Q, ctx: EngineCtx): Answer {
  // nearest to: the room in context → the next class → admin building lobby
  let code: string | undefined
  if (ctx.lastEntity?.type === 'room') code = ctx.lastEntity.code
  else if (ctx.lastEntity?.type === 'place') code = placeById(ctx.lastEntity.id)?.room
  let from = 'قاعة'
  if (!code) {
    const sd = studyDay()
    const now = new Date()
    const next = classesOn(sd.weekday).find((c) => !sd.isToday || sessionTimes(c, sd.date).end > now)
    code = next?.room ?? '1001'
    from = next ? 'محاضرتك القادمة في القاعة' : 'المدخل'
  }
  const r = roomByCode(code)!
  const b = buildingByNumber(r.building)!
  const wcX = PLAN.wc.x + PLAN.wc.w / 2
  const cy = (PLAN.corridorY1 + PLAN.corridorY2) / 2
  const route: Pt[] = [r.door, { x: r.door.x, y: cy }, { x: wcX, y: cy }, { x: wcX, y: PLAN.corridorY1 }]
  const meters = Math.max(6, Math.round((Math.abs(r.door.x - wcX) + 14) * PLAN_M_PER_UNIT * 1.6))
  const label = r.placeId ? placeById(r.placeId)?.name ?? r.name : `${from} ${r.code}`
  return A({
    intent: 'restroom',
    thinking: 'أبحث في مخطط الحرم…',
    lead: `دورات المياه متوفرة في **كل مبنى وكل دور**، في وسط المبنى بجوار **الدرج والمصعد**. الأقرب إلى ${label}: في ${levelName(r.level)} نفسه، على بُعد نحو **${meters} م**.`,
    blocks: [
      { k: 'plan', building: b.number, level: r.level, selected: r.code, route, caption: `${levelName(r.level)} · مبنى ${b.number} — من ${r.code} إلى دورات المياه` },
      {
        k: 'steps',
        items: [
          { icon: 'door', text: `اخرج من ${r.kind === 'lecture' ? `القاعة ${r.code}` : r.name} إلى الممر.` },
          { icon: r.door.x > wcX ? 'turn-left' : 'turn-right', text: 'اتجه نحو وسط المبنى حيث الدرج والمصعد.' },
          { icon: 'wc', text: 'دورات المياه بجوار المصعد مباشرة.' },
        ],
        meta: `${meters} م`,
      },
    ],
    actions: [
      { label: 'مخطط الدور', icon: 'plan', to: go('map', 'floorPlan', { building: b.number, level: r.level, highlight: r.code }), primary: true },
      { label: 'الوصول الميسّر', icon: 'elevator', to: go('map', 'accessibility') },
    ],
    sources: [CONCEPT_LAYOUT],
    followups: ['وين المصلى؟', 'وين الكافتيريا؟'],
    entity: { type: 'restroom' },
    en: q.en,
  })
}

function mosqueAnswer(q: Q, directions: boolean): Answer {
  const m = CAMPUS.mosque
  const route: Pt[] = [CAMPUS.youAreHere, { x: CAMPUS.spineX, y: CAMPUS.youAreHere.y }, { x: CAMPUS.spineX, y: m.y + m.d / 2 }, { x: m.x, y: m.y + m.d / 2 }]
  const meters = Math.round(route.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - route[i].x, p.y - route[i].y), 0))
  const minutes = Math.max(1, Math.round(meters / 75))
  return A({
    intent: 'mosque',
    thinking: 'أبحث في مخطط الحرم…',
    lead: `**${m.name}** في الجهة الشرقية من الحرم بجوار مواقف الزوار، ويوجد أيضاً **مصلى** في مركز الخدمات الطلابية (مبنى 7، الدور الأرضي، رقم 7004).`,
    blocks: [
      {
        k: 'map',
        focus: focusFor([{ x: m.x - 40, y: m.y - 30 }, { x: m.x + m.w + 20, y: m.y + m.d + 30 }]),
        pins: [{ x: m.x + m.w / 2, y: m.y + 8, tone: 'gold' }],
        route: directions ? route : undefined,
        youAreHere: directions,
        caption: 'جامع الكليات — شرق الحرم',
      },
      { k: 'facts', items: [{ label: 'الجامع', value: 'شرق', sub: 'بجوار P2' }, { label: 'المصلى', value: '7004', sub: 'مبنى 7 · الأرضي' }, { label: 'من P1', value: `${minutes} د`, sub: `${meters} م مشياً` }] },
    ],
    actions: [
      { label: 'عرض الجامع', icon: 'mosque', to: go('map', 'place', { id: 'mosque' }), primary: true },
      { label: 'ملاحة إلى المصلى', icon: 'nav', to: present('wayfinding', { code: '7004' }) },
    ],
    sources: [CONCEPT_LAYOUT],
    followups: ['وين أقرب دورات مياه؟', 'وين الكافتيريا؟'],
    entity: { type: 'mosque' },
    en: q.en,
  })
}

/* ---------------------------------- Exams --------------------------------- */
/** «بكرة» = the next WORKING day (Thursday → Sunday). */
function nextWorkingDay(now = new Date()) {
  const d = startOfDay(workday(1, 0))
  return { date: d, literal: sameDay(d, addDays(now, 1)) }
}
const isMidterm = (e: ExamInfo) => !/نهائي/.test(e.type)
const dayWithDate = (d: Date) => `${WEEKDAYS_AR[d.getDay()]} ${fmtDayMonth(d)}`

/** Instructions for one exam: department guidance (demo) + the official clauses, scoped honestly. */
function examRuleBlocks(e: ExamInfo): Block[] {
  const guide = [...MIDTERM_GUIDANCE.base, ...(e.mode === 'digital' ? MIDTERM_GUIDANCE.digital : MIDTERM_GUIDANCE.paper)]
  if (!isMidterm(e)) return [{ k: 'rules', title: 'من اللائحة الرسمية', items: [...EXAM_RULES_ALL, ...EXAM_RULES_FINAL, EXAM_DURATION_RULE], prov: 'official' }]
  return [
    { k: 'rules', title: 'إرشادات قبل الاختبار وأثناءه', items: guide, prov: 'demo' },
    { k: 'rules', title: 'من اللائحة الرسمية — لكل الاختبارات', items: EXAM_RULES_ALL, prov: 'official' },
    { k: 'rules', title: 'خاصة بالاختبار النهائي — للاطلاع', items: [...EXAM_RULES_FINAL, EXAM_DURATION_RULE], prov: 'official', fold: true },
  ]
}

function examAnswer(q: Q): Answer {
  const exams = upcomingExams()
  const now = new Date()
  const wantTomorrow = hit(q, W.tomorrow) > 0
  const wantRules = hit(q, W.instr) > 0
  const wantList = hit(q, W.list) > 0 || (hit(q, W.next) > 0 && /اختبارات|امتحانات|exams/.test(q.n))
  const course = detectCourse(q)
  const session = store.get().exam

  if (hit(q, W.duration) && !course) {
    const nx = exams.find((e) => e.start > now) ?? exams[0]
    return A({
      intent: 'exam',
      thinking: 'أراجع جدول اختباراتك واللائحة…',
      lead: `مدة اختبارك القادم (**${nx.title}**) **${mins(nx.durationMin)}**. وللعلم: لا تتجاوز مدة **الاختبار النهائي** حسب اللائحة **ثلاث ساعات** للمقررات النظرية و**أربع ساعات** للعملية.`,
      blocks: [{ k: 'exam', id: nx.id, countdown: sameDay(nx.start, now) }, { k: 'rules', title: 'الاختبار النهائي — من اللائحة الرسمية', items: [EXAM_DURATION_RULE, EXAM_RULES_FINAL[0]], prov: 'official' }],
      actions: [{ label: 'تفاصيل الاختبار', icon: 'exam', to: go('exams', 'examDetail', { id: nx.id }), primary: true }],
      sources: [DEMO_STUDENT, official(SRC.bylaws)],
      followups: ['وش تعليمات الاختبار؟', `وين قاعة ${nx.room}؟`],
      en: q.en,
    })
  }
  const ruleSources: Prov[] = [official(SRC.bylaws), official(SRC.conduct), { kind: 'demo', title: 'إرشادات الاختبار الفصلي توضيحية — لا توجد وثيقة رسمية منفصلة لتعليمات الاختبارات الفصلية' }]

  if (wantList && !course) {
    const next = exams[0]
    return A({
      intent: 'exam',
      thinking: 'أراجع جدول اختباراتك…',
      lead: `لديك **${examsN(exams.length)}** قادمة، أقربها **${next.title}** ${sameDay(next.start, now) ? 'اليوم' : fmtDayMonth(next.start)} الساعة **${fmtTime(next.start)}**.`,
      blocks: [
        {
          k: 'rows',
          prov: 'demo',
          items: exams.map<RowItem>((e) => ({
            icon: 'exam',
            tone: sameDay(e.start, now) ? 'gold' : 'blue',
            title: e.title,
            en: e.code,
            sub: `${sameDay(e.start, now) ? 'اليوم' : dayWithDate(e.start)} · ${fmtTime(e.start)} · القاعة ${e.room}`,
            badge: sameDay(e.start, now) ? { text: 'اليوم', tone: 'gold' } : undefined,
            to: go('exams', 'examDetail', { id: e.id }),
          })),
        },
      ],
      actions: [{ label: 'كل الاختبارات', icon: 'exam', to: go('exams', 'exams'), primary: true }, { label: 'تعليمات الاختبار', icon: 'list', to: ask('وش تعليمات الاختبار؟') }],
      sources: [DEMO_STUDENT],
      followups: ['وش تعليمات الاختبار؟', 'متى الاختبارات النهائية؟'],
      en: q.en,
    })
  }

  let target: ExamInfo | undefined = course ? exams.find((e) => e.code === course.code) : undefined
  let lead = ''
  if (target) {
    lead = `${target.type} لمقرر **${target.title}** (${target.code}) ${sameDay(target.start, now) ? '**اليوم**' : `يوم **${dayWithDate(target.start)}**`} الساعة **${fmtTime(target.start)}** في **القاعة ${target.room}** — ${fmtRelative(target.start, now)}.`
    if (wantRules) lead += ' وهذه تعليماته:'
  } else if (wantTomorrow) {
    const nwd = nextWorkingDay(now)
    const dayAr = nwd.literal ? `غداً (${dayWithDate(nwd.date)})` : `يوم ${dayWithDate(nwd.date)}`
    const tmr = exams.filter((e) => sameDay(e.start, nwd.date))
    const weekend = nwd.literal ? '' : `غداً عطلة نهاية الأسبوع، وأول يوم دراسي بعده ${dayWithDate(nwd.date)}. `
    if (tmr.length) {
      target = tmr[0]
      lead = `${weekend}${nwd.literal ? 'نعم، لديك' : 'لديك'} **${dayAr}** ${target.type} لمقرر **${target.title}** (${target.code}) الساعة **${fmtTime(target.start)}** في **القاعة ${target.room}**.`
      if (q.en) lead = `Yes — ${nwd.literal ? 'tomorrow' : 'on'} **${fmtDateEn(nwd.date)}** you have **${target.titleEn}** (${target.code}) at **${fmtTimeEn(target.start)}** in **Room ${target.room}**.`
    } else {
      target = exams.find((e) => e.start > now) ?? exams[0]
      const isToday = sameDay(target.start, now)
      lead = `${weekend}حسب جدولك **لا يوجد لديك اختبار ${nwd.literal ? 'غداً' : `يوم ${WEEKDAYS_AR[nwd.date.getDay()]}`}**. أقرب اختباراتك: **${target.title}** ${isToday ? '**اليوم**' : dayWithDate(target.start)} الساعة **${fmtTime(target.start)}** في **القاعة ${target.room}**${isToday ? ` — ${fmtRelative(target.start, now)}` : ''}.`
    }
    if (wantRules && !q.en) lead += ' وهذه تعليماته:'
  } else {
    target = exams.find((e) => sameDay(e.start, now)) ?? exams[0]
    const isToday = sameDay(target.start, now)
    if (session.examId === target.id && session.status === 'submitted') lead = `سلّمت اختبار **${target.title}** بنجاح اليوم. اختبارك التالي: **${exams[1].title}** يوم ${dayWithDate(exams[1].start)} الساعة ${fmtTime(exams[1].start)}.`
    else if (session.examId === target.id && (session.status === 'live' || session.status === 'paused')) lead = `اختبار **${target.title}** **جارٍ الآن** في القاعة ${target.room}. عُد إلى جلسة الاختبار لإكماله.`
    else {
      lead = `${isToday ? 'لديك **اليوم**' : 'أقرب اختباراتك:'} ${target.type} لمقرر **${target.title}** (${target.code}) الساعة **${fmtTime(target.start)}** في **القاعة ${target.room}** — ${fmtRelative(target.start, now)}.`
      if (q.en) lead = `Your next exam is **${target.titleEn}** (${target.code}) ${isToday ? '**today**' : `on **${fmtDateEn(target.start)}**`} at **${fmtTimeEn(target.start)}** in **Room ${target.room}**.`
    }
    if (wantRules && !q.en) lead += ' وهذه تعليماته:'
  }

  const blocks: Block[] = [{ k: 'exam', id: target.id, countdown: sameDay(target.start, now) }]
  if (wantRules) blocks.push(...examRuleBlocks(target))
  else blocks.push({ k: 'notice', tone: 'blue', icon: 'info', title: 'قبل الاختبار', text: 'احضر قبل الموعد بـ 15 دقيقة، وأحضر بطاقتك الجامعية. اسألني «وش تعليمات الاختبار؟» لمعرفة التعليمات وما ينطبق من اللائحة.' })

  return A({
    intent: 'exam',
    thinking: wantRules ? 'أراجع جدول اختباراتك واللائحة…' : 'أراجع جدول اختباراتك…',
    lead,
    blocks,
    actions: [
      { label: 'تفاصيل الاختبار', icon: 'exam', to: go('exams', 'examDetail', { id: target.id }), primary: true },
      { label: 'موقع القاعة', icon: 'pin', to: go('map', 'room', { code: target.room }) },
      { label: 'ابدأ الملاحة', icon: 'nav', to: present('wayfinding', { code: target.room }) },
    ],
    related: [
      { label: 'وحدة الاختبارات', icon: 'building', to: ask('وين وحدة الاختبارات؟') },
      { label: 'البطاقة الرقمية', icon: 'id', to: present('digitalId') },
      { label: 'الغياب والحرمان', icon: 'warning', to: ask('كم نسبة الغياب المسموحة؟') },
    ],
    sources: wantRules ? [DEMO_STUDENT, ...ruleSources] : [DEMO_STUDENT],
    followups: [wantRules ? `وين قاعة ${target.room}؟` : 'وش تعليمات الاختبار؟', 'هل أقدر أدخل الاختبار إذا تأخرت؟', 'وش اختباراتي الجاية؟'],
    entity: { type: 'room', code: target.room },
    en: q.en,
  })
}

/** «متى الاختبارات النهائية؟» — the current calendar isn't published: say so, show the last one for reference. */
function finalsAnswer(q: Q): Answer {
  const [s1Start, s1End] = CALENDAR.previousExams
  const nx = upcomingExams()[0]
  const now = new Date()
  return A({
    intent: 'exam',
    thinking: 'أراجع التقويم الأكاديمي الرسمي…',
    lead: say(
      q,
      `مواعيد **الاختبارات النهائية** لهذا الفصل لم تُنشر بعد في تقويم العام الجامعي الحالي. للاستئناس: في التقويم السابق بدأت نهائيات الفصل الأول **${gregAr(s1Start.greg)}** وانتهت **${gregAr(s1End.greg)}**.`,
      `Final-exam dates for this semester haven't been published in the current academic calendar yet. For reference, last year's first-semester finals ran from **28 December 2025** to **8 January 2026**.`,
    ),
    blocks: [
      { k: 'timeline', title: `للاستئناس — من ${CALENDAR.published}`, items: CALENDAR.previousExams },
      { k: 'rules', title: 'من اللائحة الرسمية', items: [FINALS_RULE, EXAM_DURATION_RULE], prov: 'official' },
      { k: 'notice', tone: 'gold', icon: 'exam', title: 'اختبارك القادم ليس نهائياً', text: `${nx.title} (${nx.code}) ${sameDay(nx.start, now) ? 'اليوم' : dayWithDate(nx.start)} الساعة ${fmtTime(nx.start)} هو «${nx.type}» — بيانات توضيحية.` },
    ],
    actions: [
      { label: 'التقويم الأكاديمي', icon: 'calendar', to: go('profile', 'calendar'), primary: true },
      { label: 'اختباراتي', icon: 'exam', to: go('exams', 'exams') },
    ],
    sources: [official(SRC.calendar), official(SRC.bylaws), DEMO_STUDENT],
    followups: ['ماذا يحدث إذا غبت عن الاختبار النهائي؟', 'متى تعلن النتائج؟', 'كم نسبة الغياب المسموحة؟'],
    en: q.en,
  })
}

/** «متى تعلن النتائج؟» */
function resultsAnswer(q: Q): Answer {
  const [r1] = CALENDAR.previousResults
  return A({
    intent: 'results',
    thinking: 'أراجع التقويم الأكاديمي الرسمي…',
    lead: say(
      q,
      `لم يُنشر بعد تقويم العام الجامعي الحالي، لذا لا يوجد موعد رسمي معلن لنتائج هذا الفصل. للاستئناس: في التقويم السابق أُعلنت نتائج الفصل الأول **${gregAr(r1.greg)}**، بعد **3 أيام** من نهاية الاختبارات النهائية.`,
      `This year's academic calendar hasn't been published yet, so there's no official results date for this semester. For reference, last year's first-semester results were announced on **Sunday, 11 January 2026** — 3 days after finals ended.`,
    ),
    blocks: [
      { k: 'timeline', title: `للاستئناس — من ${CALENDAR.published}`, items: CALENDAR.previousResults },
      { k: 'rules', title: 'بعد إعلان النتيجة (رسمي)', items: [REMARK_RULE], prov: 'official' },
      { k: 'notice', tone: 'blue', icon: 'chart', title: 'نتائج اختباراتك الفصلية', text: 'تظهر في «الاختبارات» ← «النتائج» فور رصدها (بيانات توضيحية).' },
    ],
    actions: [
      { label: 'التقويم الأكاديمي', icon: 'calendar', to: go('profile', 'calendar'), primary: true },
      { label: 'نتائجي الفصلية', icon: 'chart', to: go('exams', 'exams') },
    ],
    sources: [official(SRC.calendar), official(SRC.bylaws), DEMO_STUDENT],
    followups: ['هل يمكن إعادة تصحيح ورقة الاختبار؟', 'متى الاختبارات النهائية؟', 'كم معدلي؟'],
    en: q.en,
  })
}

/* -------------------------------- Schedule -------------------------------- */
function scheduleAnswer(q: Q): Answer {
  const now = new Date()
  const wantTomorrow = hit(q, W.tomorrow) > 0
  const named = weekdayOf(q)
  let date: Date
  let weekday: number
  let isToday: boolean
  if (named !== undefined && !wantTomorrow) {
    const n = (named - now.getDay() + 7) % 7
    date = addDays(startOfDay(now), n)
    weekday = named
    isToday = n === 0
  } else if (wantTomorrow) {
    date = nextWorkingDay(now).date // «بكرة» on a Thursday → Sunday
    weekday = date.getDay()
    isToday = false
  } else {
    const sd = studyDay(now)
    date = sd.date
    weekday = sd.weekday
    isToday = sd.isToday
  }
  const classes = weekday <= 4 ? classesOn(weekday) : []
  const tomorrowLiteral = wantTomorrow && sameDay(date, addDays(now, 1))
  const dayLabel = tomorrowLiteral ? 'غداً' : isToday ? 'اليوم' : `يوم ${WEEKDAYS_AR[weekday]}`
  const isWeekendToday = named === undefined && !wantTomorrow && !isToday
  const next = classes.find((c) => !isToday || sessionTimes(c, date).end > now)
  const ongoing = isToday ? classes.find((c) => { const t = sessionTimes(c, date); return t.start <= now && t.end > now }) : undefined

  let lead: string
  if (!classes.length) lead = `ليس لديك محاضرات ${dayLabel}${weekday > 4 ? ' (عطلة نهاية الأسبوع)' : ''}.`
  else if (!next) lead = `انتهت محاضراتك لليوم (${lecturesN(classes.length)}). استمتع ببقية يومك!`
  else if (ongoing) lead = `لديك ${dayLabel} **${lecturesN(classes.length)}**. الآن: **${ongoing.title}** في القاعة ${ongoing.room} حتى ${fmtTime(sessionTimes(ongoing, date).end)}${classes.indexOf(ongoing) < classes.length - 1 ? `، وبعدها **${classes[classes.indexOf(ongoing) + 1].title}** الساعة **${fmtTime(sessionTimes(classes[classes.indexOf(ongoing) + 1], date).start)}**` : ''}.`
  else lead = `لديك ${dayLabel} **${lecturesN(classes.length)}**. ${isToday ? 'التالية' : 'الأولى'}: **${next.title}** الساعة **${fmtTime(sessionTimes(next, date).start)}** في **القاعة ${next.room}**.`
  if (isWeekendToday && classes.length) lead = `اليوم عطلة نهاية الأسبوع. ` + lead
  if (wantTomorrow && !tomorrowLiteral) lead = `غداً عطلة نهاية الأسبوع. ` + lead

  const focus = ongoing && classes.indexOf(ongoing) < classes.length - 1 ? classes[classes.indexOf(ongoing) + 1] : next
  const blocks: Block[] = []
  if (classes.length) blocks.push({ k: 'schedule', weekday, isToday, dateLabel: `${WEEKDAYS_AR[weekday]} ${fmtDayMonth(date)}` })
  else {
    const nextDay = [1, 2, 3, 4, 5, 6, 7].map((n) => addDays(date, n)).find((d) => d.getDay() <= 4 && classesOn(d.getDay()).length)!
    blocks.push({ k: 'schedule', weekday: nextDay.getDay(), isToday: false, dateLabel: `${WEEKDAYS_AR[nextDay.getDay()]} ${fmtDayMonth(nextDay)}` })
  }

  return A({
    intent: 'schedule',
    thinking: 'أراجع جدولك الدراسي…',
    lead,
    blocks,
    actions: [
      { label: 'الجدول الكامل', icon: 'calendar', to: go('profile', 'schedule'), primary: true },
      ...(focus ? [{ label: `موقع ${focus.room}`, icon: 'pin' as IconKey, to: go('map', 'room', { code: focus.room }) }, { label: 'ابدأ الملاحة', icon: 'nav' as IconKey, to: present('wayfinding', { code: focus.room }) }] : []),
    ],
    related: [
      { label: 'سجل الحضور', icon: 'list', to: go('profile', 'attendance') },
      { label: 'اختباراتي', icon: 'exam', to: ask('وش اختباراتي الجاية؟') },
    ],
    sources: [DEMO_STUDENT, CONCEPT_LAYOUT],
    followups: [wantTomorrow ? 'وش عندي اليوم؟' : 'وش عندي بكرة؟', focus ? `وين قاعة ${focus.room}؟` : 'متى اختباري الجاي؟', 'كم باقي لي ساعة في خطتي؟'],
    entity: focus ? { type: 'room', code: focus.room } : undefined,
    en: q.en,
  })
}

/* ------------------------------ Study plan -------------------------------- */
function creditsAnswer(q: Q): Answer {
  const p = progress()
  return A({
    intent: 'credits',
    thinking: 'أراجع خطتك الدراسية…',
    lead: `أنهيت **${hrs(p.completed)}** من أصل **${hrs(p.total)}** في خطة ${PROGRAM.nameAr}، وباقي لك **${hrs(p.remaining)}** — منها ${hrs(p.inProgress)} تدرسها هذا الفصل.`,
    blocks: [
      { k: 'progress', completed: p.completed, inProgress: p.inProgress, remaining: p.remaining, total: p.total, percent: p.percent, gpa: p.gpa },
      { k: 'notice', tone: 'slate', icon: 'info', title: 'بعد هذا الفصل', text: `إذا اجتزت مقررات الفصل الحالي يتبقى لك ${hrs(p.remainingAfterCurrent)}، أي ما يعادل ${termsN(Math.ceil(p.remainingAfterCurrent / 17))} تقريباً بالخطة المعتادة.` },
    ],
    actions: [
      { label: 'الخطة الدراسية', icon: 'list', to: go('profile', 'studyPlan'), primary: true },
      { label: 'السجل الأكاديمي', icon: 'chart', to: go('profile', 'academic') },
    ],
    related: [
      { label: 'المرشد الأكاديمي', icon: 'users', to: ask('وين الإرشاد الأكاديمي؟') },
      { label: 'مقرراتي هذا الفصل', icon: 'book', to: ask('وش مقرراتي هذا الفصل؟') },
    ],
    sources: [official(SRC.cePlan), { kind: 'demo', title: 'تقدّم الطالب (الساعات المنجزة والمعدل) بيانات توضيحية على الخطة الرسمية' }],
    followups: ['كم معدلي؟', 'وش مقرراتي هذا الفصل؟', 'وين الإرشاد الأكاديمي؟'],
    en: q.en,
  })
}

function coursesAnswer(q: Q): Answer {
  const cs = currentCourses()
  const total = cs.reduce((s, c) => s + c.credits, 0)
  return A({
    intent: 'credits',
    thinking: 'أراجع خطتك الدراسية…',
    lead: `تدرس هذا الفصل (${STUDENT.levelName}) **${coursesN(cs.length)}** بمجموع **${hrs(total)}** معتمدة:`,
    blocks: [{ k: 'rows', prov: 'official', items: cs.map<RowItem>((c) => ({ icon: 'book', tone: 'blue', title: c.name_ar || c.name_en, en: c.code, value: `${c.credits} س`, sub: c.slotName ? `بديل ${c.slotName}` : undefined, to: go('profile', 'course', { code: c.code }) })) }],
    actions: [{ label: 'الخطة الدراسية', icon: 'list', to: go('profile', 'studyPlan'), primary: true }, { label: 'الجدول', icon: 'calendar', to: go('profile', 'schedule') }],
    sources: [official(SRC.cePlan), DEMO_STUDENT],
    followups: ['كم باقي لي ساعة في خطتي؟', 'وش عندي اليوم؟'],
    en: q.en,
  })
}

function gpaAnswer(q: Q): Answer {
  const p = progress()
  const rating = p.gpa >= 4.5 ? 'ممتاز' : p.gpa >= 3.75 ? 'جيد جداً' : p.gpa >= 2.75 ? 'جيد' : 'مقبول'
  return A({
    intent: 'gpa',
    thinking: 'أراجع سجلك الأكاديمي…',
    lead: `معدلك التراكمي **${p.gpa.toFixed(2)} من 5.00** — تقدير **${rating}**${p.gpa >= 4.25 ? '، وأنت ضمن نطاق مرتبة الشرف' : ''}.`,
    blocks: [
      { k: 'facts', items: [{ label: 'المعدل التراكمي', value: p.gpa.toFixed(2), sub: 'من 5.00' }, { label: 'التقدير', value: rating, sub: 'حسب اللائحة' }, { label: 'الساعات المنجزة', value: String(p.completed), sub: `من ${p.total}` }] },
      { k: 'rules', title: 'من اللائحة الرسمية', items: [GPA_RULES.minGraduation, GPA_RULES.honours], prov: 'official' },
    ],
    actions: [{ label: 'السجل الأكاديمي', icon: 'chart', to: go('profile', 'academic'), primary: true }, { label: 'الخطة الدراسية', icon: 'list', to: go('profile', 'studyPlan') }],
    sources: [{ kind: 'demo', title: 'معدل الطالب توضيحي' }, official(SRC.bylaws)],
    followups: ['كم باقي لي ساعة في خطتي؟', 'كم نسبة الغياب المسموحة؟'],
    en: q.en,
  })
}

/* ---------------------------------- Fees ---------------------------------- */
function feesAnswer(q: Q): Answer {
  const prog = detectProgram(q)
  const collegeHit = best(q, COLLEGE_SYN)
  const college = prog?.college ?? (collegeHit ? collegeById(collegeHit.id) : collegeById('eit'))
  const mine = college.id === 'eit' && (!prog || prog.program.name === 'هندسة الحاسب')
  let fee = college.fees[0]
  let progName = mine ? 'هندسة الحاسب' : prog?.program.name ?? college.name
  if (college.id === 'pd' && prog) {
    const idx = prog.program.name.includes('أسنان') && !prog.program.name.includes('مساعد') ? 0 : prog.program.name.includes('مساعد') ? 2 : 1
    fee = college.fees[idx]
  }
  const multi = college.id === 'pd' && !prog
  let lead = multi
    ? `رسوم برامج **${college.name}** 30,000 ريال للفصل قبل المنحة الجزئية، وتختلف بعد المنحة حسب البرنامج. وطريقة السداد:`
    : `رسوم ${mine ? 'برنامجك ' : ''}**${progName}** هي **${fmtSAR(fee.semester)}** للفصل، وبعد المنحة الجزئية (${fmtSAR(fee.grant)}) تصبح **${fmtSAR(fee.after)}** للفصل. وهذه طريقة السداد:`
  if (q.en) {
    const enName = mine ? 'Computer Engineering' : prog?.program.nameEn ?? college.nameEn
    lead = multi
      ? `Programs at the **${college.nameEn}** cost **30,000 SAR** per semester before the partial grant; the amount after the grant depends on the program. You pay at the colleges' **cashier** (details below in Arabic).`
      : `${mine ? 'Your program, ' : ''}**${enName}**, costs **${sar(fee.semester)}** per semester; after the partial grant (${sar(fee.grant)}) you pay **${sar(fee.after)}** per semester. You pay at the colleges' **cashier** — 2,500 SAR at registration, the rest in installments.`
  }

  const blocks: Block[] = []
  if (multi)
    blocks.push({ k: 'rows', title: 'الرسوم بعد المنحة — للفصل', prov: 'official', items: college.fees.map<RowItem>((f, i) => ({ icon: 'wallet', tone: 'gold', title: college.feeLabels![i], value: fmtSAR(f.after), sub: `المنحة ${f.pct}` })) })
  else blocks.push({ k: 'fees', program: progName, semester: fee.semester, grant: fee.grant, pct: fee.pct, after: fee.after, atRegistration: FEES.registrationPayment })
  blocks.push({ k: 'rules', title: 'طريقة السداد (رسمي)', items: [...FEES.rules, FEES.cashier], prov: 'official' })
  blocks.push({ k: 'placeholder', label: 'بيانات الحساب البنكي / سداد', value: FEES.bankPlaceholder })
  blocks.push({ k: 'notice', tone: 'gold', icon: 'seal', title: 'استمرار المنحة', text: FEES.grantRule })

  return A({
    intent: 'fees',
    thinking: 'أراجع الرسوم الرسمية لعام 1448هـ…',
    lead,
    blocks,
    actions: [
      { label: 'الرسوم والمدفوعات', icon: 'wallet', to: go('profile', 'finance'), primary: true },
      { label: 'موقع الصندوق', icon: 'pin', to: go('map', 'place', { id: 'finance-cashier' }) },
      { label: 'إرفاق إيصال', icon: 'receipt', to: go('profile', 'paymentProof') },
    ],
    related: [
      { label: 'كم باقي علي؟', icon: 'receipt', to: ask('كم باقي علي من الرسوم؟') },
      { label: 'مكتب المالية', icon: 'building', to: ask('أبي مكتب المالية') },
      { label: 'القبول والمنح', icon: 'mail', to: ask('وش أرقام القبول والمنح؟') },
    ],
    sources: [official(SRC.majors), { kind: 'concept', title: 'موقع الصندوق داخل مبنى الإدارة تصوري' }],
    followups: ['كم باقي علي من الرسوم؟', 'وين الصندوق؟', 'وش أرقام التواصل؟'],
    en: q.en,
  })
}

/* ----------------------------- My balance (demo) -------------------------- */
const INST_BADGE: Record<InstStatus, { text: string; tone: Tone }> = {
  paid: { text: 'مدفوع', tone: 'green' },
  review: { text: 'قيد المراجعة', tone: 'blue' },
  partial: { text: 'مدفوع جزئياً', tone: 'orange' },
  due: { text: 'مستحق', tone: 'gold' },
  overdue: { text: 'متأخر', tone: 'red' },
  upcoming: { text: 'قادم', tone: 'slate' },
}

/** «كم باقي علي من الرسوم؟» — the student's own installment plan (same numbers as the Finance screen). */
function balanceAnswer(q: Q): Answer {
  const f = summarize(getProofs())
  const nx = f.next
  const now = new Date()
  const left = nx ? nx.amount - nx.covered : 0
  let lead: string
  if (f.settled || !nx) lead = say(q, `لا توجد عليك مبالغ متبقية لهذا الفصل — سددت كامل الرسوم (**${fmtSAR(f.paid)}**).`, `You're fully paid for this semester (**${sar(f.paid)}**).`)
  else
    lead = say(
      q,
      `المتبقي عليك **${fmtSAR(f.remaining)}** من رسوم هذا الفصل${f.pending ? ` (منها ${fmtSAR(f.pending)} قيد المراجعة)` : ''} — **${nx.title}**${left !== f.remaining ? ` (${fmtSAR(left)})` : ''} ${nx.status === 'overdue' ? 'كان مستحقاً' : 'يستحق'} **${dayWithDate(nx.due)}** (${daysLabel(daysUntil(nx.due, now))}).`,
      `You have **${sar(f.remaining)}** left to pay this semester. The next installment (${sar(left)}) is due **${fmtDateEn(nx.due)}**.`,
    )
  return A({
    intent: 'fees',
    thinking: 'أراجع حسابك المالي…',
    lead,
    blocks: [
      {
        k: 'facts',
        items: [
          { label: 'المدفوع', value: fmtNum(f.paid), sub: 'ر.س' },
          { label: 'المتبقي', value: fmtNum(f.remaining), sub: 'ر.س' },
          nx ? { label: 'القسط القادم', value: fmtDayMonth(nx.due), sub: daysLabel(daysUntil(nx.due, now)) } : { label: 'الحالة', value: 'مسدد', sub: 'هذا الفصل' },
        ],
      },
      {
        k: 'rows',
        title: 'أقساط هذا الفصل',
        prov: 'demo',
        items: f.items.map<RowItem>((i) => ({
          icon: i.status === 'paid' ? 'receipt' : 'wallet',
          tone: i.status === 'paid' ? 'green' : i.status === 'overdue' ? 'red' : 'gold',
          title: i.title,
          sub: i.paidAt && i.status === 'paid' ? `دُفع ${fmtDayMonth(i.paidAt)}` : `يستحق ${dayWithDate(i.due)}`,
          value: fmtNum(i.amount),
          badge: INST_BADGE[i.status],
        })),
      },
      { k: 'rules', title: 'من الرسوم الرسمية 1448هـ', items: [FEES.rules[2], FEES.grantRule], prov: 'official' },
    ],
    actions: [
      { label: 'الرسوم والمدفوعات', icon: 'wallet', to: go('profile', 'finance'), primary: true },
      { label: 'إرفاق إيصال', icon: 'receipt', to: go('profile', 'paymentProof') },
      { label: 'طريقة السداد', icon: 'info', to: go('profile', 'payment') },
    ],
    related: [
      { label: 'وين الصندوق؟', icon: 'pin', to: ask('وين الصندوق؟') },
      { label: 'هل تستمر المنحة؟', icon: 'seal', to: ask('هل تستمر المنحة الجزئية طوال الدراسة؟') },
    ],
    sources: [{ kind: 'demo', title: 'خطة الأقساط ومبالغ السداد بيانات توضيحية (مجموعها يطابق الرسوم الرسمية بعد المنحة)' }, official(SRC.majors)],
    followups: ['كيف أسدد الرسوم؟', 'وين الصندوق؟', 'كم رسوم الهندسة؟'],
    en: q.en,
  })
}

/* ------------------------------- Admission -------------------------------- */
function minText(p: OfficialProgram) {
  if (!p.min) return 'نسبة موزونة 70%'
  return `ثانوية ${p.min.hs}${p.min.tahsili ? ` · تحصيلي ${p.min.tahsili}` : ''} · قدرات ${p.min.qudrat}`
}

function admissionAnswer(q: Q): Answer {
  const prog = detectProgram(q)
  const collegeHit = best(q, COLLEGE_SYN)
  const sources = [official(SRC.majors)]
  const actions: Act[] = [
    { label: 'البرامج الأكاديمية', icon: 'cap', to: go('profile', 'programs'), primary: true },
    { label: 'القبول والمنح', icon: 'building', to: push('department', { id: 'admissions' }) },
  ]
  const tail: Block[] = [
    { k: 'notice', tone: 'slate', icon: 'info', title: 'ملاحظة رسمية', text: ADMISSION_NOTE },
    { k: 'rules', title: 'رسوم القبول', items: ['سداد رسوم القبول 2,500 ريال تُحسب ضمن رسوم الفصل الأول.'], prov: 'official' },
  ]
  if (prog) {
    const { program: p, college: c } = prog
    const blocks: Block[] = p.min
      ? [{ k: 'facts', items: [{ label: 'الثانوية العامة', value: p.min.hs }, { label: 'التحصيلي', value: p.min.tahsili ?? '—', sub: p.min.tahsili ? undefined : 'غير مطلوب' }, { label: 'القدرات', value: p.min.qudrat }] }]
      : [{ k: 'notice', tone: 'blue', icon: 'cap', title: 'معيار خاص', text: p.note! }]
    blocks.push({ k: 'rows', title: 'المؤهل المطلوب', prov: 'official', items: [{ icon: 'student', tone: 'blue', title: c.qualification }] })
    return A({
      intent: 'admission',
      thinking: 'أراجع شروط القبول الرسمية…',
      lead: p.min ? `الحد الأدنى للقبول في **${p.name}**: ثانوية **${p.min.hs}**${p.min.tahsili ? `، تحصيلي **${p.min.tahsili}**` : ''}، قدرات **${p.min.qudrat}**. مدة الدراسة ${yearsText(p.years)} (${p.gender}).` : `القبول في **${p.name}** بنسبة موزونة لا تقل عن **70%**. مدة الدراسة ${yearsText(p.years)}.`,
      blocks: [...blocks, ...tail],
      actions,
      sources,
      followups: [`كم رسوم ${p.name}؟`, `وش تخصصات ${c.name}؟`],
      en: q.en,
    })
  }
  const colleges = collegeHit ? [collegeById(collegeHit.id)] : COLLEGES
  return A({
    intent: 'admission',
    thinking: 'أراجع شروط القبول الرسمية…',
    lead: collegeHit ? `الحد الأدنى للقبول المبدئي في **${colleges[0].name}** لخريجي الثانوية العامة:` : 'الحد الأدنى للقبول المبدئي لخريجي الثانوية العامة للعام 1448هـ يختلف حسب الكلية:',
    blocks: [
      {
        k: 'rows',
        prov: 'official',
        items: collegeHit
          ? colleges[0].programs.map<RowItem>((p) => ({ icon: 'cap', tone: 'blue', title: p.name, sub: minText(p) }))
          : COLLEGES.map<RowItem>((c) => ({ icon: 'cap', tone: 'blue', title: c.name, sub: c.id === 'pd' ? 'من ثانوية 70% إلى 80% حسب البرنامج' : minText(c.programs[0]), to: ask(`نسبة القبول في ${c.name}`) })),
      },
      ...tail,
    ],
    actions,
    sources,
    followups: ['كم نسبة القبول في هندسة الحاسب؟', 'وش تخصصات كلية الهندسة؟'],
    en: q.en,
  })
}

/* ----------------------------- One program -------------------------------- */
function programAnswer(hitP: { college: OfficialCollege; program: OfficialProgram }, q: Q): Answer {
  const { college: c, program: p } = hitP
  const idx = c.programs.indexOf(p)
  const fee = c.id === 'pd' ? c.fees[idx === 0 ? 0 : idx === 3 ? 2 : 1] : c.fees[0]
  const years = Number(p.years)
  return A({
    intent: 'programs',
    thinking: 'أراجع التخصصات المتاحة للعام 1448هـ…',
    lead: say(
      q,
      `مدة الدراسة في **${p.name}** **${yearsText(p.years)}** للحصول على درجة البكالوريوس (${p.gender})، ضمن ${c.name}.`,
      `**${p.nameEn}** is a **${p.years}-year** bachelor's program at the ${c.nameEn}.`,
    ),
    blocks: [
      { k: 'facts', items: [{ label: 'مدة الدراسة', value: `${p.years}`, sub: years >= 3 && years <= 10 && years % 1 === 0 ? 'سنوات' : 'سنة' }, { label: 'بعد المنحة', value: fmtSAR(fee.after).replace(' ر.س', ''), sub: 'ر.س للفصل' }, { label: 'الثانوية', value: p.min?.hs ?? '70%', sub: p.min ? 'حد أدنى' : 'نسبة موزونة' }] },
      ...(p.alignment ? [{ k: 'notice' as const, tone: 'green' as const, icon: 'seal' as IconKey, title: 'الهيئة الوطنية للأمن السيبراني', text: p.alignment }] : []),
      { k: 'rows', title: 'المؤهل المطلوب', prov: 'official', items: [{ icon: 'student', tone: 'blue', title: c.qualification }] },
    ],
    actions: [
      { label: 'البرامج الأكاديمية', icon: 'cap', to: go('profile', 'programs'), primary: true },
      { label: 'موقع الكلية', icon: 'pin', to: go('map', 'building', { id: c.buildingId }) },
    ],
    sources: [official(SRC.majors), ...(p.alignment ? [official(SRC.cyber)] : [])],
    followups: [`كم نسبة القبول في ${p.name}؟`, `كم رسوم ${p.name}؟`],
    en: q.en,
  })
}

/* -------------------------------- Programs -------------------------------- */
function programsAnswer(q: Q): Answer {
  const hitC = best(q, COLLEGE_SYN)
  const src = [official(SRC.majors)]
  if (hitC) {
    const c = collegeById(hitC.id)
    const fee = c.fees[c.id === 'pd' ? 1 : 0]
    return A({
      intent: 'programs',
      thinking: 'أراجع التخصصات المتاحة للعام 1448هـ…',
      lead: say(q, `تضم **${c.name}** ${programsN(c.programs.length)} بكالوريوس متاحة للعام 1448هـ:`, `The **${c.nameEn}** offers **${c.programs.length} bachelor's programs** for 1448 AH:`),
      blocks: [
        { k: 'rows', title: 'التخصصات المتاحة 1448هـ', prov: 'official', items: c.programs.map<RowItem>((p) => ({ icon: 'cap', tone: 'blue', title: p.name, en: q.en ? p.nameEn : undefined, value: yearsText(p.years), sub: p.gender, badge: p.name === 'هندسة الحاسب' ? { text: 'تخصصك', tone: 'gold' } : p.alignment ? { text: 'NCA', tone: 'green' } : undefined, to: ask(`كم سنة دراسة ${p.name}؟`) })) },
        { k: 'facts', items: [{ label: 'البرامج', value: String(c.programs.length), sub: 'بكالوريوس' }, { label: 'الرسوم بعد المنحة', value: fmtSAR(fee.after).replace(' ر.س', ''), sub: c.id === 'pd' ? 'ر.س للفصل · تختلف' : 'ر.س للفصل' }, { label: 'المبنى', value: String(c.building), sub: c.buildingOfficial ? 'رسمي' : 'تصوري' }] },
      ],
      actions: [
        { label: 'البرامج الأكاديمية', icon: 'cap', to: go('profile', 'programs'), primary: true },
        { label: 'موقع الكلية', icon: 'pin', to: go('map', 'building', { id: c.buildingId }) },
      ],
      related: [{ label: 'شروط القبول', icon: 'seal', to: ask(`شروط القبول في ${c.name}`) }, { label: 'الرسوم', icon: 'wallet', to: ask(`كم رسوم ${c.name}؟`) }],
      sources: [...src, collegeBuildingProv(c)],
      followups: [c.id === 'eit' ? 'كم نسبة القبول في هندسة الحاسب؟' : `شروط القبول في ${c.name}`, `وين ${c.name}؟`, c.id === 'eit' ? 'كم رسوم الهندسة؟' : `كم رسوم ${c.name}؟`],
      en: q.en,
    })
  }
  const total = COLLEGES.reduce((s, c) => s + c.programs.length, 0)
  return A({
    intent: 'programs',
    thinking: 'أراجع التخصصات المتاحة للعام 1448هـ…',
    lead: say(q, `تقدم كليات بريدة الأهلية **${programsN(total)}** للبكالوريوس في **4 كليات**، وهي التخصصات المتاحة للعام 1448هـ:`, `Buraydah Private Colleges offer **${total} bachelor's programs** in **4 colleges** for 1448 AH:`),
    blocks: [{ k: 'rows', prov: 'official', items: COLLEGES.map<RowItem>((c) => ({ icon: 'cap', tone: 'blue', title: c.name, en: q.en ? c.nameEn : undefined, value: programsN(c.programs.length), sub: c.programs.slice(0, 3).map((p) => p.name.split(' — ')[0]).join('، ') + (c.programs.length > 3 ? '…' : ''), to: ask(`وش تخصصات ${c.name}؟`) })) }],
    actions: [{ label: 'البرامج الأكاديمية', icon: 'cap', to: go('profile', 'programs'), primary: true }],
    sources: src,
    followups: ['وش تخصصات كلية الهندسة؟', 'وش شروط القبول؟'],
    en: q.en,
  })
}

/* ------------------------- Calendar & regulations ------------------------- */
function registrationAnswer(q: Q, general = false): Answer {
  return A({
    intent: 'registration',
    thinking: 'أراجع التقويم الأكاديمي الرسمي…',
    lead: q.en
      ? `This year's academic calendar hasn't been published on the official site yet, so I can't confirm ${general ? 'holiday or final-exam' : 'registration'} dates. Officially confirmed: classes started on **Sunday, 23 August 2026** (1448/03/10 AH).`
      : general
        ? `لم يُنشر بعد على الموقع الرسمي تقويم العام الجامعي الحالي، لذلك لا أستطيع تأكيد مواعيد الإجازات أو الاختبارات النهائية. المؤكد رسمياً: بدأت الدراسة يوم **${CALENDAR.yearStart.greg}** (${CALENDAR.yearStart.hijri}).`
        : `لم يُنشر بعد على الموقع الرسمي تقويم أكاديمي يحدد مواعيد التسجيل لهذا العام، لذلك لا أستطيع تأكيد موعد. المؤكد رسمياً: بدأت الدراسة للعام الجامعي يوم **${CALENDAR.yearStart.greg}** (${CALENDAR.yearStart.hijri}).`,
    blocks: [
      ...(general ? [] : [{ k: 'rules' as const, title: 'التسجيل والحذف والإضافة (اللائحة)', items: [CALENDAR.addDropRule, CALENDAR.registrationMode], prov: 'official' as const }]),
      { k: 'timeline', title: `للاستئناس — من ${CALENDAR.published}`, items: general ? CALENDAR.previousExams : CALENDAR.previous },
      { k: 'notice', tone: 'blue', icon: 'calendar', title: 'تابع التقويم', text: 'ستظهر مواعيد التسجيل في شاشة التقويم الأكاديمي فور اعتمادها ونشرها رسمياً.' },
    ],
    actions: [
      { label: 'التقويم الأكاديمي', icon: 'calendar', to: go('profile', 'calendar'), primary: true },
      { label: 'الشؤون التعليمية', icon: 'building', to: push('department', { id: 'registration' }) },
    ],
    related: [{ label: 'المرشد الأكاديمي', icon: 'users', to: ask('وين الإرشاد الأكاديمي؟') }, { label: 'الاعتذار عن مقرر', icon: 'list', to: ask('كيف أعتذر عن مقرر؟') }],
    sources: [official(SRC.calendar), official(SRC.bylaws)],
    followups: ['كيف أعتذر عن مقرر؟', 'كم باقي لي ساعة في خطتي؟', 'وين الشؤون التعليمية؟'],
    en: q.en,
  })
}

function withdrawAnswer(q: Q): Answer {
  return A({
    intent: 'withdraw',
    thinking: 'أراجع لائحة الدراسة والاختبارات…',
    lead: 'حسب القواعد التنفيذية للائحة الدراسة والاختبارات، يمكنك الاعتذار عن **مقررين كحد أقصى** في الفصل، بشرط تقديم الطلب **قبل الاختبارات النهائية بأربعة أسابيع**.',
    blocks: [{ k: 'rules', title: 'الاعتذار والتأجيل (رسمي)', items: WITHDRAW_RULES, prov: 'official' }],
    actions: [
      { label: 'المرشد الأكاديمي', icon: 'users', to: push('department', { id: 'advising-eit' }), primary: true },
      { label: 'التقويم الأكاديمي', icon: 'calendar', to: go('profile', 'calendar') },
    ],
    sources: [official(SRC.bylaws)],
    followups: ['كم نسبة الغياب المسموحة؟', 'متى يبدأ التسجيل؟'],
    en: q.en,
  })
}

function attendanceAnswer(q: Q): Answer {
  return A({
    intent: 'attendance',
    thinking: 'أراجع لائحة الدراسة والاختبارات…',
    lead: 'يُحرم الطالب من دخول الاختبار النهائي إذا قلّت نسبة حضوره عن **75%** من غير عذر، ويُعد راسباً في المقرر بتقدير **«ح» (DN)**.',
    blocks: [
      { k: 'facts', items: [{ label: 'الحد الأدنى للحضور', value: '75%', sub: 'دون عذر' }, { label: 'مع عذر مقبول', value: '50%', sub: 'بقرار مجلس الكلية' }, { label: 'التقدير', value: 'ح', sub: 'DN · راسب' }] },
      { k: 'rules', title: 'الحضور والحرمان (رسمي)', items: ATTENDANCE_RULES, prov: 'official' },
    ],
    actions: [{ label: 'سجل الحضور', icon: 'list', to: go('profile', 'attendance'), primary: true }, { label: 'جدولي', icon: 'calendar', to: go('profile', 'schedule') }],
    sources: [official(SRC.bylaws)],
    followups: ['وش عندي اليوم؟', 'كيف أعتذر عن مقرر؟'],
    en: q.en,
  })
}

/* --------------------------------- Events --------------------------------- */
function eventsAnswer(q: Q): Answer {
  const now = new Date()
  const evs = campusEvents().filter((e) => e.end > now).slice(0, 4)
  const e0 = evs[0]
  const where = (e: (typeof evs)[number]) => (e.room ? `${roomByCode(e.room)?.name ?? 'القاعة'} (${e.room})` : placeById(e.placeId ?? '')?.name ?? 'الحرم')
  const when = (d: Date) => (sameDay(d, now) ? 'اليوم' : sameDay(d, addDays(now, 1)) ? 'غداً' : `${WEEKDAYS_AR[d.getDay()]} ${fmtDayMonth(d)}`)
  return A({
    intent: 'events',
    thinking: 'أبحث في فعاليات الحرم…',
    lead: `أقرب الفعاليات: **${e0.title}** ${when(e0.start)} الساعة **${fmtTime(e0.start)}** في ${where(e0)}.`,
    blocks: [{ k: 'rows', prov: 'demo', items: evs.map<RowItem>((e) => ({ icon: 'megaphone', tone: e.tone as RowItem['tone'], title: e.title, sub: `${when(e.start)} · ${fmtTime(e.start)} · ${where(e)}`, badge: e.seats - e.registered <= 5 ? { text: e.seats - e.registered <= 0 ? 'مكتمل' : seats(e.seats - e.registered), tone: 'orange' } : undefined, to: push('event', { id: e.id }) })) }],
    actions: [{ label: 'كل الفعاليات', icon: 'megaphone', to: push('events'), primary: true }, { label: 'سجّل في الأقرب', icon: 'ticket', to: push('event', { id: e0.id }) }],
    sources: [{ kind: 'demo', title: 'الفعاليات توضيحية لأغراض العرض' }],
    followups: ['وين قاعة الأنشطة؟', 'وش عندي اليوم؟'],
    en: q.en,
  })
}

/* ---------------------------------- Lost ---------------------------------- */
function lostAnswer(q: Q): Answer {
  const card = hit(q, W.id) > 0
  const p = placeById('lost-found')!
  return A({
    intent: 'lost',
    thinking: 'أبحث في خدمات الحرم…',
    lead: `${card ? 'إذا فقدت بطاقتك الجامعية: ' : 'إذا فقدت غرضاً: '}راجع **${p.name}** في **مبنى 1 — الدور الأرضي (${p.room})**، أو أبلغ عنه من التطبيق ليصلك إشعار عند العثور عليه.`,
    blocks: [
      { k: 'plan', building: 1, level: 0, highlight: p.room!, caption: 'الدور الأرضي · مبنى 1' },
      {
        k: 'steps',
        items: [
          { icon: 'search', text: 'راجع آخر مكان كنت فيه واسأل في الاستقبال بالمبنى.' },
          { icon: 'package', text: 'سجّل بلاغاً في «المفقودات» بالتطبيق مع وصف الغرض.' },
          { icon: 'pin', text: `مرّ على مكتب المفقودات والمعثورات (${p.room}) في مبنى الإدارة.` },
        ],
      },
      ...(card ? [{ k: 'notice' as const, tone: 'gold' as const, icon: 'id' as IconKey, title: 'البطاقة الجامعية', text: 'بطاقتك الرقمية متاحة في التطبيق مؤقتاً. ويتعهد الطالب في دليل الإرشاد الأكاديمي بتحمّل ما يترتب على فقدان البطاقة من التزامات مالية وإدارية.' }] : []),
    ],
    actions: [
      { label: 'أبلغ عن مفقود', icon: 'package', to: push('lostFound'), primary: true },
      { label: 'ابدأ الملاحة', icon: 'nav', to: present('wayfinding', { code: p.room }) },
      ...(card ? [{ label: 'البطاقة الرقمية', icon: 'id' as IconKey, to: present('digitalId') }] : []),
    ],
    sources: card ? [CONCEPT_LAYOUT, { kind: 'official', title: 'دليل الإرشاد الأكاديمي — تعهد البطاقة الجامعية', url: 'https://www.bpc.edu.sa/pdf_docs/arts/academic_advising_guide.pdf' }] : [CONCEPT_LAYOUT, { kind: 'demo', title: 'خدمة بلاغات المفقودات في التطبيق تجريبية' }],
    followups: ['وين الاستقبال؟', 'وش أرقام التواصل؟'],
    entity: { type: 'place', id: 'lost-found' },
    en: q.en,
  })
}

/* --------------------------------- Contact -------------------------------- */
function contactAnswer(q: Q, placeId?: string): Answer {
  const dept = placeId ? deptOf(placeId) : undefined
  const p = placeId ? placeById(placeId) : undefined
  const list = dept ? DEPT_CONTACTS[dept] : undefined
  const actions: Act[] = [
    { label: 'دليل التواصل', icon: 'phone', to: push('contact'), primary: true },
    { label: 'أرسل ملاحظة', icon: 'chat', to: push('feedback') },
  ]
  if (p && list) {
    return A({
      intent: 'contact',
      thinking: 'أجمع قنوات التواصل الرسمية…',
      lead: `قنوات التواصل الرسمية لـ **${p.name}**:`,
      blocks: [{ k: 'contacts', items: contactItems(list) }, ...(dept === 'library' ? [{ k: 'hours' as const, prov: 'official' as const, rows: [{ label: 'الدوام الصباحي', value: LIBRARY_HOURS.morning }, { label: 'الدوام المسائي', value: LIBRARY_HOURS.evening }] }] : [])],
      actions: [{ label: 'تفاصيل الإدارة', icon: 'info', to: push('department', { id: dept! }), primary: true }, { label: 'عرض الموقع', icon: 'pin', to: go('map', 'place', { id: placeId! }) }],
      sources: dedupe(list.map((c) => official(c.source))),
      followups: ['وش أرقام التواصل العامة؟', `كيف أوصل لـ${p.name}؟`],
      entity: { type: 'place', id: placeId! },
      en: q.en,
    })
  }
  return A({
    intent: 'contact',
    thinking: 'أجمع قنوات التواصل الرسمية…',
    lead: p ? `لا توجد بيانات تواصل منشورة لـ **${p.name}** على الموقع الرسمي. يمكنك استخدام القنوات العامة لكليات بريدة الأهلية:` : 'قنوات التواصل الرسمية لكليات بريدة الأهلية:',
    blocks: [{ k: 'contacts', items: contactItems([...GENERAL_CONTACTS, ...(p ? [] : [CONTACTS.admissionsManager, CONTACTS.admissionsEmail])]) }],
    actions: p ? [{ label: 'تفاصيل الإدارة', icon: 'info', to: push('department', { id: dept ?? 'reception' }), primary: true }, actions[1]] : actions,
    sources: [official(SRC.contact), official(SRC.sis), ...(p ? [] : [official(SRC.admission)])],
    followups: ['وين الاستقبال؟', 'أبي أرفع شكوى'],
    entity: p ? { type: 'place', id: placeId! } : undefined,
    en: q.en,
  })
}

/* -------------------------------- Identity -------------------------------- */
function digitalIdAnswer(q: Q): Answer {
  return A({
    intent: 'digital-id',
    thinking: 'يكتب…',
    lead: `بطاقتك الجامعية الرقمية جاهزة يا **${STUDENT.firstName}** — تعرض اسمك ورقمك الجامعي وكليتك مع رمز تحقق.`,
    blocks: [{ k: 'facts', items: [{ label: 'الاسم', value: STUDENT.fullName }, { label: 'الرقم الجامعي', value: STUDENT.id }, { label: 'المستوى', value: String(STUDENT.level), sub: STUDENT.levelName }] }],
    actions: [{ label: 'عرض البطاقة', icon: 'id', to: present('digitalId'), primary: true }],
    sources: [{ kind: 'demo', title: 'بيانات الطالب توضيحية' }],
    followups: ['ضاعت بطاقتي وش أسوي؟', 'وش عندي اليوم؟'],
    en: q.en,
  })
}

const DEFAULT_FOLLOWUPS = ['وين قاعة 2111؟', 'أبي مكتب المالية', 'وش عندي اليوم؟']

function greetingAnswer(q: Q): Answer {
  const salam = /سلام|salam/.test(q.n)
  const hello = salam ? 'وعليكم السلام ورحمة الله، أهلاً' : /صباح/.test(q.n) ? 'صباح النور، أهلاً' : /مساء/.test(q.n) ? 'مساء النور، أهلاً' : `${greeting()}، أهلاً`
  return A({
    intent: 'greeting',
    lead: say(
      q,
      `${hello} **${STUDENT.firstName}**! أنا مساعد كليات بريدة — أدلّك على القاعات والإدارات، وأتابع معك اختباراتك وجدولك وخطتك الدراسية والرسوم. وش تحتاج اليوم؟`,
      `${new Date().getHours() < 12 ? 'Good morning' : 'Hello'}, **${STUDENT.nameEn.split(' ')[0]}**! I'm the Buraydah Colleges assistant — I can guide you to rooms and offices, and keep track of your exams, schedule, study plan and fees. Ask in English or Arabic.`,
    ),
    blocks: [{ k: 'capabilities' }],
    followups: DEFAULT_FOLLOWUPS,
    en: q.en,
  })
}

function thanksAnswer(q: Q): Answer {
  return A({ intent: 'thanks', lead: say(q, `العفو يا **${STUDENT.firstName}**، بالتوفيق! إذا احتجت أي شيء ثاني أنا موجود.`, `You're welcome, **${STUDENT.nameEn.split(' ')[0]}** — good luck! I'm here if you need anything else.`), followups: ['وش عندي اليوم؟', 'متى اختباري الجاي؟'], en: q.en })
}

function identityAnswer(q: Q): Answer {
  return A({
    intent: 'identity',
    lead: say(
      q,
      'أنا **مساعد كليات بريدة** داخل تطبيق BPC Campus. أفهم أسئلتك بالعربية — الفصحى واللهجة — وبالإنجليزية، وأعتمد على بيانات الكليات **الرسمية** حيث تتوفر، وأوضح لك مصدر كل معلومة.',
      "I'm the **Buraydah Colleges assistant** in the BPC Campus app. I understand Arabic (formal and Gulf dialect) and English, rely on the colleges' **official** information where it exists, and show the source of every answer.",
    ),
    blocks: [
      { k: 'capabilities' },
      { k: 'notice', tone: 'slate', icon: 'info', title: 'في النموذج الأولي', text: 'أعمل بمنطق محلي تجريبي داخل الجهاز — لا أتصل بخدمات ذكاء اصطناعي ولا أرسل بياناتك لأي جهة.' },
    ],
    actions: [{ label: 'عن المساعد', icon: 'info', to: { t: 'sheet', screen: 'assistantAbout', params: { title: 'عن المساعد' } }, primary: true }, { label: 'أمثلة للأسئلة', icon: 'sparkle', to: { t: 'sheet', screen: 'assistantExamples', params: { title: 'أمثلة للأسئلة' } } }],
    followups: DEFAULT_FOLLOWUPS,
    en: q.en,
  })
}

function needDestination(q: Q): Answer {
  const popular = ['library', 'finance', 'student-affairs', 'cafeteria']
  return A({
    intent: 'need-destination',
    thinking: 'أبحث في مخطط الحرم…',
    lead: 'إلى أين تريد أن تذهب؟ اكتب رقم القاعة (مثل 2111) أو اسم المكان، أو اختر من الأماكن الشائعة:',
    blocks: [{ k: 'rows', items: popular.map<RowItem>((id) => { const p = placeById(id)!; return { icon: 'pin', tone: 'blue', title: p.name, sub: `مبنى ${p.building} · ${levelName(p.level)}`, to: ask(`كيف أوصل لـ${p.name}؟`) } }) }],
    actions: [{ label: 'تصفح الخريطة', icon: 'map', to: go('map', 'map'), primary: true }],
    sources: [CONCEPT_LAYOUT],
    followups: ['كيف أوصل للمكتبة؟', 'وين قاعة 2111؟'],
    en: q.en,
  })
}

function buildingMissing(q: Q, n: string): Answer {
  return A({
    intent: 'building',
    thinking: 'أبحث في مخطط الحرم…',
    lead: `لا يوجد **مبنى رقم ${n}** في مخطط الحرم — يضم المخطط **${buildingsN(BUILDINGS.length)}** رئيسية مرقّمة من 1 إلى ${BUILDINGS.length}:`,
    blocks: [{ k: 'rows', items: BUILDINGS.map<RowItem>((b) => ({ icon: 'building', tone: b.tone as RowItem['tone'], title: `مبنى ${b.number} — ${b.short}`, to: ask(`وين مبنى ${b.number}؟`) })) }],
    actions: [{ label: 'تصفح الخريطة', icon: 'map', to: go('map', 'map'), primary: true }],
    sources: [CONCEPT_LAYOUT],
    followups: ['وين كلية الهندسة؟', 'وين قاعة 2111؟'],
    en: q.en,
  })
}

function roomPartial(q: Q, prefix: string): Answer {
  const rooms = ALL_ROOMS.filter((r) => r.code.startsWith(prefix)).slice(0, 4)
  if (!rooms.length) return roomInvalid(prefix.padEnd(4, '0'), q)
  return A({
    intent: 'room-invalid',
    thinking: 'أبحث في مخطط الحرم…',
    lead: `رقم القاعة يتكون من **4 أرقام**. هل تقصد إحدى هذه القاعات في **مبنى ${prefix[0]}**، ${levelName(Number(prefix[1]))}؟`,
    blocks: [{ k: 'rows', items: rooms.map<RowItem>((r) => ({ icon: r.kind === 'lab' ? 'laptop' : 'door', tone: 'blue', title: r.kind === 'lecture' ? `القاعة ${r.code}` : `${r.name} · ${r.code}`, sub: `مبنى ${r.building} · ${levelName(r.level)}`, to: ask(`وين قاعة ${r.code}؟`) })) }],
    actions: [{ label: 'مخطط الدور', icon: 'plan', to: go('map', 'floorPlan', { building: Number(prefix[0]), level: Number(prefix[1]) }), primary: true }],
    sources: [CONCEPT_LAYOUT],
    followups: rooms.slice(0, 2).map((r) => `وين قاعة ${r.code}؟`),
    en: q.en,
  })
}

function whichLab(q: Q): Answer {
  const labs = buildingByNumber(2)!.floors.flatMap((f) => f.rooms).filter((r) => r.kind === 'lab' && !/مرسم/.test(r.name))
  return A({
    intent: 'need-destination',
    thinking: 'أبحث في مخطط الحرم…',
    lead: 'أي معمل تقصد؟ هذه معامل **كلية الهندسة وتقنية المعلومات** في مبنى 2:',
    blocks: [{ k: 'rows', items: labs.slice(0, 6).map<RowItem>((r) => ({ icon: 'laptop', tone: 'blue', title: r.name, sub: `${levelName(r.level)} · ${r.code}`, to: ask(`وين ${r.name}؟`) })) }],
    actions: [{ label: 'مخطط الدور الأول', icon: 'plan', to: go('map', 'floorPlan', { building: 2, level: 1 }), primary: true }],
    sources: [CONCEPT_LAYOUT],
    followups: ['وين معمل الشبكات؟', 'وين معمل الأمن السيبراني؟'],
    en: q.en,
  })
}

function whichRoom(q: Q): Answer {
  const exam = upcomingExams()[0]
  const sd = studyDay()
  const next = classesOn(sd.weekday).find((c) => !sd.isToday || sessionTimes(c, sd.date).end > new Date())
  const items: RowItem[] = []
  if (next) items.push({ icon: 'cap', tone: 'blue', title: `القاعة ${next.room}`, sub: `محاضرتك القادمة · ${next.title}`, to: ask(`وين قاعة ${next.room}؟`) })
  items.push({ icon: 'exam', tone: 'gold', title: `القاعة ${exam.room}`, sub: `اختبار ${exam.title}`, to: ask(`وين قاعة ${exam.room}؟`) })
  return A({
    intent: 'need-destination',
    thinking: 'أبحث في مخطط الحرم…',
    lead: 'أي قاعة تقصد؟ اكتب رقمها المكوّن من 4 أرقام (مثل 2111)، أو اختر من قاعاتك:',
    blocks: [{ k: 'rows', prov: 'demo', items }],
    actions: [{ label: 'تصفح الخريطة', icon: 'map', to: go('map', 'map'), primary: true }],
    sources: [CONCEPT_LAYOUT, DEMO_STUDENT],
    followups: [`وين قاعة ${exam.room}؟`],
    en: q.en,
  })
}

const KIND_ICON: Record<string, IconKey> = { room: 'door', building: 'building', office: 'building', facility: 'pin', course: 'book', service: 'lifebuoy', announcement: 'megaphone', event: 'megaphone', faq: 'question', program: 'cap', page: 'sparkle' }

function fallback(q: Q): Answer {
  const res: SearchResult[] = search(q.raw, 6).slice(0, 4)
  return A({
    intent: 'fallback',
    thinking: 'أبحث في كل خدمات التطبيق…',
    lead: res.length ? 'لم أفهم سؤالك تماماً، لكن هذه أقرب النتائج التي وجدتها:' : 'لم أفهم سؤالك تماماً. جرّب صياغة أخرى — مثلاً اذكر رقم القاعة أو اسم الإدارة — أو اختر من الاقتراحات:',
    blocks: res.length
      ? [{ k: 'rows', items: res.map<RowItem>((r) => ({ icon: KIND_ICON[r.kind] ?? 'search', tone: 'blue', title: r.title, sub: r.subtitle, to: r.action.present ? present(r.action.screen, r.action.params) : go(r.action.tab, r.action.screen, r.action.params) })) }]
      : [{ k: 'capabilities' }],
    actions: [{ label: 'أمثلة للأسئلة', icon: 'sparkle', to: { t: 'sheet', screen: 'assistantExamples', params: { title: 'أمثلة للأسئلة' } }, primary: true }, { label: 'البحث الشامل', icon: 'search', to: go('home', 'search', { q: q.raw }) }],
    followups: DEFAULT_FOLLOWUPS,
    en: q.en,
  })
}

/* ============================ FAQ bank fallback =========================== */
/* The services FAQ bank (read-only) answers policy questions typed like the FAQ
   screen («هل يمكن إعادة تصحيح ورقة الاختبار؟»). Scored by IDF-weighted overlap
   of the FAQ question words + its keywords. */
const FAQ_STOP = new Set(['هل', 'يمكن', 'يمكنني', 'يمكنك', 'ممكن', 'ماذا', 'كيف', 'متى', 'اين', 'وين', 'الى', 'لين', 'على', 'عن', 'من', 'في', 'اذا', 'لو', 'ان', 'او', 'لا', 'ما', 'هو', 'هي', 'انا', 'عند', 'عندي', 'بعد', 'قبل', 'مع', 'وش', 'ايش', 'اقدر', 'ابي', 'ابغى', 'يحدث', 'يصير', 'صار', 'يجب', 'كل', 'هذا', 'هذه', 'التي', 'الذي', 'حسابي', 'اعرف'])
const faqWords = (txt: string) => [...new Set(normalize(txt).split(' ').map(stem).filter((w) => w.length >= 3 && !FAQ_STOP.has(w) && !/^\d+$/.test(w)))]
const FAQ_IDX = FAQS.map((f) => ({ f, words: faqWords(f.q), kw: K(...(f.keywords ?? [])) }))
const FAQ_DF = new Map<string, number>()
FAQ_IDX.forEach((x) => new Set([...x.words, ...x.kw.flat()]).forEach((w) => FAQ_DF.set(w, (FAQ_DF.get(w) ?? 0) + 1)))
const idf = (w: string) => 1 / Math.sqrt(FAQ_DF.get(w) ?? 1)
const near = (a: string, b: string) => wordMatch(a, b) >= 0.9 || wordMatch(b, a) >= 0.9
/** FAQs whose native intent gives a richer answer (location, live data) — only used as a last resort. */
const FAQ_LATE_ONLY = new Set(['campus-where', 'campus-buildings', 'campus-library', 'campus-room', 'campus-lost', 'fee-semester', 'fee-where', 'adm-fee', 'adm-programs', 'exam-where'])
/** Policy phrasing: «هل يمكن…»، «ماذا يحدث إذا…»، «كيف أطلب…»، تأجيل، إعادة تصحيح… */
const POLICY_CUE = /(^| )(و|ال|وال|بال|لل)?(هل|ماذا|ممكن|يحق|يجوز|نسيت|تاجيل|اجل|تصحيح|تظلم|اعتراض|اعترض|غبت|تاخرت|متاخر|بديل|خطاب|افاده|حرمان)(?= |$)|(وش|ايش|شو) (يصير|يحدث)|كيف (اطلب|اقدم|اتقدم|تحسب|يحسب|احسب|ادخل)|طريقه حساب/

/** Typed (almost) verbatim from the FAQ screen → the FAQ answer, except where the native answer is richer. */
const FAQ_NATIVE_FIRST = new Set(['campus-library', 'campus-room', 'campus-lost', 'fee-where', 'exam-where', 'fee-semester', 'adm-programs'])

function faqMatch(q: Q, skip: Set<string>): { f: Faq; s: number; cover: number } | null {
  const qWords = [...new Set(q.toks.map(stem).filter((w) => w.length >= 3 && !FAQ_STOP.has(w)))]
  let out: { f: Faq; s: number; cover: number } | null = null
  for (const x of FAQ_IDX) {
    if (skip.has(x.f.id)) continue
    let tot = 0
    let got = 0
    for (const w of x.words) {
      tot += idf(w)
      if (hit(q, [[w]]) >= 0.9) got += idf(w)
    }
    let kw = 0
    for (const words of x.kw) if (hit(q, [words]) >= 0.9 * words.length) kw += Math.max(...words.map(idf))
    const qGot = qWords.filter((w) => x.words.some((fw) => near(w, fw)) || x.kw.some((ws) => ws.some((fw) => near(w, fw)))).length
    const cover = tot ? got / tot : 0
    const sc = 0.55 * cover + 0.3 * (qWords.length ? qGot / qWords.length : 0) + Math.min(0.45, 0.3 * kw)
    if (sc > (out?.s ?? 0)) out = { f: x.f, s: sc, cover }
  }
  return out
}

/** A direct one-sentence answer before the official text (faithful to the quoted rule). */
const FAQ_LEADS: Record<string, string> = {
  'exam-late': 'في **الاختبار النهائي** يُسمح لك بالدخول **ما لم يخرج أول طالب** من القاعة، ولا يُسمح بالخروج قبل مضي **نصف مدة الاختبار**. أما الاختبارات الفصلية فتتبع تعليمات القسم وأستاذ المقرر.',
  'exam-absent': 'إذا غبت عن **الاختبار النهائي** تكون درجتك فيه **صفراً** ويُحسب تقديرك على **الأعمال الفصلية** — إلا إذا كان لديك **عذر قهري**، فتطلب **اختباراً بديلاً** من مجلس الكلية خلال **أسبوعين**.',
  'exam-recorrect': 'يحق لك طلب **إعادة تصحيح** ورقة إجابتك خلال **15 يوماً** من إعلان نتيجة الاختبار النهائي، ويُقدَّم الطلب **لعميد الكلية**.',
  'reg-postpone': 'يمكنك **تأجيل الدراسة** بحد أقصى **ثلاثة فصول دراسية** طوال دراستك، بطلب تقدّمه لعميد الكلية **قبل نهاية الأسبوع الأول** من الدراسة.',
  'att-excuse': 'يجوز لمجلس الكلية **رفع الحرمان** إذا قدّمت **عذراً مقبولاً**، على ألا تقل نسبة حضورك عن **50%**.',
  'svc-letter': 'تقدر تطلب **خطاب تعريف** من التطبيق مباشرة: اختر الجهة واللغة وطريقة الاستلام، وتابع حالة الطلب برقم مرجعي. الخدمة **تصوّرية** وتحتاج اعتماد **شؤون الطلاب**.',
  'fee-grant': 'تستمر المنحة الجزئية طوال دراستك **بشرط انتظامك في السداد**، وتتوقف إذا لم تنتظم أو حصلت على منحة من خارج الكليات.',
}
const FAQ_PROV: Record<string, Prov> = {
  'svc-letter': { kind: 'concept', title: 'طلب الخطاب رقمياً خدمة تصوّرية داخل التطبيق — تحتاج اعتماد شؤون الطلاب' },
  'campus-room': { kind: 'concept', title: 'أرقام القاعات من المخطط التصوري للحرم' },
}
const FAQ_TABLE_TITLE: Record<string, string> = { 'exam-grades': 'سلّم التقديرات (من 5.00)', 'fee-semester': 'الرسوم بعد المنحة — للفصل' }
const LINK_ICON: Record<string, IconKey> = { department: 'building', exams: 'exam', finance: 'wallet', payment: 'wallet', calendar: 'calendar', attendance: 'list', academic: 'chart', schedule: 'calendar', svcLetter: 'seal', lostFound: 'package', map: 'map', room: 'pin', programs: 'cap', directory: 'phone' }
const linkTarget = (l: DeptLink): Target =>
  l.href
    ? { t: 'toast', title: l.label, body: 'يُفتح الرابط الرسمي في المتصفح في التطبيق الفعلي.', tone: 'info' }
    : l.sheet
      ? { t: 'sheet', screen: l.screen, params: { title: l.label, ...(l.params ?? {}) } }
      : l.present
        ? present(l.screen, l.params)
        : l.tab
          ? go(l.tab, l.screen, l.params)
          : push(l.screen, l.params)

function faqAnswer(f: Faq, q: Q): Answer {
  const src = f.source ? FAQ_SOURCES[f.source] : undefined
  const direct = FAQ_LEADS[f.id]
  const prov: Prov = src ? { kind: 'official', title: `${src.label}${f.ref ? ` — ${f.ref}` : ''}`, url: src.url } : FAQ_PROV[f.id] ?? { kind: 'demo', title: 'إجابة توضيحية من «الأسئلة الشائعة» في التطبيق' }
  const blocks: Block[] = []
  if (src) blocks.push({ k: 'quote', text: direct ? f.a : undefined, doc: src.label.replace(/ \(PDF\)$/, ''), ref: f.ref })
  if (f.bullets?.length) blocks.push({ k: 'rules', title: 'التفاصيل', items: f.bullets, prov: prov.kind })
  if (f.table) blocks.push({ k: 'table', title: FAQ_TABLE_TITLE[f.id], head: f.table.head, rows: f.table.rows, cols: f.table.cols, prov: prov.kind })
  const actions: Act[] = []
  if (f.link) actions.push({ label: f.link.label, icon: LINK_ICON[f.link.screen] ?? 'info', to: linkTarget(f.link), primary: true })
  actions.push({ label: 'عرض في الأسئلة الشائعة', icon: 'question', to: push('faq', { open: f.id }), primary: !f.link })
  const siblings = FAQS.filter((x) => x.cat === f.cat && x.id !== f.id && !FAQ_LATE_ONLY.has(x.id)).slice(0, 2)
  return A({
    intent: 'faq',
    thinking: 'أبحث في الأسئلة الشائعة واللوائح…',
    lead: direct ?? f.a,
    blocks,
    actions,
    related:
      f.id === 'svc-letter'
        ? [{ label: 'وين شؤون الطلاب؟', icon: 'pin', to: ask('وين شؤون الطلاب؟') }]
        : f.link?.screen === 'department'
          ? [{ label: `موقع ${f.link.label}`, icon: 'pin', to: ask(`وين ${f.link.label}؟`) }]
          : [],
    sources: [prov],
    followups: [...siblings.map((x) => x.q), 'وش عندي اليوم؟'].slice(0, 3),
    en: q.en,
  })
}

/* ================================ Resolver ================================ */
export function respond(raw: string, ctx: EngineCtx = {}): Answer {
  const q = prep(raw)
  if (!q.n) return fallback(q)
  const h = (k: keyof typeof W) => hit(q, W[k])
  const where = h('where') > 0
  const directions = h('directions') > 0
  const greet = h('greet') > 0

  const place = best(q, PLACE_SYN)
  const bnum = detectBuildingNumber(q)
  const bldg = bnum ? { id: bnum.id, s: 3 } : best(q, BUILDING_SYN)
  const placeFirst = place && (!bldg || place.s >= bldg.s)

  const resolve = (): Answer | null => {
    /* 1. room codes */
    if (q.codes.length) {
      const code = q.codes[0]
      return roomByCode(code) ? roomAnswer(code, q, directions) : roomInvalid(code, q)
    }
    const bnumRaw = q.n.match(/(?:مبني|مبنى|المبني|المبنى|building)\s*(?:رقم\s*)?(\d+)/)
    if (bnumRaw && !bnum) return buildingMissing(q, bnumRaw[1])
    const partial = q.n.match(/(?:^|\D)(\d{3})(?!\d)/)
    if (partial && hit(q, ROOM_CUE)) return roomPartial(q, partial[1])
    const named = detectNamedRoom(q)
    if (named) return roomAnswer(named, q, directions)
    if (hit(q, K('قاعه', 'القاعه', 'room', 'classroom')) && (where || directions) && q.toks.length <= 3 && !place) return whichRoom(q)
    if (hit(q, K('معمل', 'المعمل', 'مختبر', 'المختبر', 'lab')) && (where || directions) && q.toks.length <= 3 && !place) return whichLab(q)
    /* 1b. a question typed like the FAQ screen (or a policy question) → the official FAQ answer */
    const verbatim = faqMatch(q, FAQ_NATIVE_FIRST)
    if (verbatim && verbatim.cover >= 0.8 && verbatim.s >= 0.85) return faqAnswer(verbatim.f, q)
    if (POLICY_CUE.test(q.n)) {
      const fm = faqMatch(q, FAQ_LATE_ONLY)
      if (fm && fm.s >= 0.55) return faqAnswer(fm.f, q)
    }
    /* 1c. results & final-exam dates (the current calendar isn't published yet) */
    if (h('results') && !h('gpa')) return resultsAnswer(q)
    if (h('exam') && h('final') && (h('when') || h('countdown') || h('list'))) return finalsAnswer(q)
    /* 2. exams (unless asking for the exams unit office) */
    const examsUnit = place?.id === 'exams-unit' && (where || directions || h('office') > 0 || h('contact') > 0)
    if (h('exam') && !examsUnit) return examAnswer(q)
    /* 3. opening hours of a place («متى تفتح المكتبة؟») */
    if (h('hours') && (place || ctx.lastEntity?.type === 'place')) {
      const id = place?.id ?? (ctx.lastEntity as { id: string }).id
      if (!h('creditsStrong')) return placeAnswer(id, q, false, true)
    }
    /* 4. a course by code or name («وين محاضرة الشبكات؟») — or its instructor («وين مكتب دكتور الشبكات؟») */
    const course = detectCourse(q)
    if (h('staff') && !h('fees') && (course || h('office') || where)) return instructorAnswer(q, directions, course)
    if (course && (where || directions || h('schedule') || h('when') || /[a-z]{2,4}\s?\d{3}/.test(q.n)) && !h('fees')) return courseAnswer(course, q, directions)
    /* 4a. «مين مرشدي؟» → the student's advisor (by role) */
    if (/مرشدي|my advisor/.test(q.n)) return advisorAnswer(q, directions)
    /* 4a'. «كم سنة دراسة طب الأسنان؟» → program facts */
    const progHit = detectProgram(q)
    if (progHit && (h('years') || (h('programs') && !h('admission') && !h('highschool')))) return programAnswer(progHit, q)
    /* 5. schedule */
    if (h('schedule') || (h('have') && (h('today') || h('tomorrow') || weekdayOf(q) !== undefined) && !place)) {
      if (!(where && place)) return scheduleAnswer(q)
    }
    /* 6. study plan */
    if (h('courses') && !place) return coursesAnswer(q)
    if (h('creditsStrong') || (h('hoursWord') && h('remain'))) return creditsAnswer(q)
    if (h('gpa') && !h('highschool') && !/قبول/.test(q.n)) return gpaAnswer(q)
    /* 7. my balance («كم باقي علي من الرسوم؟») · fees («وين أسدد؟» → the cashier) */
    if (h('balance') || (h('fees') && /(^| )(باقي|بقي|متبقي|المتبقي|مستحق|المستحق|علي|عليه|owe|left)( |$)/.test(q.n))) return balanceAnswer(q)
    if (h('fees')) {
      if ((where || directions) && !h('remain') && !/كم/.test(q.n)) return placeAnswer('finance-cashier', q, directions)
      return feesAnswer(q)
    }
    if (h('attendance')) return attendanceAnswer(q)
    /* 8. admission thresholds */
    if (h('highschool') || (h('admission') && !(place?.id === 'admissions' && (where || directions || h('office') || h('contact'))) && /نسب|شروط|متطلب|كم|requirement|minimum/.test(q.n))) return admissionAnswer(q)
    /* 9. programs / majors */
    if (h('programs')) return programsAnswer(q)
    /* 10. registration dates & calendar */
    const regPlaceCue = where || directions || h('office') > 0 || h('contact') > 0
    if ((h('reg') && !regPlaceCue) || (h('reg') && h('when'))) return registrationAnswer(q)
    if (h('calendar') || (h('semester') && h('when'))) return registrationAnswer(q, true)
    /* 11. regulations */
    if (h('withdraw')) return withdrawAnswer(q)
    if (h('attendance')) return attendanceAnswer(q)
    /* 12. campus life */
    if (h('events') && place?.id !== 'activities-hall') return eventsAnswer(q)
    if (h('lost')) return lostAnswer(q)
    /* 13. contact info (for a department or general) */
    if (h('contact')) {
      const ctxPlace = ctx.lastEntity?.type === 'place' ? ctx.lastEntity.id : undefined
      const refersBack = /(رقمهم|ارقامهم|ايميلهم|بريدهم|لهم|عندهم|معهم|عليهم|رقمه|رقمها|their|them)/.test(q.n)
      return contactAnswer(q, place?.id ?? (refersBack ? ctxPlace : undefined))
    }
    if (h('id') && !place) return digitalIdAnswer(q)
    /* 14. facilities */
    if (h('restroom')) return restroomAnswer(q, ctx)
    if (h('parking')) return parkingAnswer(q)
    if (h('mosque')) return mosqueAnswer(q, directions)
    /* 15. places & buildings */
    if (placeFirst && place) return placeAnswer(place.id, q, directions, false, !where && !directions)
    if (bldg) return buildingAnswer(bldg.id, q, directions)
    /* 16. «كيف أوصل لها؟» — use the conversation context */
    if (directions || (where && h('pronoun'))) {
      const e = ctx.lastEntity
      if (e?.type === 'room') return roomAnswer(e.code, q, true)
      if (e?.type === 'place') return placeAnswer(e.id, q, true)
      if (e?.type === 'building') return buildingAnswer(e.id, q, true)
      if (e?.type === 'mosque') return mosqueAnswer(q, true)
      return needDestination(q)
    }
    /* 17. last resort before small talk: the FAQ bank */
    const late = faqMatch(q, new Set())
    if (late && late.s >= 0.6) return faqAnswer(late.f, q)
    /* 18. small talk */
    if (h('identity')) return identityAnswer(q)
    if (h('thanks')) return thanksAnswer(q)
    if (greet) return greetingAnswer(q)
    return null
  }

  const ans = resolve() ?? fallback(q)
  // «السلام عليكم، وين …» → greet back before the answer
  if (greet && !['greeting', 'thanks', 'identity', 'fallback'].includes(ans.intent)) {
    ans.lead = `${/سلام|salam/.test(q.n) ? 'وعليكم السلام!' : q.en ? 'Hi!' : 'أهلاً!'} ${ans.lead}`
  }
  return ans
}

export const THINKING_MS: Partial<Record<Intent, number>> = { greeting: 520, thanks: 420, identity: 650, fallback: 900 }

/* ---------------------------- Suggested prompts --------------------------- */
export type SuggestCat = 'places' | 'offices' | 'exams' | 'study' | 'fees' | 'contact'
export const SUGGEST_CATS: { id: SuggestCat | 'all'; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'places', label: 'المواقع' },
  { id: 'offices', label: 'الإدارات' },
  { id: 'exams', label: 'الاختبارات' },
  { id: 'study', label: 'دراستي' },
  { id: 'fees', label: 'الرسوم' },
  { id: 'contact', label: 'التواصل' },
]

export interface Suggestion {
  q: string
  cat: SuggestCat
  icon: IconKey
  tone: 'blue' | 'gold' | 'teal' | 'green' | 'indigo' | 'orange' | 'slate' | 'red'
  hint: string
  featured?: boolean
}

export const SUGGESTIONS: Suggestion[] = [
  { q: 'وين قاعة 2111؟', cat: 'places', icon: 'door', tone: 'blue', hint: 'القاعات', featured: true },
  { q: 'أبي مكتب المالية', cat: 'offices', icon: 'wallet', tone: 'gold', hint: 'الإدارات', featured: true },
  { q: 'وين كلية الهندسة؟', cat: 'places', icon: 'building', tone: 'indigo', hint: 'المباني', featured: true },
  { q: 'كيف أوصل للمكتبة؟', cat: 'places', icon: 'nav', tone: 'teal', hint: 'الملاحة', featured: true },
  { q: 'عندي اختبار بكرة وش تعليماته؟', cat: 'exams', icon: 'exam', tone: 'orange', hint: 'الاختبارات', featured: true },
  { q: 'كم باقي لي ساعة في خطتي؟', cat: 'study', icon: 'chart', tone: 'green', hint: 'الخطة الدراسية', featured: true },
  { q: 'وش تخصصات كلية الهندسة؟', cat: 'study', icon: 'cap', tone: 'blue', hint: 'البرامج', featured: true },
  { q: 'كيف أسدد الرسوم؟', cat: 'fees', icon: 'receipt', tone: 'gold', hint: 'الرسوم', featured: true },
  { q: 'وين شؤون الطلاب؟', cat: 'offices', icon: 'users', tone: 'slate', hint: 'الإدارات', featured: true },
  { q: 'متى يبدأ التسجيل؟', cat: 'study', icon: 'calendar', tone: 'red', hint: 'التقويم', featured: true },
  { q: 'وش عندي اليوم؟', cat: 'study', icon: 'clock', tone: 'teal', hint: 'جدولي' },
  { q: 'متى اختباري الجاي؟', cat: 'exams', icon: 'ticket', tone: 'orange', hint: 'الاختبارات' },
  { q: 'كم نسبة الغياب المسموحة؟', cat: 'exams', icon: 'warning', tone: 'red', hint: 'اللائحة' },
  { q: 'هل يمكن إعادة تصحيح ورقة الاختبار؟', cat: 'exams', icon: 'question', tone: 'indigo', hint: 'الأسئلة الشائعة' },
  { q: 'متى تعلن النتائج؟', cat: 'exams', icon: 'chart', tone: 'teal', hint: 'التقويم' },
  { q: 'هل يمكنني تأجيل الدراسة؟', cat: 'study', icon: 'calendar', tone: 'indigo', hint: 'اللائحة' },
  { q: 'مين مرشدي؟', cat: 'study', icon: 'users', tone: 'slate', hint: 'الإرشاد' },
  { q: 'وين أقرب دورات مياه؟', cat: 'places', icon: 'wc', tone: 'slate', hint: 'المرافق' },
  { q: 'وين المصلى؟', cat: 'places', icon: 'mosque', tone: 'green', hint: 'المرافق' },
  { q: 'وين أوقف سيارتي؟', cat: 'places', icon: 'car', tone: 'blue', hint: 'المواقف' },
  { q: 'وين الدعم الفني؟', cat: 'offices', icon: 'headset', tone: 'indigo', hint: 'الإدارات' },
  { q: 'وين القبول والمنح؟', cat: 'offices', icon: 'seal', tone: 'teal', hint: 'الإدارات' },
  { q: 'كم باقي علي من الرسوم؟', cat: 'fees', icon: 'receipt', tone: 'gold', hint: 'رصيدي' },
  { q: 'كم رسوم الهندسة؟', cat: 'fees', icon: 'wallet', tone: 'gold', hint: 'الرسوم' },
  { q: 'وين الصندوق؟', cat: 'fees', icon: 'pin', tone: 'gold', hint: 'السداد' },
  { q: 'وش أرقام التواصل؟', cat: 'contact', icon: 'phone', tone: 'green', hint: 'التواصل' },
  { q: 'رقم المكتبة', cat: 'contact', icon: 'book', tone: 'teal', hint: 'التواصل' },
  { q: 'أبي أرفع شكوى', cat: 'contact', icon: 'chat', tone: 'red', hint: 'الشكاوى' },
  { q: 'كيف أطلب خطاب تعريف؟', cat: 'offices', icon: 'seal', tone: 'gold', hint: 'الخدمات' },
  { q: 'How much do I owe?', cat: 'fees', icon: 'web', tone: 'indigo', hint: 'English' },
  { q: 'Where is the library?', cat: 'places', icon: 'web', tone: 'indigo', hint: 'English' },
]
