/* ============================================================================
   ASSISTANT KNOWLEDGE BASE — OFFICIAL FACTS
   ---------------------------------------------------------------------------
   Every value in this file is copied from the verified research notes
   (scratchpad/research/programs.md, contacts.md, finance.md, calendar_rules.md),
   which quote pages and PDFs on www.bpc.edu.sa / sis.bpc.edu.sa.
   Nothing here is invented. Where a fact is NOT published, the assistant says so.
   ========================================================================== */

export interface OfficialSource {
  title: string
  url: string
}

export const SRC = {
  majors: { title: 'التخصصات المتاحة والرسوم الدراسية والمنح الجزئية — العام 1448هـ', url: 'https://www.bpc.edu.sa/images/academia/centers/admission/admission_department/2-AvailablemajorsLatest_ar.pdf' },
  contact: { title: 'اتصل بنا — كليات بريدة الأهلية', url: 'https://www.bpc.edu.sa/ar/contact_arabic/contact_coll_college' },
  sis: { title: 'بوابة الخدمات الإلكترونية (SIS)', url: 'https://sis.bpc.edu.sa/ereg/public/login.xhtml' },
  admission: { title: 'إدارة القبول والمنح', url: 'https://www.bpc.edu.sa/ar/centers_arabic/admission_grants_ar' },
  eduAffairs: { title: 'الشؤون التعليمية', url: 'https://www.bpc.edu.sa/ar/centers_arabic/edu_affairs_ar' },
  library: { title: 'المكتبة المركزية', url: 'https://www.bpc.edu.sa/ar/centers_arabic/centers_library_ar' },
  elearning: { title: 'التعلم الإلكتروني', url: 'https://www.bpc.edu.sa/ar/centers_arabic/e-learning_ar' },
  calendar: { title: 'التقويم الأكاديمي 1447/1448هـ', url: 'https://www.bpc.edu.sa/images/academia/centers/admission/admission_department/4-AcademicCalendar_ar.pdf' },
  bylaws: { title: 'القواعد التنفيذية للائحة الدراسة والاختبارات', url: 'https://www.bpc.edu.sa/images/academia/centers/admission/admission_department/7-StudyExaminationBylaws_ar.pdf' },
  conduct: { title: 'قواعد السلوك والانضباط الطلابي', url: 'https://www.bpc.edu.sa/pdf_docs/arts/rules_of_conduct.pdf' },
  cePlan: { title: 'منهج برنامج هندسة الحاسب (162 ساعة)', url: 'https://www.bpc.edu.sa/pdf_docs/eit/eit_program_curriculum.pdf' },
  colleges: { title: 'كليات بريدة الأهلية — الكليات', url: 'https://www.bpc.edu.sa/ar/colleges_arabic' },
  cyber: { title: 'برنامج الأمن السيبراني — كلية الهندسة وتقنية المعلومات', url: 'https://www.bpc.edu.sa/ar/colleges_arabic/eitcollege_arabic/eit_ar_csec' },
  creation: { title: 'النشأة — مباني الكليات', url: 'https://www.bpc.edu.sa/ar/about_arabic/creation_arabic' },
} satisfies Record<string, OfficialSource>

/* ------------------------------ Programs 1448 ----------------------------- */
export type CollegeId = 'eit' | 'pd' | 'ams' | 'arts'

export interface OfficialProgram {
  name: string
  nameEn: string
  years: string
  gender: string
  /** minimum admission (high school % / achievement / aptitude). null = not required */
  min?: { hs: string; tahsili: string | null; qudrat: string }
  note?: string
  /** the only accreditation-type statement published (NCA alignment — research/programs.md A1) */
  alignment?: string
}

export interface OfficialCollege {
  id: CollegeId
  /** building number on the campus map */
  building: number
  /** true only where the number is confirmed by the official building signage (1, 2, 3 — research/campus.md).
   *  AMS is «مبنى رقم 4» on its college page but 5 on its department pages and façade sign (conflict);
   *  everything from 4 up is shown as conceptual. */
  buildingOfficial: boolean
  buildingNote?: string
  buildingId: string
  page: string
  name: string
  nameEn: string
  programs: OfficialProgram[]
  fees: { semester: number; grant: number; after: number; pct: string }[]
  feeLabels?: string[]
  qualification: string
}

const T = (hs: string, tahsili: string | null, qudrat: string) => ({ hs, tahsili, qudrat })

