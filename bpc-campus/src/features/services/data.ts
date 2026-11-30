/* ============================================================================
   STUDENT SERVICES & COMMUNICATION — data
   ---------------------------------------------------------------------------
   OFFICIAL values (names, phones, extensions, e-mails, links, hours, rules)
   are copied from www.bpc.edu.sa / sis.bpc.edu.sa as recorded in the research
   notes (scratchpad/research/contacts.md, programs.md, finance.md and the
   bylaws / calendar PDFs). Every official value carries a `source` key.
   Anything without a source is DEMO / CONCEPT and is labelled as such in the UI.
   Personal staff mobiles and non-institutional e-mails are deliberately omitted.
   ========================================================================== */
import type { Icon } from '@phosphor-icons/react'
import {
  Student,
  ClipboardText,
  Exam,
  ChalkboardTeacher,
  UsersThree,
  Briefcase,
  Megaphone,
  CallBell,
  Wallet,
  Headset,
  MonitorPlay,
  Books,
  FirstAidKit,
  SealCheck,
  HandHeart,
  Microscope,
} from '@phosphor-icons/react'
import type { ToneName } from '@/ui'
import type { TabId } from '@/app/store'
import { GRADE_SCALE } from '@/features/academic/data'

/* --------------------------------- Sources -------------------------------- */
export const SOURCES = {
  contact: { label: 'bpc.edu.sa · اتصل بنا', url: 'https://www.bpc.edu.sa/ar/contact_arabic/contact_coll_college' },
  contactEn: { label: 'bpc.edu.sa · Contact (EN)', url: 'https://www.bpc.edu.sa/en/contact_english/contact_coll_english' },
  sis: { label: 'sis.bpc.edu.sa · اتصل بنا', url: 'https://sis.bpc.edu.sa/ereg/public/login.xhtml' },
  header: { label: 'bpc.edu.sa · ترويسة الموقع', url: 'https://www.bpc.edu.sa/ar/centers_arabic' },
  admission: { label: 'bpc.edu.sa · القبول والمنح', url: 'https://www.bpc.edu.sa/ar/centers_arabic/admission_grants_ar' },
  admForm: { label: 'bpc.edu.sa · استمارة قبول مبدئي', url: 'https://www.bpc.edu.sa/uforms/admissions/new_admission.php' },
  eduAffairs: { label: 'bpc.edu.sa · الشؤون التعليمية', url: 'https://www.bpc.edu.sa/ar/centers_arabic/edu_affairs_ar' },
  library: { label: 'bpc.edu.sa · المكتبة المركزية', url: 'https://www.bpc.edu.sa/ar/centers_arabic/centers_library_ar' },
  elearning: { label: 'bpc.edu.sa · التعلم الإلكتروني', url: 'https://www.bpc.edu.sa/ar/centers_arabic/e-learning_ar' },
  quality: { label: 'bpc.edu.sa · مركز الجودة والتطوير', url: 'https://www.bpc.edu.sa/ar/centers_arabic/qacenter_arabic' },
  community: { label: 'bpc.edu.sa · خدمات المجتمع', url: 'https://www.bpc.edu.sa/ar/centers_arabic/cscenter_arabic' },
  organogram: { label: 'bpc.edu.sa · الهيكل التنظيمي', url: 'https://www.bpc.edu.sa/ar/about_arabic/organogram_arabic' },
  creation: { label: 'bpc.edu.sa · النشأة', url: 'https://www.bpc.edu.sa/ar/about_arabic/creation_arabic' },
  vision: { label: 'bpc.edu.sa · الرؤية والرسالة', url: 'https://www.bpc.edu.sa/ar/about_arabic/vision_arabic' },
  colleges: { label: 'bpc.edu.sa · الكليات', url: 'https://www.bpc.edu.sa/ar/colleges_arabic' },
  majors: { label: 'التخصصات والرسوم 1448هـ (PDF)', url: 'https://www.bpc.edu.sa/images/academia/centers/admission/admission_department/2-AvailablemajorsLatest_ar.pdf' },
  bylaws: { label: 'القواعد التنفيذية للائحة الدراسة والاختبارات (PDF)', url: 'https://www.bpc.edu.sa/images/academia/centers/admission/admission_department/7-StudyExaminationBylaws_ar.pdf' },
  calendar: { label: 'التقويم الأكاديمي 1447/1448هـ (PDF)', url: 'https://www.bpc.edu.sa/images/academia/centers/admission/admission_department/4-AcademicCalendar_ar.pdf' },
  advising: { label: 'دليل الإرشاد الأكاديمي (PDF)', url: 'https://www.bpc.edu.sa/pdf_docs/arts/academic_advising_guide.pdf' },
  pt: { label: 'bpc.edu.sa · قسم العلاج الطبيعي', url: 'https://www.bpc.edu.sa/ar/colleges_arabic/ams_college_arabic/ams_ar_pt' },
  masters: { label: 'bpc.edu.sa · الدراسات العليا المشتركة', url: 'https://www.bpc.edu.sa/uforms/admissions/new_masters.html7.html' },
  eit: { label: 'bpc.edu.sa · كلية الهندسة', url: 'https://www.bpc.edu.sa/ar/colleges_arabic/eitcollege_arabic' },
  pd: { label: 'bpc.edu.sa · الصيدلة وطب الأسنان', url: 'https://www.bpc.edu.sa/ar/colleges_arabic/pdcollege_arabic/pdcollege_dentistry_program' },
  ams: { label: 'bpc.edu.sa · العلوم الطبية (EN)', url: 'https://www.bpc.edu.sa/en/colleges_english/ams_college_english' },
  ahs: { label: 'bpc.edu.sa · العلوم الإدارية (EN)', url: 'https://www.bpc.edu.sa/en/colleges_english/ahscollege_english' },
} as const
export type SourceKey = keyof typeof SOURCES
export const src = (k: SourceKey) => SOURCES[k]

/* ------------------------------ Contact entries --------------------------- */
export type ContactKind = 'phone' | 'mobile' | 'email' | 'whatsapp' | 'web' | 'fax' | 'post' | 'social'
export type DirGroup = 'main' | 'admission' | 'admin' | 'colleges' | 'online' | 'social'

export const DIR_GROUPS: { id: DirGroup; title: string; short: string }[] = [
  { id: 'main', title: 'الرقم الرئيسي والسنترال', short: 'الرئيسي' },
  { id: 'admission', title: 'القبول والتسجيل', short: 'القبول' },
  { id: 'admin', title: 'الإدارات والمراكز', short: 'الإدارات' },
  { id: 'colleges', title: 'الكليات', short: 'الكليات' },
  { id: 'online', title: 'المنصات الإلكترونية', short: 'المنصات' },
  { id: 'social', title: 'حسابات التواصل الاجتماعي', short: 'التواصل الاجتماعي' },
]

export interface ContactEntry {
  id: string
  group: DirGroup
  kind: ContactKind
  /** who / what (e.g. "إدارة القبول والمنح") */
  title: string
  /** small label shown above the value (e.g. "الهاتف") */
  label?: string
  /** value exactly as displayed (LTR) */
  value: string
  /** extension (تحويلة) */
  ext?: string
  /** text placed on the clipboard */
  copy: string
  /** convenience link (tel:/mailto:/https://wa.me/…) */
  href?: string
  source: SourceKey
  note?: string
  keywords?: string[]
}

const tel = (e164: string, ext?: string) => `tel:${e164}${ext ? `,${ext}` : ''}`