export const COLLEGES: OfficialCollege[] = [
  {
    id: 'eit',
    building: 2,
    buildingOfficial: true,
    buildingId: 'b2',
    page: 'https://www.bpc.edu.sa/ar/colleges_arabic/eitcollege_arabic',
    name: 'كلية الهندسة وتقنية المعلومات',
    nameEn: 'College of Engineering and Information Technology',
    qualification: 'ثانوية عامة [علمي / عام / مسار علوم الحاسب والهندسة] أو دبلوم في نفس المجال بشرط ألا تكون الثانوية شرعي',
    programs: [
      { name: 'هندسة الحاسب', nameEn: 'Computer Engineering', years: '5', gender: 'بنين / بنات', min: T('70%', '50%', '50%') },
      { name: 'الأمن السيبراني', nameEn: 'Cybersecurity', years: '4', gender: 'بنين / بنات', min: T('70%', '50%', '50%'), alignment: 'منحت الهيئة الوطنية للأمن السيبراني البرنامج التوافق الكامل مع الإطار السعودي للتعليم العالي في مجال الأمن السيبراني لمدة خمس سنوات تبدأ من 3/11/2024.' },
      { name: 'الهندسة المعمارية', nameEn: 'Architecture', years: '5', gender: 'بنين / بنات', min: T('70%', '50%', '50%') },
      { name: 'الهندسة الكهربائية — هندسة القوى الكهربائية', nameEn: 'Electrical Power Engineering', years: '5', gender: 'بنين فقط', min: T('70%', '50%', '50%') },
      { name: 'الهندسة الكهربائية — الاتصالات والإلكترونيات', nameEn: 'Communications & Electronics', years: '5', gender: 'بنات فقط', min: T('70%', '50%', '50%') },
      { name: 'هندسة الوقاية والحماية من الحريق', nameEn: 'Fire Protection and Safety Engineering', years: '5', gender: 'بنين فقط', min: T('70%', '50%', '50%') },
    ],
    fees: [{ semester: 30000, grant: 17500, after: 12500, pct: '58.3%' }],
  },
  {
    id: 'pd',
    building: 3,
    buildingOfficial: true,
    buildingId: 'b3',
    page: 'https://www.bpc.edu.sa/ar/colleges_arabic/pdcollege_arabic',
    name: 'كلية الصيدلة وطب الأسنان',
    nameEn: 'College of Dentistry and Pharmacy',
    qualification: 'ثانوية عامة [علمي / عام / مسار الصحة والحياة] أو دبلوم في نفس التخصص (طب الأسنان: علوم طبيعية / مسار الصحة والحياة)',
    programs: [
      { name: 'طب وجراحة الأسنان', nameEn: 'Dentistry and Surgery', years: '7', gender: 'بنين / بنات', note: 'نسبة موزونة لا تقل عن 70% (30% ثانوية، 40% تحصيلي، 30% قدرات) وألا يقل التحصيلي عن 60%' },
      { name: 'دكتور صيدلي', nameEn: 'Pharm.D.', years: '6', gender: 'بنين / بنات', min: T('80%', '55%', '55%') },
      { name: 'العلوم الصيدلية', nameEn: 'Pharmaceutical Sciences', years: '5', gender: 'بنين / بنات', min: T('75%', '55%', '55%') },
      { name: 'مساعد طبيب أسنان', nameEn: 'Dental Assistant', years: '5', gender: 'بنين / بنات', min: T('70%', '50%', '50%') },
    ],
    fees: [
      { semester: 30000, grant: 11000, after: 19000, pct: '36.6%' },
      { semester: 30000, grant: 12000, after: 18000, pct: '40%' },
      { semester: 30000, grant: 15000, after: 15000, pct: '50%' },
    ],
    feeLabels: ['طب وجراحة الأسنان', 'دكتور صيدلي · العلوم الصيدلية', 'مساعد طبيب أسنان'],
  },
  {
    id: 'ams',
    building: 4,
    buildingOfficial: false,
    buildingNote: 'غير مؤكد رسمياً: صفحة الكلية تذكر «مبنى رقم 4»، بينما تذكر صفحات الأقسام ولوحة المبنى الرقم 5.',
    buildingId: 'b4',
    page: 'https://www.bpc.edu.sa/ar/colleges_arabic/ams_college_arabic',
    name: 'كلية العلوم الطبية التطبيقية',
    nameEn: 'College of Applied Medical Sciences',
    qualification: 'ثانوية عامة [علمي / عام / مسار الصحة والحياة] أو دبلوم في نفس التخصص',
    programs: [
      { name: 'التمريض', nameEn: 'Nursing', years: '5', gender: 'بنين / بنات', min: T('70%', '50%', '50%') },
      { name: 'العلاج الطبيعي', nameEn: 'Physical Therapy', years: '5', gender: 'بنين / بنات', min: T('70%', '50%', '50%') },
      { name: 'إدارة المعلومات الصحية (السجلات الطبية)', nameEn: 'Health Information Management', years: '4.5', gender: 'بنين / بنات', min: T('70%', '50%', '50%') },
    ],
    fees: [{ semester: 30000, grant: 15000, after: 15000, pct: '50%' }],
  },
  {
    id: 'arts',
    building: 5,
    buildingOfficial: false,
    buildingId: 'b5',
    page: 'https://www.bpc.edu.sa/ar/colleges_arabic/arts_ar_college',
    name: 'كلية العلوم الإدارية والإنسانية',
    nameEn: 'College of Administrative and Human Sciences',
    qualification: 'ثانوية عامة [علمي / أدبي / شرعي / عام / مسار إدارة الأعمال] أو دبلوم في نفس المجال',
    programs: [
      { name: 'إدارة الأعمال', nameEn: 'Business Administration', years: '4', gender: 'بنين / بنات', min: T('65%', null, '45%') },
      { name: 'المحاسبة', nameEn: 'Accounting', years: '4', gender: 'بنين / بنات', min: T('65%', null, '45%') },
      { name: 'إدارة الموارد البشرية', nameEn: 'Human Resource Management', years: '4', gender: 'بنين / بنات', min: T('65%', null, '45%') },
      { name: 'الحقوق', nameEn: 'Law', years: '4', gender: 'بنين / بنات', min: T('65%', null, '45%') },
    ],
    fees: [{ semester: 20000, grant: 10000, after: 10000, pct: '50%' }],
  },
]
export const collegeById = (id: CollegeId) => COLLEGES.find((c) => c.id === id)!

export const ADMISSION_NOTE = 'الشروط أعلاه هي الحد الأدنى للقبول المبدئي علماً بأن القبول النهائي يتم بالمفاضلة وفقاً لعدد المقاعد المتاحة وحسب الأعلى معدل.'

/* ---------------------------------- Fees ---------------------------------- */
export const FEES = {
  registrationPayment: 2500,
  rules: [
    'يسدد الطالب 2,500 ريال عند التسجيل وتُحسب كدفعة من الرسوم.',
    'يُسدَّد باقي المبلغ على أقساط.',
    'يجب سداد كامل رسوم الفصل قبل تنزيل جدول الفصل التالي.',
  ],
  grantRule: 'يستمر الدعم المقدم من الكلية للطالب طوال فترة دراسته بشرط انتظامه في السداد، ويتوقف الدعم في حالة عدم الانتظام أو حصول الطالب على منحة من خارج الكليات.',
  cashier: 'السداد في «الصندوق» بالكليات، مع الاحتفاظ بإيصال السداد.',
  bankPlaceholder: 'بانتظار اعتماد البيانات الرسمية',
}

/* -------------------------------- Contacts -------------------------------- */
export interface OfficialContact {
  kind: 'phone' | 'email' | 'whatsapp' | 'web'
  label: string
  value: string
  source: OfficialSource
}

export const CONTACTS = {
  main: { kind: 'phone', label: 'هاتف الكليات', value: '016 380 0085', source: SRC.contact },
  email: { kind: 'email', label: 'البريد الرسمي', value: 'info@bpc.edu.sa', source: SRC.contact },
  whatsapp: { kind: 'whatsapp', label: 'واتساب', value: '053 783 6666', source: SRC.sis },
  admissionsManager: { kind: 'phone', label: 'مدير القبول والتسجيل', value: '+966 59 259 7417', source: SRC.contact },
  admissionsEmail: { kind: 'email', label: 'إدارة القبول والمنح', value: 'adm.grants@bpc.edu.sa', source: SRC.admission },
  // published in the old form «063803334 تحويلة: 105 / 601» — shown in the Directory's normalised format
  eduAffairs: { kind: 'phone', label: 'الشؤون التعليمية · تحويلة 105', value: '016 380 3334', source: SRC.eduAffairs },
  library: { kind: 'phone', label: 'المكتبة المركزية · تحويلة 601', value: '016 380 3334', source: SRC.library },
  blackboard: { kind: 'web', label: 'منصة Blackboard', value: 'buraydah.blackboard.com', source: SRC.elearning },
  sis: { kind: 'web', label: 'بوابة الخدمات الإلكترونية', value: 'sis.bpc.edu.sa', source: SRC.sis },
} satisfies Record<string, OfficialContact>