export const CONTACTS: ContactEntry[] = [
  // ---- main
  { id: 'main-phone', group: 'main', kind: 'phone', title: 'هاتف الكليات', label: 'الرقم الرئيسي', value: '016 380 0085', copy: '0163800085', href: tel('+966163800085'), source: 'contact', keywords: ['هاتف', 'رقم', 'سنترال', 'الرقم الموحد', 'اتصال', 'phone'] },
  { id: 'switchboard', group: 'main', kind: 'phone', title: 'السنترال (مع التحويلات الداخلية)', label: 'الهاتف', value: '016 380 3334', copy: '0163803334', href: tel('+966163803334'), source: 'majors', note: 'يرد في صفحات الإدارات بالصيغة القديمة 063803334 مع رقم التحويلة.', keywords: ['سنترال', 'تحويلة', 'switchboard'] },
  { id: 'whatsapp', group: 'main', kind: 'whatsapp', title: 'واتساب الكليات', label: 'واتساب', value: '053 783 6666', copy: '0537836666', href: 'https://wa.me/966537836666', source: 'sis', keywords: ['واتساب', 'whatsapp', 'واتس'] },
  { id: 'info-email', group: 'main', kind: 'email', title: 'البريد الإلكتروني الرسمي', label: 'البريد', value: 'info@bpc.edu.sa', copy: 'info@bpc.edu.sa', href: 'mailto:info@bpc.edu.sa', source: 'contact', keywords: ['ايميل', 'بريد', 'email', 'info'] },
  { id: 'fax-1', group: 'main', kind: 'fax', title: 'الفاكس', label: 'فاكس', value: '016 380 0083', copy: '0163800083', source: 'majors', keywords: ['فاكس', 'fax'] },
  { id: 'fax-2', group: 'main', kind: 'fax', title: 'فاكس الشؤون التعليمية والمكتبة', label: 'فاكس', value: '06 380 2375', copy: '063802375', source: 'eduAffairs', note: 'منشور بالصيغة القديمة لرمز المنطقة.', keywords: ['فاكس', 'fax'] },
  { id: 'post', group: 'main', kind: 'post', title: 'العنوان البريدي', label: 'صندوق البريد', value: 'P.O. Box 31717 · 51418', copy: 'ص.ب 31717 بريدة، الرمز البريدي 51418', source: 'contactEn', note: 'يرد الرمز البريدي 41418 في بعض الصفحات العربية.', keywords: ['صندوق بريد', 'ص ب', 'الرمز البريدي'] },

  // ---- admission
  { id: 'adm-email', group: 'admission', kind: 'email', title: 'إدارة القبول والمنح', label: 'البريد', value: 'adm.grants@bpc.edu.sa', copy: 'adm.grants@bpc.edu.sa', href: 'mailto:adm.grants@bpc.edu.sa', source: 'admission', keywords: ['القبول', 'المنح', 'تسجيل', 'admission'] },
  { id: 'adm-manager', group: 'admission', kind: 'mobile', title: 'مدير القبول والتسجيل', label: 'الجوال', value: '+966 59 259 7417', copy: '+966592597417', href: tel('+966592597417'), source: 'contact', keywords: ['القبول', 'التسجيل', 'جوال'] },
  { id: 'adm-gate', group: 'admission', kind: 'web', title: 'بوابة القبول الإلكترونية', label: 'رابط', value: 'sis.bpc.edu.sa/ereg/apply', copy: 'https://sis.bpc.edu.sa/ereg/apply/admission-gate/gate.xhtml', href: 'https://sis.bpc.edu.sa/ereg/apply/admission-gate/gate.xhtml', source: 'admission', keywords: ['تقديم', 'قبول', 'بوابة القبول'] },
  { id: 'adm-form', group: 'admission', kind: 'web', title: 'استمارة القبول المبدئي', label: 'رابط', value: 'bpc.edu.sa/uforms', copy: 'https://www.bpc.edu.sa/uforms/admissions/new_admission.php', href: 'https://www.bpc.edu.sa/uforms/admissions/new_admission.php', source: 'admission', keywords: ['استمارة', 'قبول مبدئي'] },
  { id: 'grad-email', group: 'admission', kind: 'email', title: 'برامج الدراسات العليا المشتركة', label: 'البريد', value: 'ea@bpc.edu.sa', copy: 'ea@bpc.edu.sa', href: 'mailto:ea@bpc.edu.sa', source: 'masters', keywords: ['ماجستير', 'دراسات عليا', 'masters'] },
  { id: 'grad-phone', group: 'admission', kind: 'mobile', title: 'برامج الدراسات العليا المشتركة', label: 'الهاتف وواتساب', value: '054 831 7644', copy: '0548317644', href: tel('+966548317644'), source: 'masters', keywords: ['ماجستير', 'دراسات عليا'] },

  // ---- admin
  { id: 'edu-affairs', group: 'admin', kind: 'phone', title: 'الشؤون التعليمية', label: 'الهاتف', value: '016 380 3334', ext: '105', copy: '0163803334 تحويلة 105', href: tel('+966163803334', '105'), source: 'eduAffairs', note: 'منشور: 063803334 تحويلة 105.', keywords: ['الشؤون التعليمية', 'التسجيل', 'جداول'] },
  { id: 'library-phone', group: 'admin', kind: 'phone', title: 'المكتبة المركزية', label: 'الهاتف', value: '016 380 3334', ext: '601', copy: '0163803334 تحويلة 601', href: tel('+966163803334', '601'), source: 'library', note: 'منشور: 063803334 تحويلة 601.', keywords: ['المكتبة', 'library'] },
  { id: 'library-email', group: 'admin', kind: 'email', title: 'المكتبة المركزية — أمين المكتبة', label: 'البريد', value: 'a.habsa@bpc.edu.sa', copy: 'a.habsa@bpc.edu.sa', href: 'mailto:a.habsa@bpc.edu.sa', source: 'library', keywords: ['المكتبة', 'library'] },
  { id: 'quality-email', group: 'admin', kind: 'email', title: 'مركز الجودة — إدارة القياس والتقويم', label: 'البريد', value: 'QDC.AM@bpc.edu.sa', copy: 'QDC.AM@bpc.edu.sa', href: 'mailto:QDC.AM@bpc.edu.sa', source: 'quality', keywords: ['الجودة', 'القياس', 'التقويم', 'quality'] },

  // ---- colleges
  { id: 'eit-office', group: 'colleges', kind: 'phone', title: 'كلية الهندسة وتقنية المعلومات — مكتب العميد', label: 'الهاتف', value: '016 380 0085', ext: '155', copy: '0163800085 تحويلة 155', href: tel('+966163800085', '155'), source: 'eit', note: 'تظهر التحويلة 144 في النسخة الإنجليزية من الصفحة.', keywords: ['الهندسة', 'تقنية المعلومات', 'عميد', 'EIT'] },
  { id: 'pd-office', group: 'colleges', kind: 'phone', title: 'كلية الصيدلة وطب الأسنان — مكتب العميد', label: 'الهاتف', value: '016 380 0085', ext: '301', copy: '0163800085 تحويلة 301', href: tel('+966163800085', '301'), source: 'pd', keywords: ['طب الأسنان', 'الصيدلة', 'عميد'] },
  { id: 'pd-email', group: 'colleges', kind: 'email', title: 'كلية الصيدلة وطب الأسنان — مكتب العميد', label: 'البريد', value: 'Dean_PD@bpc.edu.sa', copy: 'Dean_PD@bpc.edu.sa', href: 'mailto:Dean_PD@bpc.edu.sa', source: 'pd', keywords: ['طب الأسنان', 'الصيدلة'] },
  { id: 'pd-vice', group: 'colleges', kind: 'email', title: 'كلية الصيدلة وطب الأسنان — وكيل الكلية', label: 'البريد', value: 'vicedean_pd@bpc.edu.sa', copy: 'vicedean_pd@bpc.edu.sa', href: 'mailto:vicedean_pd@bpc.edu.sa', source: 'pd', keywords: ['وكيل', 'طب الأسنان', 'الصيدلة'] },
  { id: 'ams-office', group: 'colleges', kind: 'phone', title: 'كلية العلوم الطبية التطبيقية — سكرتارية الكلية', label: 'الهاتف', value: '016 380 0085', ext: '403', copy: '0163800085 تحويلة 403', href: tel('+966163800085', '403'), source: 'ams', keywords: ['العلوم الطبية', 'التمريض', 'العلاج الطبيعي'] },
  { id: 'ahs-office', group: 'colleges', kind: 'phone', title: 'كلية العلوم الإدارية والإنسانية — السكرتارية', label: 'الهاتف', value: '016 380 0085', ext: '505', copy: '0163800085 تحويلة 505', href: tel('+966163800085', '505'), source: 'ahs', keywords: ['العلوم الإدارية', 'الحقوق', 'المحاسبة', 'إدارة الأعمال'] },
  { id: 'ahs-dean', group: 'colleges', kind: 'phone', title: 'كلية العلوم الإدارية والإنسانية — مكتب العميد', label: 'الهاتف', value: '016 380 0085', ext: '515', copy: '0163800085 تحويلة 515', href: tel('+966163800085', '515'), source: 'ahs', keywords: ['العلوم الإدارية', 'عميد'] },

  // ---- online
  { id: 'web', group: 'online', kind: 'web', title: 'الموقع الرسمي', label: 'الموقع', value: 'www.bpc.edu.sa', copy: 'https://www.bpc.edu.sa', href: 'https://www.bpc.edu.sa', source: 'header', keywords: ['الموقع', 'website'] },
  { id: 'sis-portal', group: 'online', kind: 'web', title: 'نظام معلومات الطلاب (SIS)', label: 'البوابة', value: 'sis.bpc.edu.sa', copy: 'https://sis.bpc.edu.sa/ereg/public/login.xhtml', href: 'https://sis.bpc.edu.sa/ereg/public/login.xhtml', source: 'header', keywords: ['SIS', 'البوابة', 'الخدمات الإلكترونية', 'تسجيل'] },
  { id: 'blackboard', group: 'online', kind: 'web', title: 'نظام إدارة التعلم Blackboard', label: 'المنصة', value: 'buraydah.blackboard.com', copy: 'https://buraydah.blackboard.com/', href: 'https://buraydah.blackboard.com/', source: 'header', keywords: ['بلاك بورد', 'blackboard', 'التعلم الإلكتروني'] },
  { id: 'research-web', group: 'online', kind: 'web', title: 'مركز البحث العلمي', label: 'الموقع', value: 'rc.bpc.edu.sa', copy: 'https://rc.bpc.edu.sa/index.php/ar/', href: 'https://rc.bpc.edu.sa/index.php/ar/', source: 'header', keywords: ['البحث العلمي', 'research'] },
  { id: 'linktree', group: 'online', kind: 'web', title: 'روابط الكليات (Linktree)', label: 'رابط', value: 'linktr.ee/BuraydahColleges', copy: 'https://linktr.ee/BuraydahColleges', href: 'https://linktr.ee/BuraydahColleges', source: 'sis', keywords: ['روابط', 'linktree'] },

  // ---- social
  { id: 'x', group: 'social', kind: 'social', title: 'إكس (تويتر)', label: 'الحساب', value: '@bpcedusa', copy: 'https://twitter.com/bpcedusa', href: 'https://twitter.com/bpcedusa', source: 'header', note: 'تنشر بوابة SIS أيضاً الحساب ‎@bpcsedusa.', keywords: ['تويتر', 'اكس', 'twitter', 'x'] },
  { id: 'facebook', group: 'social', kind: 'social', title: 'فيسبوك', label: 'الحساب', value: 'fb.com/bpcedusa', copy: 'https://fb.com/bpcedusa', href: 'https://fb.com/bpcedusa', source: 'header', keywords: ['فيسبوك', 'facebook'] },
  { id: 'instagram', group: 'social', kind: 'social', title: 'إنستغرام', label: 'الحساب', value: '@bpcedusa', copy: 'https://instagram.com/bpcedusa', href: 'https://instagram.com/bpcedusa', source: 'header', keywords: ['انستقرام', 'انستغرام', 'instagram'] },
]
export const contactById = (id: string) => CONTACTS.find((c) => c.id === id)

/** Official street address (contact page — published in English only). */
export const ADDRESS = {
  ar: 'طريق الملك عبدالعزيز، الشقة، بريدة، منطقة القصيم',
  en: 'King Abdul Aziz Road, Al Shiqah, Buraydah, Al-Qassim',
  source: 'contact' as SourceKey,
  note: 'العنوان منشور في صفحة «اتصل بنا» بالإنجليزية. تذكر بوابة SIS «طريق الأمير نايف بن عبدالعزيز، الشقة».',
  campus: 'مدينة جامعية شرق جامعة القصيم بمساحة تصل إلى 250 ألف متر مربع',
  campusSource: 'creation' as SourceKey,
}