/** Official channels per department (assistant/services department ids). Missing = not published. */
export const DEPT_CONTACTS: Record<string, OfficialContact[]> = {
  admissions: [CONTACTS.admissionsEmail, CONTACTS.admissionsManager],
  registration: [CONTACTS.eduAffairs, CONTACTS.admissionsManager],
  library: [CONTACTS.library],
  elearning: [CONTACTS.blackboard],
}

export const LIBRARY_HOURS = { morning: '8:00 ص – 2:45 م', evening: '5:00 م – 8:00 م' }

/* --------------------------- Calendar & regulations ----------------------- */
export const CALENDAR = {
  /** the only official date for 2026/2027 in the last published calendar */
  yearStart: { label: 'بداية الدراسة للعام الجامعي', hijri: '1448/03/10 هـ', greg: 'الأحد 23 أغسطس 2026' },
  published: 'التقويم الأكاديمي للعام الجامعي 1447/1448هـ (2025/2026م)',
  /** last published calendar — for reference only */
  previous: [
    { label: 'بداية الدراسة — الفصل الأول', hijri: '1447/03/01', greg: '2025/08/24' },
    { label: 'آخر موعد للحذف والإضافة — الفصل الأول', hijri: '1447/03/12', greg: '2025/09/04' },
    { label: 'بداية الدراسة — الفصل الثاني', hijri: '1447/07/29', greg: '2026/01/18' },
    { label: 'آخر موعد للحذف والإضافة — الفصل الثاني', hijri: '1447/08/10', greg: '2026/01/29' },
    { label: 'الفصل الصيفي: بداية الدراسة والتسجيل والحذف والإضافة', hijri: '1448/01/13', greg: '2026/06/28' },
  ],
  /** «موعد إعلان نتائج الاختبارات» in the last published calendar — for reference only */
  previousResults: [
    { label: 'إعلان نتائج الفصل الأول', hijri: '1447/07/22', greg: '2026/01/11' },
    { label: 'إعلان نتائج الفصل الثاني', hijri: '1448/01/13', greg: '2026/06/28' },
    { label: 'إعلان نتائج الفصل الصيفي', hijri: '1448/03/10', greg: '2026/08/23' },
  ],
  previousExams: [
    { label: 'بداية الاختبارات النهائية — الفصل الأول', hijri: '1447/07/08', greg: '2025/12/28' },
    { label: 'نهاية الاختبارات النهائية — الفصل الأول', hijri: '1447/07/19', greg: '2026/01/08' },
    { label: 'بداية الدراسة — الفصل الثاني', hijri: '1447/07/29', greg: '2026/01/18' },
    { label: 'بداية الاختبارات النهائية — الفصل الثاني', hijri: '1447/12/28', greg: '2026/06/14' },
    { label: 'نهاية الاختبارات النهائية وبداية إجازة نهاية العام', hijri: '1448/01/10', greg: '2026/06/25' },
  ],
  addDropRule: 'يمكن للطالب تعديل جدوله الدراسي: بإضافة، أو حذف مقررات، أو تعديل شعبة في الفترة المحددة وفقاً للتقويم الأكاديمي.',
  registrationMode: 'يتم التسجيل إلكترونياً أو عن طريق القسم.',
}