/* ---------------------------------- Hours --------------------------------- */
export interface Hours {
  official: boolean
  source?: SourceKey
  /** JS weekdays (0 = Sunday … 6 = Saturday) */
  days: number[]
  /** [open, close] in minutes after midnight */
  slots: [number, number][]
  slotLabels?: string[]
  note?: string
}
const hm = (h: number, m = 0) => h * 60 + m
const WORKWEEK = [0, 1, 2, 3, 4]
const demoHours = (o: [number, number], c: [number, number]): Hours => ({ official: false, days: WORKWEEK, slots: [[hm(...o), hm(...c)]] })

/* ------------------------------- Departments ------------------------------ */
export type GroupId = 'academic' | 'student' | 'finance' | 'tech' | 'facilities' | 'quality'
export const GROUPS: { id: GroupId; title: string }[] = [
  { id: 'academic', title: 'الشؤون الأكاديمية' },
  { id: 'student', title: 'الخدمات الطلابية' },
  { id: 'finance', title: 'الرسوم والسداد' },
  { id: 'tech', title: 'الدعم التقني والتعلم الإلكتروني' },
  { id: 'facilities', title: 'المرافق والمكتبة' },
  { id: 'quality', title: 'الجودة والمجتمع' },
]

export type DeptId =
  | 'admissions'
  | 'registration'
  | 'finance'
  | 'student-affairs'
  | 'exams-unit'
  | 'it-support'
  | 'elearning'
  | 'library'
  | 'advising-eit'
  | 'complaints'
  | 'career'
  | 'quality'
  | 'community'
  | 'research'
  | 'reception'
  | 'clinic'

export interface DeptLink {
  label: string
  sub?: string
  /** nav.push(screen) unless `tab` is given (nav.go) or `present` */
  screen: string
  params?: Record<string, any>
  tab?: TabId
  present?: boolean
  /** open as a bottom sheet (nav.openSheet) */
  sheet?: boolean
  href?: string
}

export interface Department {
  id: DeptId
  /** full name (official where `nameOfficial`) */
  name: string
  /** short label for lists */
  short: string
  nameEn: string
  nameOfficial: boolean
  nameSource?: SourceKey
  /** how the unit appears in another official document (e.g. the organogram) */
  aka?: string
  /** conceptual office of a central unit shown in this app (e.g. the college's advising office) */
  office?: string
  /** reporting line / affiliation */
  parent: string
  parentOfficial?: boolean
  group: GroupId
  icon: Icon
  tone: ToneName
  /** one-line purpose (descriptive) */
  purpose: string
  /** what they help with (descriptive — demo/concept) */
  helps: string[]
  /** a verified statement from an official page */
  officialNote?: { text: string; source: SourceKey; quote?: boolean; ref?: string }
  /** official sub-units */
  units?: { items: string[]; source: SourceKey }
  /** PLACES id (conceptual location) */
  placeId: string
  hours: Hours
  /** CONTACTS ids — official only */
  contacts: string[]
  /** explanation when no direct official contact is published */
  noDirectContact?: string
  bookable: boolean
  bookingReasons?: string[]
  withAdvisor?: boolean
  /** 5th action in the action bar when not bookable */
  primary?: DeptLink & { icon?: 'complaint' | 'rating' | 'web' | 'events' | 'exams' | 'directory' }
  links?: DeptLink[]
  faqs: string[]
  keywords: string[]
}

/** Current executive rule (القواعد التنفيذية — Art. 30(4)), verbatim from 7-StudyExaminationBylaws_ar.pdf. */
export const EXAM_ENTRY_RULE = 'لا يسمح للطالب بدخول الاختبار النهائي بعد خروج أول طالب من الاختبار، كما لا يسمح له بالخروج من الاختبار قبل مضي نصف مدة الاختبار المعتمدة.'

const NO_CONTACT = 'لم تنشر الكليات رقماً أو بريداً مباشراً لهذه الجهة. يمكنك التواصل عبر الرقم الرئيسي أو البريد الرسمي، أو زيارة المكتب.'

export const DEPARTMENTS: Department[] = [
  /* ----------------------------- Academic ---------------------------- */
  {
    id: 'admissions',
    name: 'إدارة القبول والمنح',
    short: 'القبول والمنح',
    nameEn: 'Admission and Grants Department',
    nameOfficial: true,
    nameSource: 'admission',
    parent: 'إدارة مركزية — الهيكل التنظيمي للكليات',
    parentOfficial: true,
    group: 'academic',
    icon: Student,
    tone: 'blue',
    purpose: 'القبول المبدئي، استكمال الملفات، التحويل والمنح الجزئية',
    helps: ['التقديم على القبول المبدئي ومتابعة حالة الطلب', 'استكمال ملف القبول وتسليم أصول المستندات', 'إجراءات التحويل من جامعة أو كلية أخرى', 'الاستفسار عن الرسوم الدراسية والمنح الجزئية', 'وثائق التخرج والسجل الأكاديمي بدل المفقود'],
    officialNote: { text: 'ستصلك رسالة قبول مبدئي… للحضور وإحضار أصول الشهادات والمستندات المطلوبة ومراجعة إدارة القبول لإكمال الإجراءات وسداد رسوم القبول.', source: 'admForm', quote: true },
    placeId: 'admissions',
    hours: demoHours([8, 0], [14, 30]),
    contacts: ['adm-email', 'adm-manager', 'adm-gate', 'adm-form'],
    bookable: true,
    bookingReasons: ['استكمال ملف القبول', 'الاستفسار عن المنح', 'إجراءات التحويل', 'وثائق التخرج'],
    links: [
      { label: 'الكليات والبرامج', sub: 'التخصصات المتاحة للعام 1448هـ', screen: 'programs' },
      { label: 'الرسوم الدراسية', sub: 'الرسوم الفصلية والمنحة الجزئية', screen: 'finance' },
    ],
    faqs: ['adm-fee', 'adm-apply', 'fee-grant', 'fee-internal'],
    keywords: ['القبول', 'المنح', 'تسجيل جديد', 'مستجد', 'تحويل', 'admission', 'grants'],
  },
  {
    id: 'registration',
    name: 'الشؤون التعليمية',
    short: 'الشؤون التعليمية والتسجيل',
    nameEn: 'Educational Affairs',
    nameOfficial: true,
    nameSource: 'eduAffairs',
    parent: 'نائب المشرف العام للشؤون التعليمية',
    parentOfficial: true,
    group: 'academic',
    icon: ClipboardText,
    tone: 'indigo',
    purpose: 'التسجيل والحذف والإضافة، الجداول والسجل الأكاديمي',
    helps: ['تسجيل المقررات والحذف والإضافة', 'تعديل الجدول الدراسي وحل التعارضات', 'الاعتذار عن مقرر أو عن فصل دراسي', 'السجل الأكاديمي وكشف الدرجات', 'إعادة القيد بعد الانقطاع'],
    units: { items: ['إدارة التعليم الإلكتروني', 'إدارة المعامل والتجهيزات', 'وحدة الخدمات التعليمية', 'إدارة شئون الطلاب والخريجين', 'المكتبة المركزية', 'إدارة التدريب الميداني والامتياز', 'إدارة الخطط الدراسية والمناهج'], source: 'organogram' },
    placeId: 'registration',
    hours: demoHours([8, 0], [14, 30]),
    contacts: ['edu-affairs', 'fax-2'],
    bookable: true,
    bookingReasons: ['تعارض في الجدول', 'الحذف والإضافة', 'الاعتذار عن مقرر', 'كشف الدرجات'],
    links: [
      { label: 'جدولي الدراسي', sub: 'محاضرات الأسبوع', screen: 'schedule' },
      { label: 'التقويم الأكاديمي', sub: 'مواعيد الحذف والإضافة والاعتذار', screen: 'calendar' },
    ],
    faqs: ['reg-adddrop', 'reg-apology', 'reg-postpone', 'exam-grades'],
    keywords: ['التسجيل', 'الحذف والإضافة', 'جدول', 'سجل أكاديمي', 'كشف درجات', 'registration', 'registrar'],
  },
  {
    id: 'exams-unit',
    name: 'وحدة الاختبارات',
    short: 'وحدة الاختبارات',
    nameEn: 'Examinations Unit',
    nameOfficial: false,
    parent: 'الشؤون التعليمية (تصور تنظيمي)',
    group: 'academic',
    icon: Exam,
    tone: 'gold',
    purpose: 'جداول الاختبارات النهائية وقاعاتها والاستفسار عن أنظمتها',
    helps: ['جداول الاختبارات النهائية وقاعاتها وأرقام المقاعد', 'الاستفسار عن الغياب والاختبار البديل (يُقدَّم الطلب لمجلس الكلية)', 'الاستفسار عن إعادة التصحيح (يُقدَّم الطلب لعميد الكلية)', 'الاستفسار عن الحرمان من دخول الاختبار'],
    officialNote: { text: EXAM_ENTRY_RULE, source: 'bylaws', quote: true, ref: 'القاعدة التنفيذية للمادة الثلاثين — البند 4' },
    placeId: 'exams-unit',
    hours: demoHours([8, 0], [14, 30]),
    contacts: [],
    noDirectContact: 'لم نجد صفحة أو وسيلة تواصل منشورة لوحدة الاختبارات. المرجع الرسمي للأنظمة هو القواعد التنفيذية للائحة الدراسة والاختبارات.',
    bookable: false,
    primary: { label: 'اختباراتي', screen: 'exams', tab: 'exams', icon: 'exams' },
    links: [{ label: 'اختباراتي القادمة', sub: 'المواعيد والقاعات والمقاعد', screen: 'exams', tab: 'exams' }],
    faqs: ['exam-late', 'exam-absent', 'exam-recorrect', 'att-limit'],
    keywords: ['الاختبارات', 'جدول الاختبارات', 'عذر', 'اختبار بديل', 'إعادة تصحيح', 'exams'],
  },
  {
    id: 'advising-eit',
    name: 'قسم الإرشاد الأكاديمي',
    short: 'الإرشاد الأكاديمي',
    nameEn: 'Academic Advising',
    nameOfficial: true,
    nameSource: 'eduAffairs',
    office: 'مكتب كلية الهندسة وتقنية المعلومات (تصوري)',
    parent: 'إدارة شئون الطلاب والخريجين',
    parentOfficial: true,
    group: 'academic',
    icon: ChalkboardTeacher,
    tone: 'teal',
    purpose: 'مرشدك الأكاديمي: الخطة الدراسية، العبء الدراسي والإنذارات',
    helps: ['مراجعة الخطة الدراسية والمقررات المتبقية', 'اختيار مقررات الفصل القادم قبل التسجيل', 'متابعة المعدل والإنذار الأكاديمي', 'التوجيه والإرشاد النفسي', 'التخطيط للتخرج والتدريب'],
    officialNote: { text: 'قسم الإرشاد الأكاديمي بكليات بريدة هو المسؤول عن تقديم خدمات التوجيه والإرشاد الأكاديمي والنفسي للطلبة والتنسيق مع الأقسام العلمية تحقيقاً لفاعلية وكفاءة العملية التعليمية بالكليات.', source: 'eduAffairs', quote: true },
    placeId: 'advising-eit',
    hours: { ...demoHours([8, 0], [14, 0]), note: 'ساعات مكتبية' },
    contacts: ['eit-office'],
    noDirectContact: 'لا يوجد رقم مباشر منشور لقسم الإرشاد؛ المتاح رسمياً هو تحويلة مكتب عميد الكلية.',
    bookable: true,
    withAdvisor: true,
    bookingReasons: ['مراجعة الخطة الدراسية', 'اختيار مقررات الفصل القادم', 'المعدل والإنذار الأكاديمي', 'استشارة عامة'],
    links: [
      { label: 'الخطة الدراسية', sub: 'هندسة الحاسب · 162 ساعة معتمدة', screen: 'studyPlan' },
      { label: 'السجل الأكاديمي', sub: 'المعدل والساعات المنجزة', screen: 'academic' },
    ],
    faqs: ['att-limit', 'reg-adddrop', 'exam-grades', 'reg-postpone'],
    keywords: ['الإرشاد الأكاديمي', 'المرشد', 'مرشد', 'الخطة', 'إنذار', 'advisor', 'advising'],
  },

  /* ----------------------------- Student ----------------------------- */
  {
    id: 'student-affairs',
    name: 'إدارة شئون الطلاب والخريجين',
    short: 'شؤون الطلاب والخريجين',
    nameEn: 'Student & Graduate Affairs',
    nameOfficial: true,
    nameSource: 'eduAffairs',
    parent: 'نائب المشرف العام للشؤون التعليمية',
    parentOfficial: true,
    group: 'student',
    icon: UsersThree,
    tone: 'blue',
    purpose: 'الأنشطة الطلابية، الخطابات، تأجيل الدراسة وشؤون الخريجين',
    helps: ['خطابات التعريف للجهات الحكومية والخاصة', 'تأجيل الدراسة عبر «استمارة تأجيل الدراسة»', 'الأنشطة والأندية الطلابية', 'شؤون الخريجين ووثائق التخرج', 'البطاقة الجامعية'],
    units: { items: ['قسم الأنشطة الطلابية', 'قسم التخطيط المهني والتوجيه', 'قسم الإرشاد الأكاديمي', 'قسم شؤون الخريجين'], source: 'eduAffairs' },
    placeId: 'student-affairs',
    hours: demoHours([8, 0], [14, 30]),
    contacts: [],
    noDirectContact: NO_CONTACT,
    bookable: true,
    bookingReasons: ['خطاب تعريف', 'تأجيل الدراسة', 'الأنشطة الطلابية', 'البطاقة الجامعية'],
    links: [
      { label: 'طلب خطاب تعريف', sub: 'خدمة تصورية داخل التطبيق', screen: 'svcLetter', sheet: true },
      { label: 'البطاقة الجامعية الرقمية', sub: 'عرض البطاقة', screen: 'digitalId', present: true },
    ],
    faqs: ['svc-letter', 'reg-postpone', 'campus-lost'],
    keywords: ['شؤون الطلاب', 'شئون الطلاب', 'خطاب', 'تعريف', 'تأجيل', 'خريجين', 'أنشطة', 'student affairs'],
  },
  {
    id: 'career',
    name: 'قسم التخطيط المهني والتوجيه',
    short: 'التخطيط المهني والتوجيه',
    nameEn: 'Career Planning & Guidance',
    nameOfficial: true,
    nameSource: 'eduAffairs',
    parent: 'إدارة شئون الطلاب والخريجين',
    parentOfficial: true,
    group: 'student',
    icon: Briefcase,
    tone: 'gold',
    purpose: 'التدريب التعاوني، الإرشاد المهني وفرص التوظيف',
    helps: ['فرص التدريب التعاوني والصيفي', 'مراجعة السيرة الذاتية والاستعداد للمقابلات', 'ملتقيات التوظيف وورش المهارات', 'التواصل مع جهات التدريب'],
    officialNote: { text: 'يتبع للشؤون التعليمية أيضاً «إدارة التدريب الميداني والامتياز».', source: 'organogram' },
    placeId: 'career',
    hours: demoHours([9, 0], [14, 0]),
    contacts: [],
    noDirectContact: NO_CONTACT,
    bookable: true,
    bookingReasons: ['مراجعة السيرة الذاتية', 'التدريب التعاوني', 'استشارة مهنية'],
    links: [
      { label: 'التدريب والتوظيف', sub: 'الفرص وجلسات الإرشاد المهني', screen: 'career' },
      { label: 'الفعاليات', sub: 'ملتقيات وورش قادمة', screen: 'events' },
    ],
    faqs: [],
    keywords: ['التدريب', 'تدريب تعاوني', 'وظائف', 'سيرة ذاتية', 'الإرشاد المهني', 'التخطيط المهني', 'career', 'internship'],
  },
  {
    id: 'complaints',
    name: 'الشكاوى والمقترحات',
    short: 'الشكاوى والمقترحات',
    nameEn: 'Complaints & Suggestions',
    nameOfficial: false,
    parent: 'خدمة تصورية في التطبيق',
    group: 'student',
    icon: Megaphone,
    tone: 'red',
    purpose: 'استقبال الشكاوى والمقترحات وتقييم الخدمات ومتابعتها',
    helps: ['تقديم شكوى ومتابعة حالتها برقم مرجعي', 'اقتراح تحسين للخدمات أو المرافق', 'تقييم خدمة بعد زيارتك لأي إدارة', 'الإبلاغ عن عطل في قاعة أو مرفق'],
    officialNote: { text: 'من مهام وحدة ضمان الجودة: «تلقي مقترحات تحسين الجودة في برامج ونشاطات الكليات».', source: 'quality' },
    placeId: 'complaints',
    hours: demoHours([8, 0], [14, 30]),
    contacts: ['info-email'],
    noDirectContact: 'لا توجد قناة شكاوى رسمية منشورة؛ القناة العامة هي البريد الرسمي ونموذج «اترك لنا رسالة» في صفحة اتصل بنا.',
    bookable: false,
    primary: { label: 'شكوى', screen: 'feedback', params: { type: 'complaint' }, icon: 'complaint' },
    links: [
      { label: 'تقديم شكوى', sub: 'تُتابع برقم مرجعي', screen: 'feedback', params: { type: 'complaint' } },
      { label: 'تقديم اقتراح', sub: 'لتحسين الخدمات والمرافق', screen: 'feedback', params: { type: 'suggestion' } },
      { label: 'بلاغاتي', sub: 'حالة ما أرسلته', screen: 'feedback', params: { mine: true } },
    ],
    faqs: [],
    keywords: ['شكوى', 'شكاوى', 'مقترح', 'اقتراح', 'تظلم', 'complaint', 'suggestion'],
  },
  {
    id: 'reception',
    name: 'الاستقبال وخدمة العملاء',
    short: 'الاستقبال وخدمة العملاء',
    nameEn: 'Reception & Customer Service',
    nameOfficial: false,
    parent: 'المبنى الرئيسي للإدارة (تصور)',
    group: 'student',
    icon: CallBell,
    tone: 'slate',
    purpose: 'نقطة الاستفسار الأولى: التوجيه، الزوار والرقم الرئيسي',
    helps: ['الاستفسارات العامة وتوجيهك للإدارة المختصة', 'استقبال الزوار وأولياء الأمور', 'تحويل المكالمات عبر الرقم الرئيسي', 'المفقودات والمعثورات'],
    placeId: 'reception',
    hours: demoHours([7, 30], [15, 0]),
    contacts: ['main-phone', 'whatsapp', 'info-email'],
    bookable: false,
    primary: { label: 'الدليل', screen: 'directory', icon: 'directory' },
    links: [
      { label: 'دليل التواصل', sub: 'كل الأرقام والتحويلات الرسمية', screen: 'directory' },
      { label: 'المفقودات والمعثورات', sub: 'أبلغ أو ابحث عن مفقود', screen: 'lostFound' },
    ],
    faqs: ['campus-where', 'campus-lost'],
    keywords: ['استقبال', 'خدمة العملاء', 'استفسار', 'reception', 'help desk'],
  },

  /* ----------------------------- Finance ----------------------------- */
  {
    id: 'finance',
    name: 'الإدارة المالية',
    short: 'الإدارة المالية',
    nameEn: 'Finance Department',
    nameOfficial: true,
    nameSource: 'organogram',
    aka: 'ترد في الهيكل التنظيمي باسم «إدارة الشؤون المالية»',
    parent: 'نائب المشرف العام للشؤون التنفيذية',
    parentOfficial: true,
    group: 'finance',
    icon: Wallet,
    tone: 'green',
    purpose: 'الرسوم الدراسية، السداد في الصندوق والأقساط',
    helps: ['الاستفسار عن الرسوم الفصلية والمنحة الجزئية', 'السداد في الصندوق واستلام إيصال السداد', 'جدولة سداد باقي الرسوم على أقساط', 'تسوية الرصيد قبل تنزيل جدول الفصل التالي'],
    officialNote: { text: 'يسدد الطالب 2,500 ريال عند التسجيل وتحسب كدفعة من الرسوم، ثم يسدد باقي المبلغ على أقساط بشرط أن يسدد كامل رسوم الفصل قبل تنزيل جدول للفصل التالي.', source: 'majors', quote: true },
    placeId: 'finance',
    hours: demoHours([8, 0], [14, 30]),
    contacts: ['adm-email'],
    noDirectContact: 'لم تنشر الكليات وسيلة تواصل للإدارة المالية. للاستفسار عن الرسوم: إدارة القبول والمنح.',
    bookable: true,
    bookingReasons: ['جدولة الأقساط', 'الاستفسار عن الرصيد', 'إيصال سداد'],
    links: [
      { label: 'رسومي الدراسية', sub: 'الرصيد والأقساط', screen: 'finance' },
      { label: 'طريقة السداد', sub: 'الصندوق وإيصال السداد', screen: 'payment' },
    ],
    faqs: ['fee-semester', 'fee-where', 'fee-deadline', 'fee-grant'],
    keywords: ['المالية', 'الإدارة المالية', 'الشؤون المالية', 'الرسوم', 'سداد', 'دفع', 'أقساط', 'الصندوق', 'finance', 'fees'],
  },

  /* ------------------------------- Tech ------------------------------ */
  {
    id: 'it-support',
    name: 'مركز الحاسب الآلي وتقنية المعلومات',
    short: 'الدعم الفني',
    nameEn: 'IT Center',
    nameOfficial: true,
    nameSource: 'organogram',
    parent: 'مركز — الهيكل التنظيمي للكليات',
    parentOfficial: true,
    group: 'tech',
    icon: Headset,
    tone: 'blue',
    purpose: 'الحساب الجامعي وكلمة المرور، الشبكة والبوابات الإلكترونية',
    helps: ['إعادة تعيين كلمة مرور الحساب الجامعي', 'مشكلات الدخول إلى بوابة SIS ومنصة Blackboard', 'الاتصال بالشبكة اللاسلكية في الحرم', 'أعطال أجهزة المعامل والقاعات'],
    officialNote: { text: 'الموقع الرسمي للكليات يُدار من قِبل مركز الحاسب الآلي وتقنية المعلومات.', source: 'contactEn' },
    placeId: 'it-support',
    hours: demoHours([7, 30], [16, 0]),
    contacts: ['sis-portal'],
    noDirectContact: 'لا يوجد رقم أو بريد منشور للدعم الفني. يمكنك رفع بلاغ عطل تقني من التطبيق.',
    bookable: true,
    bookingReasons: ['كلمة المرور', 'الحساب الجامعي', 'جهاز شخصي'],
    links: [{ label: 'بلاغ عطل تقني', sub: 'شبكة، أجهزة، حسابات', screen: 'feedback', params: { type: 'issue' } }],
    faqs: ['svc-password', 'svc-sis', 'svc-bb'],
    keywords: ['الدعم الفني', 'كلمة المرور', 'باسورد', 'حساب', 'شبكة', 'واي فاي', 'IT', 'support', 'password'],
  },
  {
    id: 'elearning',
    name: 'إدارة التعليم الإلكتروني',
    short: 'التعليم الإلكتروني',
    nameEn: 'eLearning Unit',
    nameOfficial: true,
    nameSource: 'elearning',
    parent: 'نائب المشرف العام للشؤون التعليمية',
    parentOfficial: true,
    group: 'tech',
    icon: MonitorPlay,
    tone: 'indigo',
    purpose: 'منصة Blackboard، المحاضرات الافتراضية ودعم المقررات',
    helps: ['الدخول إلى Blackboard والمقررات الإلكترونية', 'حضور المحاضرات الافتراضية', 'تسليم الواجبات والاختبارات الإلكترونية', 'دعم أعضاء هيئة التدريس في تصميم المقررات'],
    officialNote: { text: 'للإدارة منسقون في كليات العلوم الإدارية والإنسانية والعلوم الطبية التطبيقية والصيدلة وطب الأسنان، ويديرها في قسم الطالبات منسق من الهيئة الإدارية.', source: 'elearning' },
    placeId: 'elearning',
    hours: demoHours([8, 0], [14, 30]),
    contacts: ['blackboard'],
    noDirectContact: 'لا يوجد رقم أو بريد منشور للوحدة نفسها؛ تنشر الصفحة بيانات أفراد الفريق فقط.',
    bookable: true,
    bookingReasons: ['مشكلة في مقرر إلكتروني', 'تسليم واجب', 'محاضرة افتراضية'],
    faqs: ['svc-bb', 'svc-sis'],
    keywords: ['التعلم الإلكتروني', 'التعليم الإلكتروني', 'بلاك بورد', 'blackboard', 'lms', 'e-learning'],
  },

  /* ---------------------------- Facilities --------------------------- */
  {
    id: 'library',
    name: 'المكتبة المركزية',
    short: 'المكتبة المركزية',
    nameEn: 'Central Library',
    nameOfficial: true,
    nameSource: 'library',
    parent: 'نائب المشرف العام للشؤون التعليمية',
    parentOfficial: true,
    group: 'facilities',
    icon: Books,
    tone: 'gold',
    purpose: 'الإعارة، قاعات المذاكرة ومصادر البحث',
    helps: ['إعارة الكتب وإرجاعها', 'قاعات المذاكرة الفردية والجماعية', 'أجهزة البحث والمراجع والدوريات', 'المساعدة في البحث وتوثيق المراجع'],
    placeId: 'library',
    hours: {
      official: true,
      source: 'library',
      days: WORKWEEK,
      slots: [
        [hm(8), hm(14, 45)],
        [hm(17), hm(20)],
      ],
      slotLabels: ['الدوام الصباحي', 'الدوام المسائي'],
      note: 'لم تُحدَّد أيام الأسبوع في المصدر؛ افترضنا الأحد – الخميس لحساب حالة الفتح.',
    },
    contacts: ['library-phone', 'library-email', 'fax-2'],
    bookable: true,
    bookingReasons: ['مساعدة بحثية', 'التدريب على مصادر المعلومات', 'استفسار عن الإعارة'],
    links: [{ label: 'خدمات المكتبة', sub: 'البحث والإعارة وحجز غرف المذاكرة', screen: 'library' }],
    faqs: ['campus-library'],
    keywords: ['المكتبة', 'كتب', 'إعارة', 'مذاكرة', 'مراجع', 'library', 'books'],
  },
  {
    id: 'clinic',
    name: 'العيادة الطبية',
    short: 'العيادة الطبية',
    nameEn: 'Medical Clinic',
    nameOfficial: false,
    parent: 'مركز الخدمات الطلابية (تصور)',
    group: 'facilities',
    icon: FirstAidKit,
    tone: 'red',
    purpose: 'الإسعافات الأولية والاستشارات الصحية داخل الحرم',
    helps: ['الإسعافات الأولية للحالات البسيطة', 'قياس العلامات الحيوية', 'الإحالة إلى أقرب مستشفى عند الحاجة', 'إثبات مراجعة يُرفق مع عذر الغياب (تصور)'],
    placeId: 'clinic',
    hours: demoHours([7, 30], [16, 0]),
    contacts: [],
    noDirectContact: 'لم نجد بيانات منشورة عن العيادة. في الحالات الطارئة اطلب الإسعاف فوراً.',
    bookable: true,
    bookingReasons: ['استشارة صحية', 'متابعة حالة', 'قياس ضغط وسكر'],
    faqs: [],
    keywords: ['عيادة', 'إسعاف', 'طبيب', 'صحة', 'clinic', 'first aid'],
  },

  /* ----------------------------- Quality ----------------------------- */
  {
    id: 'quality',
    name: 'مركز الجودة والتطوير',
    short: 'الجودة والتطوير',
    nameEn: 'Quality & Development Center',
    nameOfficial: true,
    nameSource: 'quality',
    parent: 'نائب المشرف العام للجودة والتطوير',
    parentOfficial: true,
    group: 'quality',
    icon: SealCheck,
    tone: 'teal',
    purpose: 'ضمان الجودة، القياس والتقويم واستطلاعات رضا الطلاب',
    helps: ['استطلاعات رضا الطلاب وتقييم المقررات', 'استقبال مقترحات تحسين الجودة', 'برامج تطوير المهارات', 'مؤشرات الأداء والإحصاءات'],
    officialNote: { text: 'تلقي مقترحات تحسين الجودة في برامج ونشاطات الكليات.', source: 'quality', quote: true },
    units: { items: ['إدارة ضمان الجودة', 'إدارة تطوير المهارات', 'إدارة القياس والتقويم', 'إدارة الإحصاء والمعلومات'], source: 'quality' },
    placeId: 'quality',
    hours: demoHours([8, 0], [14, 30]),
    contacts: ['quality-email'],
    bookable: false,
    primary: { label: 'تقييم', screen: 'feedback', params: { type: 'rating' }, icon: 'rating' },
    links: [{ label: 'قيّم خدمة', sub: 'رأيك يصل لمركز الجودة', screen: 'feedback', params: { type: 'rating' } }],
    faqs: [],
    keywords: ['الجودة', 'التطوير', 'استبيان', 'رضا', 'quality'],
  },
  {
    id: 'community',
    name: 'مركز خدمة المجتمع والتعليم المستمر',
    short: 'خدمة المجتمع',
    nameEn: 'Community Service & Continuing Education',
    nameOfficial: true,
    nameSource: 'organogram',
    parent: 'مركز — الهيكل التنظيمي للكليات',
    parentOfficial: true,
    group: 'quality',
    icon: HandHeart,
    tone: 'green',
    purpose: 'التطوع، الشراكات المجتمعية وبرامج التعليم المستمر',
    helps: ['فرص التطوع وتوثيق الساعات التطوعية', 'الدورات والبرامج المجتمعية', 'الشراكات مع الجهات المحلية'],
    officialNote: { text: 'صفحة خدمات المجتمع على الموقع الرسمي «تحت الإنشاء» حالياً.', source: 'community' },
    placeId: 'community',
    hours: demoHours([8, 0], [14, 30]),
    contacts: [],
    noDirectContact: NO_CONTACT,
    bookable: false,
    primary: { label: 'الفعاليات', screen: 'events', icon: 'events' },
    links: [{ label: 'الفعاليات والأنشطة', sub: 'فرص المشاركة القادمة', screen: 'events' }],
    faqs: [],
    keywords: ['خدمة المجتمع', 'تطوع', 'تعليم مستمر', 'community'],
  },
  {
    id: 'research',
    name: 'مركز البحث العلمي',
    short: 'البحث العلمي',
    nameEn: 'Scientific Research Center',
    nameOfficial: true,
    nameSource: 'header',
    parent: 'مركز — الهيكل التنظيمي للكليات',
    parentOfficial: true,
    group: 'quality',
    icon: Microscope,
    tone: 'indigo',
    purpose: 'دعم الأبحاث والنشر العلمي ومشاريع التخرج',
    helps: ['دعم المشاريع البحثية ومشاريع التخرج', 'ورش مهارات البحث والنشر', 'المؤتمرات والندوات العلمية'],
    placeId: 'research',
    hours: demoHours([8, 0], [14, 30]),
    contacts: ['research-web'],
    noDirectContact: 'موقع المركز مرتبط من القائمة الرئيسية للموقع الرسمي؛ لم نتمكن من التحقق من بيانات التواصل فيه.',
    bookable: false,
    primary: { label: 'الرابط', screen: '', href: 'https://rc.bpc.edu.sa/index.php/ar/', icon: 'web' },
    faqs: [],
    keywords: ['البحث العلمي', 'أبحاث', 'نشر', 'research'],
  },
]