/** Official clauses that apply to EVERY exam (conduct rules: «في قاعة الاختبار أو المعامل وغيرها أيا كان نمط التعلم»). */
export const EXAM_RULES_ALL = [
  'يُمنع إدخال مواد أو أجهزة ممنوعة إلى قاعة الاختبار، وأي محاولة غش أو مساعدة عليه تستوجب عقوبة تأديبية.',
  'التقيد بإرشادات المراقب في قاعة الاختبار وعدم الإخلال بالهدوء أثناء أداء الاختبار.',
]
/** Official clauses written for the FINAL exam (shown «للاطلاع» for midterms). */
export const EXAM_RULES_FINAL = [
  'لا يُسمح للطالب بدخول الاختبار النهائي بعد خروج أول طالب من الاختبار، ولا يُسمح له بالخروج قبل مضي نصف مدة الاختبار المعتمدة.',
  'الغائب عن الاختبار النهائي تكون درجته صفراً في اختبار المقرر، ويُحسب تقديره على أساس الأعمال الفصلية.',
  'من تعذّر عليه الاختبار النهائي لعذر قهري يتقدم لمجلس الكلية بطلب اختبار بديل خلال أسبوعين من تاريخ الاختبار.',
]
/** @deprecated kept for other features that quoted the old list — same clauses, unscoped. Prefer EXAM_RULES_ALL / EXAM_RULES_FINAL. */
export const EXAM_RULES = [EXAM_RULES_FINAL[0], ...EXAM_RULES_ALL, ...EXAM_RULES_FINAL.slice(1)]
export const EXAM_DURATION_RULE = 'لا تتجاوز مدة الاختبار النهائي ثلاث ساعات للمقررات النظرية وأربع ساعات للمقررات العملية.'
export const FINALS_RULE = 'تُعقد الاختبارات النهائية في الفترة المحددة وفق التقويم الأكاديمي المعتمد.'
export const REMARK_RULE = 'يحق للطالب طلب إعادة تصحيح أوراق إجابته خلال خمسة عشر يوماً من تاريخ إعلان نتيجة الاختبار النهائي، ويُقدَّم الطلب لعميد الكلية.'

/** Midterm guidance the prototype suggests — NOT official (no standalone «تعليمات الاختبارات» document is published). */
export const MIDTERM_GUIDANCE = {
  base: ['احضر إلى القاعة قبل موعد الاختبار بـ 15 دقيقة على الأقل.', 'أحضر بطاقتك الجامعية أو افتح البطاقة الرقمية في التطبيق.'],
  digital: ['اشحن جهازك بنسبة 80% فأكثر وحدّث التطبيق قبل يوم الاختبار.', 'لا تغلق التطبيق حتى التسليم وإذن المراقب.'],
  paper: ['أحضر أدوات الكتابة الخاصة بك، ولا تُدخل أوراقاً أو أجهزة إلا ما يسمح به المراقب.'],
}

export const ATTENDANCE_RULES = [
  'يُحرم الطالب من دخول الاختبار النهائي إذا قلّت نسبة حضوره عن 75% من غير عذر من إجمالي ساعات الاتصال للمقرر.',
  'يُعد المحروم راسباً في المقرر ويُرصد له تقدير «ح» أو (DN).',
  'يجوز لمجلس الكلية رفع الحرمان إذا قدّم الطالب عذراً مقبولاً، على ألا تقل نسبة الحضور عن 50%.',
]

export const WITHDRAW_RULES = [
  'الاعتذار عن مقرر: بحد أقصى مقرران في الفصل، ويُقدَّم الطلب قبل بداية الاختبارات النهائية بأربعة أسابيع (وأسبوعين للفصل الصيفي).',
  'لا يزيد مجموع المقررات المعتذر عنها عن 6 مقررات طوال الدراسة، ولا تقل الساعات المسجلة بعد الاعتذار عن 12 ساعة.',
  'الاعتذار عن الفصل: لا يتجاوز ثلاث مرات طوال الدراسة، ويُقدَّم قبل الاختبارات النهائية بأربعة أسابيع على الأقل.',
  'التأجيل: يُقدَّم لعميد الكلية قبل نهاية الأسبوع الأول من الدراسة، وبحد أقصى ثلاثة فصول طوال الدراسة.',
]

export const GPA_RULES = {
  minGraduation: 'الحد الأدنى للتخرج: تقدير مقبول (معدل تراكمي لا يقل عن 2.00 من 5.00).',
  honours: 'مرتبة الشرف الأولى من 4.75 إلى 5.00، والثانية من 4.25 إلى أقل من 4.75.',
  scale: [
    { code: 'A+', range: '95–100', w: '5.00' },
    { code: 'A', range: '90–94', w: '4.75' },
    { code: 'B+', range: '85–89', w: '4.50' },
    { code: 'B', range: '80–84', w: '4.00' },
    { code: 'C+', range: '75–79', w: '3.50' },
    { code: 'C', range: '70–74', w: '3.00' },
  ],
}