export const deptById = (id?: string) => DEPARTMENTS.find((d) => d.id === id)

/* ------------------------------- Open status ------------------------------ */
const WD_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
export const minToTime = (m: number) => {
  const h = Math.floor(m / 60)
  const mm = m % 60
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`
}

export interface OpenState {
  open: boolean
  soon: boolean
  label: string
  detail: string
}
export function openState(h: Hours, now = new Date()): OpenState {
  const wd = now.getDay()
  const m = now.getHours() * 60 + now.getMinutes()
  if (h.days.includes(wd)) {
    for (const [o, c] of h.slots) {
      if (m >= o && m < c) {
        const soon = c - m <= 30
        return { open: true, soon, label: soon ? 'يغلق قريباً' : 'مفتوح الآن', detail: `يغلق ${minToTime(c)}` }
      }
    }
    const later = h.slots.find(([o]) => o > m)
    if (later) return { open: false, soon: false, label: 'مغلق الآن', detail: `يفتح ${minToTime(later[0])}` }
  }
  for (let i = 1; i <= 7; i++) {
    const d = (wd + i) % 7
    if (h.days.includes(d)) {
      const day = i === 1 ? 'غداً' : WD_AR[d]
      return { open: false, soon: false, label: 'مغلق الآن', detail: `يفتح ${day} ${minToTime(h.slots[0][0])}` }
    }
  }
  return { open: false, soon: false, label: 'مغلق', detail: '' }
}

/** Human rows for the hours table. */
export function hoursRows(h: Hours): { label: string; value: string }[] {
  const days = h.days.length === 5 && WORKWEEK.every((d) => h.days.includes(d)) ? 'الأحد – الخميس' : h.days.map((d) => WD_AR[d]).join('، ')
  const rows = h.slots.map(([o, c], i) => ({ label: h.slotLabels?.[i] ?? days, value: `${minToTime(o)} – ${minToTime(c)}` }))
  if (h.slotLabels) rows.unshift({ label: 'الأيام', value: h.official ? 'غير محددة في المصدر' : days })
  if (!h.official) rows.push({ label: 'الجمعة والسبت', value: 'مغلق' })
  return rows
}

/* ----------------------------------- FAQs --------------------------------- */
export type FaqCat = 'admission' | 'exams' | 'attendance' | 'fees' | 'eservices' | 'campus'
export const FAQ_CATS: { id: FaqCat; title: string; icon: 'student' | 'exam' | 'clock' | 'wallet' | 'laptop' | 'map' }[] = [
  { id: 'admission', title: 'القبول والتسجيل', icon: 'student' },
  { id: 'exams', title: 'الاختبارات', icon: 'exam' },
  { id: 'attendance', title: 'الحضور والغياب', icon: 'clock' },
  { id: 'fees', title: 'الرسوم والمنح', icon: 'wallet' },
  { id: 'eservices', title: 'الخدمات الإلكترونية', icon: 'laptop' },
  { id: 'campus', title: 'الحرم الجامعي', icon: 'map' },
]

/** Arabic grade symbols (الملحق رقم 1). */
const GRADE_AR: Record<string, string> = { 'A+': 'أ+', A: 'أ', 'B+': 'ب+', B: 'ب', 'C+': 'ج+', C: 'ج', 'D+': 'د+', D: 'د', F: 'هـ' }

export interface Faq {
  id: string
  cat: FaqCat
  q: string
  a: string
  bullets?: string[]
  /** cols: CSS grid-template-columns; codes: columns holding «AR · EN» grade symbols (each part bidi-isolated) */
  table?: { head: string[]; rows: string[][]; cols?: string; codes?: number[] }
  /** official source; absent → demo/concept */
  source?: SourceKey
  ref?: string
  link?: DeptLink
  keywords?: string[]
}

export const FAQS: Faq[] = [
  /* ------------------------- القبول والتسجيل ------------------------- */
  {
    id: 'adm-apply',
    cat: 'admission',
    q: 'كيف أتقدم بطلب القبول في الكليات؟',
    a: 'يُعبّأ طلب القبول المبدئي إلكترونياً، ثم تصلك رسالة قبول مبدئي للحضور وإحضار أصول الشهادات والمستندات المطلوبة ومراجعة إدارة القبول لإكمال الإجراءات وسداد رسوم القبول.',
    source: 'admForm',
    link: { label: 'إدارة القبول والمنح', screen: 'department', params: { id: 'admissions' } },
    keywords: ['تقديم', 'قبول', 'مستجد', 'استمارة'],
  },
  {
    id: 'adm-fee',
    cat: 'admission',
    q: 'كم رسوم التسجيل عند القبول؟',
    a: 'يسدد الطالب 2,500 ريال عند التسجيل، وتُحسب ضمن رسوم الفصل الدراسي الأول، ثم يُسدَّد باقي المبلغ على أقساط. يُسلَّم إيصال السداد مع ملف القبول.',
    source: 'majors',
    link: { label: 'الرسوم الدراسية', screen: 'finance' },
    keywords: ['رسوم القبول', '2500', 'تسجيل'],
  },
  {
    id: 'adm-programs',
    cat: 'admission',
    q: 'ما الكليات والتخصصات المتاحة؟',
    a: 'تقدم الكليات برامج البكالوريوس في أربع كليات: الهندسة وتقنية المعلومات، الصيدلة وطب الأسنان، العلوم الطبية التطبيقية، والعلوم الإدارية والإنسانية.',
    source: 'colleges',
    link: { label: 'الكليات والبرامج', screen: 'programs' },
    keywords: ['تخصصات', 'برامج', 'كليات', 'بكالوريوس'],
  },
  {
    id: 'reg-adddrop',
    cat: 'admission',
    q: 'متى آخر موعد للحذف والإضافة؟',
    a: 'يُحدَّد في التقويم الأكاديمي المعتمد لكل فصل، ويكون عادةً في نهاية الأسبوع الثاني من بدء الدراسة. في تقويم العام 1447/1448هـ:',
    bullets: ['الفصل الأول: الخميس 12/03/1447هـ (4 سبتمبر 2025)', 'الفصل الثاني: الخميس 10/08/1447هـ (29 يناير 2026)', 'الفصل الصيفي: الخميس 17/01/1448هـ (2 يوليو 2026)'],
    source: 'calendar',
    link: { label: 'التقويم الأكاديمي', screen: 'calendar' },
    keywords: ['حذف', 'إضافة', 'تسجيل مقررات', 'موعد'],
  },
  {
    id: 'reg-postpone',
    cat: 'admission',
    q: 'هل يمكنني تأجيل الدراسة؟',
    a: 'نعم. يجوز للطالب التقدم لعميد الكلية بطلب تأجيل الدراسة قبل نهاية الأسبوع الأول من بدء الدراسة، على ألا تتجاوز مدة التأجيل ثلاثة فصول دراسية كحد أقصى طيلة بقائه في الكلية.',
    bullets: ['لا تُحتسب مدة التأجيل ضمن المدة اللازمة للتخرج.', 'يلزم الطالب التسجيل بعد انتهاء مدة التأجيل، وإلا اعتُبر منقطعاً عن الدراسة.'],
    source: 'bylaws',
    ref: 'القاعدة التنفيذية للمادة الثامنة عشرة',
    link: { label: 'شؤون الطلاب والخريجين', screen: 'department', params: { id: 'student-affairs' } },
    keywords: ['تأجيل', 'انقطاع', 'إيقاف', 'تأجيل الدراسة'],
  },
  {
    id: 'reg-apology',
    cat: 'admission',
    q: 'كيف أعتذر عن مقرر أو عن فصل دراسي؟',
    a: 'يُرصد للطالب تقدير «ع» (W) في المقرر أو المقررات المعتذر عنها، ويُقدَّم الطلب قبل بداية الاختبارات النهائية بأربعة أسابيع على الأقل (وبأسبوعين في الفصل الصيفي)، وضمن الموعد المحدد في التقويم الأكاديمي.',
    bullets: [
      'الاعتذار عن مقرر: مقرران في الفصل كحد أقصى، ولا يزيد المجموع عن 6 مقررات طيلة الدراسة، ولا يجوز الاعتذار عن المقرر نفسه أكثر من مرة، ويبت العميد في الطلب خلال ثلاثة أيام عمل.',
      'لا تقل الساعات المسجلة بعد الاعتذار عن مقرر عن 12 ساعة.',
      'الاعتذار عن الفصل: لا يتجاوز ثلاث مرات طيلة الدراسة (ويُحتسب الاعتذار عن الفصل الصيفي نصف اعتذار)، ويُحتسب الفصل من مدة الدراسة.',
    ],
    source: 'bylaws',
    ref: 'القاعدتان التنفيذيتان للمادتين السادسة عشرة والسابعة عشرة',
    link: { label: 'التقويم الأكاديمي', screen: 'calendar' },
    keywords: ['اعتذار', 'انسحاب', 'W', 'ع', 'حذف مقرر'],
  },

  /* ----------------------------- الاختبارات ----------------------------- */
  {
    id: 'exam-late',
    cat: 'exams',
    q: 'هل يمكنني دخول الاختبار النهائي إذا تأخرت؟',
    a: EXAM_ENTRY_RULE,
    source: 'bylaws',
    ref: 'القاعدة التنفيذية للمادة الثلاثين — البند 4',
    link: { label: 'اختباراتي', screen: 'exams', tab: 'exams' },
    keywords: ['تأخير', 'تأخر', 'متأخر', 'دخول الاختبار', 'خروج', 'أول طالب'],
  },
  {
    id: 'exam-absent',
    cat: 'exams',
    q: 'ماذا يحدث إذا غبت عن الاختبار النهائي؟',
    a: 'الطالب الغائب عن الاختبار النهائي تكون درجته صفراً في اختبار المقرر الذي يغيب عنه، ويُحسب تقديره في المقرر على أساس درجات الأعمال الفصلية التي حصل عليها.',
    bullets: [
      'إذا تعذّر عليه أداء الاختبار لعذر قهري، يجوز له التقدم لمجلس الكلية بطلب اختبار بديل خلال مدة لا تتجاوز أسبوعين من تاريخ عقد الاختبار النهائي للمقرر.',
      'يُعقد الاختبار البديل خلال مدة لا تتجاوز نهاية الفصل الدراسي التالي، وإذا لم يؤدِّه الطالب يُرصد له تقدير راسب «هـ» (F).',
    ],
    source: 'bylaws',
    ref: 'المادة الحادية والثلاثون · القاعدة التنفيذية للمادة الثانية والثلاثين',
    link: { label: 'وحدة الاختبارات', screen: 'department', params: { id: 'exams-unit' } },
    keywords: ['غياب', 'عذر', 'اختبار بديل', 'عذر قهري'],
  },
  {
    id: 'exam-recorrect',
    cat: 'exams',
    q: 'هل يمكن إعادة تصحيح ورقة الاختبار؟',
    a: 'نعم. يحق للطالب أن يتقدم بطلب إعادة تصحيح أوراق إجابته خلال خمسة عشر يوماً من تاريخ إعلان نتيجة الاختبار النهائي، ويُقدَّم الطلب لعميد الكلية.',
    bullets: [
      'تنظر في الطلب لجنة من ثلاثة أعضاء من هيئة التدريس المختصين ليس من بينهم أستاذ المقرر، خلال مدة أقصاها عشرة أيام عمل، ويُبلَّغ الطالب بالنتيجة خلال عشرة أيام عمل.',
      'لا يُقبل الطلب إذا سبق للطالب تقديم ثلاثة طلبات رُفضت أو حُفظت.',
      'رسوم إعادة التصحيح غير منشورة في القواعد الحالية.',
    ],
    source: 'bylaws',
    ref: 'المادة السادسة والثلاثون وقاعدتها التنفيذية',
    link: { label: 'وحدة الاختبارات', screen: 'department', params: { id: 'exams-unit' } },
    keywords: ['إعادة تصحيح', 'تظلم', 'درجة', 'اعتراض'],
  },
  {
    id: 'exam-grades',
    cat: 'exams',
    q: 'كيف تُحسب التقديرات والمعدل؟',
    a: 'تُحسب التقديرات من 5.00 وفق الجدول التالي. المعدل هو مجموع النقاط (الوحدات × وزن التقدير) مقسوماً على مجموع الوحدات الدراسية.',
    table: {
      head: ['الدرجة', 'التقدير', 'الرمز', 'الوزن'],
      cols: '1.35fr 1.25fr 0.85fr 0.6fr',
      codes: [2],
      rows: [
        ...Object.entries(GRADE_SCALE).map(([code, g]) => [g.range, g.ar, `${GRADE_AR[code] ?? ''} · ${code}`, g.points.toFixed(2)]),
        ['—', 'محروم', 'ح · DN', '1.00'],
      ],
    },
    source: 'bylaws',
    ref: 'الملحق رقم (1)',
    link: { label: 'السجل الأكاديمي', screen: 'academic' },
    keywords: ['معدل', 'تقدير', 'GPA', 'درجات', 'راسب', 'F', 'هـ'],
  },
  {
    id: 'exam-where',
    cat: 'exams',
    q: 'كيف أعرف موعد ومكان اختباري ورقم مقعدي؟',
    a: 'تعرض شاشة «الاختبارات» في التطبيق موعد كل اختبار وقاعته ورقم مقعدك، مع زر الاتجاهات للوصول إلى القاعة.',
    link: { label: 'اختباراتي', screen: 'exams', tab: 'exams' },
    keywords: ['مقعد', 'قاعة الاختبار', 'جدول الاختبارات'],
  },

  /* --------------------------- الحضور والغياب --------------------------- */
  {
    id: 'att-limit',
    cat: 'attendance',
    q: 'ما الحد الأدنى للحضور؟ ومتى أُحرم من الاختبار؟',
    a: 'يُحرم الطالب من دخول الاختبار النهائي إذا قلّت نسبة حضوره عن 75% من غير عذر من إجمالي ساعات الاتصال لجميع أنشطة المقرر، ويُعد راسباً في المقرر ويُرصد له تقدير «ح» (DN).',
    source: 'bylaws',
    ref: 'القاعدة التنفيذية للمادة الرابعة عشرة',
    link: { label: 'سجل الحضور', screen: 'attendance' },
    keywords: ['غياب', 'حرمان', '25%', '75%', 'نسبة الحضور', 'محروم'],
  },
  {
    id: 'att-excuse',
    cat: 'attendance',
    q: 'هل يمكن رفع الحرمان بعذر مقبول؟',
    a: 'يجوز لمجلس الكلية التي تقدم المقرر أو من يفوضه رفع الحرمان والسماح للطالب بدخول الاختبار النهائي، بشرط أن يقدم عذراً يقبله مجلس الكلية، على ألا تقل نسبة حضوره عن 50%.',
    bullets: ['ولرئيس مجلس الأمناء في حالة الضرورة القصوى الاستثناء من ذلك بعد توصية مجلس الكلية، على ألا تقل نسبة الحضور عن 40%.'],
    source: 'bylaws',
    ref: 'القاعدة التنفيذية للمادة الخامسة عشرة',
    keywords: ['عذر', 'رفع الحرمان', '50%', '40%'],
  },
  {
    id: 'att-lecture',
    cat: 'attendance',
    q: 'ما مدة المحاضرة المعتمدة؟',
    a: 'الوحدة الدراسية هي المحاضرة النظرية الأسبوعية (أو الدرس السريري أو درس التمارين) التي لا تقل مدتها عن خمسين دقيقة، أو الدرس العملي الذي لا تقل مدته عن مئة دقيقة، أو الدرس الميداني المحدد في الخطة الدراسية.',
    source: 'bylaws',
    ref: 'المادة الأولى — التعريفات',
    link: { label: 'جدولي الدراسي', screen: 'schedule' },
    keywords: ['ساعة معتمدة', 'وحدة دراسية', 'مدة المحاضرة', 'خمسين دقيقة'],
  },

  /* ---------------------------- الرسوم والمنح ---------------------------- */
  {
    id: 'fee-semester',
    cat: 'fees',
    q: 'كم الرسوم الدراسية للفصل؟',
    a: 'الرسوم الفصلية قبل المنحة 30,000 ريال للبرامج الطبية والهندسية و20,000 ريال لبرامج العلوم الإدارية والإنسانية، وتقدم الكليات منحة جزئية. الرسوم بعد المنحة للعام 1448هـ:',
    table: {
      head: ['البرامج', 'بعد المنحة', 'المنحة'],
      rows: [
        ['الهندسة وتقنية المعلومات', '12,500', '58.3%'],
        ['العلوم الطبية التطبيقية', '15,000', '50%'],
        ['علوم صيدلية · دكتور صيدلي', '18,000', '40%'],
        ['طب وجراحة الأسنان', '19,000', '36.6%'],
        ['مساعد طبيب أسنان', '15,000', '50%'],
        ['العلوم الإدارية والإنسانية', '10,000', '50%'],
      ],
    },
    source: 'majors',
    link: { label: 'رسومي الدراسية', screen: 'finance' },
    keywords: ['رسوم', 'كم', 'فصل', 'تكلفة', '12500'],
  },
  {
    id: 'fee-grant',
    cat: 'fees',
    q: 'هل تستمر المنحة الجزئية طوال الدراسة؟',
    a: 'يستمر الدعم المقدم من الكلية للطالب طوال فترة دراسته بشرط انتظامه في السداد، ويتوقف الدعم في حالة عدم الانتظام أو حصول الطالب على منحة من خارج الكليات.',
    source: 'majors',
    keywords: ['منحة', 'دعم', 'خصم'],
  },
  {
    id: 'fee-deadline',
    cat: 'fees',
    q: 'متى يجب سداد كامل رسوم الفصل؟',
    a: 'يُسدَّد باقي المبلغ على أقساط، بشرط سداد كامل رسوم الفصل قبل تنزيل جدول الفصل التالي. لم تنشر الكليات عدد الأقساط أو تواريخ استحقاقها.',
    source: 'majors',
    link: { label: 'رسومي الدراسية', screen: 'finance' },
    keywords: ['أقساط', 'موعد السداد', 'جدول الفصل التالي'],
  },
  {
    id: 'fee-where',
    cat: 'fees',
    q: 'أين أسدد الرسوم؟',
    a: 'القناة الوحيدة المذكورة رسمياً هي «الصندوق» في الكليات، مع الاحتفاظ بإيصال السداد. لم تُنشر بيانات حساب بنكي أو رقم مفوتر رسمي حتى الآن.',
    source: 'majors',
    link: { label: 'طريقة السداد', screen: 'payment' },
    keywords: ['سداد', 'دفع', 'الصندوق', 'ايبان', 'تحويل بنكي'],
  },
  {
    id: 'fee-internal',
    cat: 'fees',
    q: 'ما شروط المنحة الداخلية للمستجدين؟',
    a: 'تنشر صفحة قسم العلاج الطبيعي شروط التقدم لبرنامج المنحة الداخلية للطلاب المستجدين خريجي الثانوية العامة:',
    bullets: ['أن يكون سعودي الجنسية', 'ألا يقل معدل الثانوية العامة عن 80%', 'ألا يقل اختبار القدرات عن 65% والتحصيلي عن 60%'],
    source: 'pt',
    keywords: ['منحة داخلية', 'شروط', 'قدرات', 'تحصيلي'],
  },

  /* -------------------------- الخدمات الإلكترونية -------------------------- */
  {
    id: 'svc-sis',
    cat: 'eservices',
    q: 'ما رابط نظام معلومات الطلاب (SIS)؟',
    a: 'بوابة الخدمات الإلكترونية للكليات هي sis.bpc.edu.sa. تتيح للزوار: المقررات المطروحة، الخطط الدراسية، دليل أعضاء هيئة التدريس، طلب زيارة، التحقق من وثائق الخريجين، وبوابة القبول.',
    source: 'header',
    link: { label: 'دليل التواصل', screen: 'directory', params: { focus: 'sis-portal' } },
    keywords: ['sis', 'بوابة', 'نظام الطلاب', 'تسجيل الدخول'],
  },
  {
    id: 'svc-bb',
    cat: 'eservices',
    q: 'كيف أدخل إلى منصة Blackboard؟',
    a: 'منصة التعلم المعتمدة في الكليات هي Blackboard على الرابط buraydah.blackboard.com. للمساعدة في المقررات الإلكترونية تواصل مع إدارة التعليم الإلكتروني.',
    source: 'header',
    link: { label: 'إدارة التعليم الإلكتروني', screen: 'department', params: { id: 'elearning' } },
    keywords: ['بلاك بورد', 'blackboard', 'منصة', 'محاضرات'],
  },
  {
    id: 'svc-password',
    cat: 'eservices',
    q: 'نسيت كلمة مرور حسابي الجامعي، ماذا أفعل؟',
    a: 'احجز موعداً مع الدعم الفني أو ارفع بلاغاً تقنياً من التطبيق، وأحضر بطاقتك الجامعية عند زيارة المكتب للتحقق من هويتك.',
    link: { label: 'الدعم الفني', screen: 'department', params: { id: 'it-support' } },
    keywords: ['كلمة المرور', 'باسورد', 'نسيت', 'حساب'],
  },
  {
    id: 'svc-letter',
    cat: 'eservices',
    q: 'كيف أطلب خطاب تعريف؟',
    a: 'يتصور التطبيق طلب خطاب التعريف رقمياً: اختر الجهة واللغة وطريقة الاستلام، وتابع حالة الطلب برقم مرجعي. هذه خدمة تصورية تحتاج إلى اعتماد شؤون الطلاب.',
    link: { label: 'طلب خطاب تعريف', screen: 'svcLetter', sheet: true },
    keywords: ['خطاب', 'تعريف', 'إفادة', 'لمن يهمه الأمر'],
  },

  /* ---------------------------- الحرم الجامعي ---------------------------- */
  {
    id: 'campus-where',
    cat: 'campus',
    q: 'أين تقع كليات بريدة الأهلية؟',
    a: 'على طريق الملك عبدالعزيز في حي الشقة ببريدة (King Abdul Aziz Road, Al Shiqah)، في مدينة جامعية شرق جامعة القصيم بمساحة تصل إلى 250 ألف متر مربع.',
    source: 'contact',
    link: { label: 'خريطة الحرم', screen: 'map', tab: 'map' },
    keywords: ['موقع', 'عنوان', 'وين', 'لوكيشن', 'الشقة'],
  },
  {
    id: 'campus-buildings',
    cat: 'campus',
    q: 'كم عدد مباني الكليات؟',
    a: 'مباني الكليات 8 مبانٍ رئيسية، إضافة إلى مبنى خاص للمعامل والمختبرات وعيادات الأسنان.',
    bullets: ['تطابق أرقام المباني 1 (الإدارة) و2 (الهندسة وتقنية المعلومات) و3 (الصيدلة وطب الأسنان) لوحاتِ المباني في الصور الرسمية.', 'بقية أرقام المباني والمخططات الداخلية وأرقام القاعات في التطبيق تصوّرية.'],
    source: 'creation',
    link: { label: 'خريطة الحرم', screen: 'map', tab: 'map' },
    keywords: ['مباني', 'مبنى', 'عدد'],
  },
  {
    id: 'campus-library',
    cat: 'campus',
    q: 'ما أوقات عمل المكتبة المركزية؟',
    a: 'الدوام الصباحي من 8:00 صباحاً حتى 2:45 مساءً، والدوام المسائي من 5:00 حتى 8:00 مساءً. لم تحدد الصفحة أيام الأسبوع.',
    source: 'library',
    link: { label: 'المكتبة المركزية', screen: 'department', params: { id: 'library' } },
    keywords: ['المكتبة', 'دوام', 'أوقات'],
  },
  {
    id: 'campus-room',
    cat: 'campus',
    q: 'كيف أصل إلى قاعة محاضرتي؟',
    a: 'اكتب رقم القاعة في البحث (مثل 2111) أو افتحها من جدولك، ثم اضغط «الاتجاهات». رقم القاعة يدل على موقعها: المبنى 2، الدور الأول، القاعة 11.',
    link: { label: 'القاعة 2111', screen: 'room', tab: 'map', params: { code: '2111' } },
    keywords: ['قاعة', 'وين', 'اتجاهات', 'رقم القاعة'],
  },
  {
    id: 'campus-lost',
    cat: 'campus',
    q: 'فقدت غرضاً داخل الحرم، أين أجده؟',
    a: 'راجع شاشة المفقودات والمعثورات في التطبيق، أو مكتب المفقودات في المبنى الرئيسي للإدارة. يُفضَّل الإبلاغ مبكراً مع وصف دقيق للغرض ومكان فقدانه.',
    link: { label: 'المفقودات والمعثورات', screen: 'lostFound' },
    keywords: ['مفقودات', 'ضايع', 'فقدت', 'lost'],
  },
]
export const faqById = (id?: string) => FAQS.find((f) => f.id === id)

/* -------------------------------- Feedback -------------------------------- */
export type FbType = 'complaint' | 'suggestion' | 'rating' | 'issue'
export type TicketStatus = 'received' | 'review' | 'resolved'

export interface Ticket {
  id: string // reference number
  type: FbType
  title: string
  body?: string
  deptId?: string
  room?: string
  category?: string
  rating?: number
  anonymous?: boolean
  photo?: boolean
  createdAt: number
  /** explicit status (seeds); new tickets derive status from elapsed time */
  status?: TicketStatus
  updates?: { at: number; text: string }[]
  demo?: boolean
}

const DAY = 86400000
/** Seeded history so «بلاغاتي» is never empty in a demo (illustrative). */
export function seedTickets(now = Date.now()): Ticket[] {
  return [
    {
      id: 'ISS-2611-0417',
      type: 'issue',
      title: 'تعطل جهاز العرض في القاعة 2108',
      body: 'جهاز العرض لا يعمل منذ بداية المحاضرة الأولى.',
      category: 'av',
      room: '2108',
      createdAt: now - 4 * DAY - 3 * 3600000,
      status: 'resolved',
      updates: [
        { at: now - 4 * DAY - 2 * 3600000, text: 'أُحيل البلاغ إلى المعامل والتجهيزات' },
        { at: now - 3 * DAY, text: 'تم استبدال كابل العرض وتجربة الجهاز' },
      ],
      demo: true,
    },
    {
      id: 'SUG-2611-0233',
      type: 'suggestion',
      title: 'زيادة نقاط الشحن في منطقة المذاكرة بالمبنى 2',
      body: 'أغلب المقاعد في منطقة الجلوس بالدور الأول بعيدة عن مقابس الكهرباء.',
      createdAt: now - 9 * DAY,
      status: 'review',
      updates: [{ at: now - 8 * DAY, text: 'أُحيل المقترح إلى إدارة التشغيل والصيانة' }],
      demo: true,
    },
  ]
}

export function ticketStatus(t: Ticket, now = Date.now()): TicketStatus {
  if (t.status) return t.status
  return now - t.createdAt > 60000 ? 'review' : 'received'
}

export function makeRef(prefix: string) {
  const d = new Date()
  const yy = String(d.getFullYear()).slice(2)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  return `${prefix}-${yy}${mm}-${String(Math.floor(1000 + Math.random() * 9000))}`
}

/* ------------------------------ Flags (keys) ------------------------------ */
export const FLAG = {
  bookings: 'services.bookings',
  tickets: 'services.tickets',
  letters: 'services.letters',
  inquiries: 'services.inquiries',
} as const

export interface Booking {
  id: string
  deptId: string
  at: number // ms epoch
  reason: string
  mode: 'inperson' | 'remote'
  createdAt: number
}
export interface LetterRequest {
  id: string
  to: string
  lang: 'ar' | 'en'
  delivery: 'pdf' | 'pickup'
  createdAt: number
}
