/* ============================================================================
   Question bank — COE351 «شبكات الحاسب» (Computer Networks).
   DEMO content written for the prototype (not an official exam). Each item is
   technically accurate; `correct` is used only for the demo answer key and is
   never shown to the student during the exam.
   Text segments wrapped in `backticks` render as LTR code; ~tildes~ isolate English terms.
   ========================================================================== */

export type QuestionKind = 'mcq' | 'tf'

export interface ExamQuestion {
  id: string
  kind: QuestionKind
  topic: string
  text: string
  options: { id: string; text: string }[]
  correct: string
  points: number
}

const TF = [
  { id: 't', text: 'صح' },
  { id: 'f', text: 'خطأ' },
]

export const NET_QUESTIONS: ExamQuestion[] = [
  {
    id: 'q1',
    kind: 'mcq',
    topic: 'نموذج OSI',
    text: 'في أي طبقة من طبقات نموذج OSI يعمل الموجّه (~Router~) عند اختيار مسار الحزمة؟',
    options: [
      { id: 'a', text: 'طبقة ربط البيانات (~Data Link~)' },
      { id: 'b', text: 'طبقة الشبكة (~Network~)' },
      { id: 'c', text: 'طبقة النقل (~Transport~)' },
      { id: 'd', text: 'طبقة الجلسة (~Session~)' },
    ],
    correct: 'b',
    points: 1,
  },
  {
    id: 'q2',
    kind: 'mcq',
    topic: 'طبقة النقل',
    text: 'أي بروتوكول نقل يوفّر توصيلاً موثوقاً ويؤسس الاتصال عبر المصافحة الثلاثية (~Three-way handshake~)؟',
    options: [
      { id: 'a', text: '`UDP`' },
      { id: 'b', text: '`TCP`' },
      { id: 'c', text: '`ICMP`' },
      { id: 'd', text: '`ARP`' },
    ],
    correct: 'b',
    points: 1,
  },
  {
    id: 'q3',
    kind: 'tf',
    topic: 'طبقة النقل',
    text: 'يضمن بروتوكول `UDP` وصول الحزم بالترتيب الصحيح ويعيد إرسال ما يُفقد منها.',
    options: TF,
    correct: 'f',
    points: 1,
  },
  {
    id: 'q4',
    kind: 'mcq',
    topic: 'العنونة والشبكات الفرعية',
    text: 'كم عدد العناوين القابلة للتخصيص للأجهزة (~Usable hosts~) في الشبكة الفرعية `192.168.10.0/26`؟',
    options: [
      { id: 'a', text: '64' },
      { id: 'b', text: '62' },
      { id: 'c', text: '30' },
      { id: 'd', text: '126' },
    ],
    correct: 'b',
    points: 1,
  },
  {
    id: 'q5',
    kind: 'mcq',
    topic: 'العنونة والشبكات الفرعية',
    text: 'ما عنوان البث (~Broadcast~) للشبكة `172.16.5.0/24`؟',
    options: [
      { id: 'a', text: '`172.16.5.0`' },
      { id: 'b', text: '`172.16.5.1`' },
      { id: 'c', text: '`172.16.5.255`' },
      { id: 'd', text: '`172.16.255.255`' },
    ],
    correct: 'c',
    points: 1,
  },
  {
    id: 'q6',
    kind: 'mcq',
    topic: 'ARP وطبقة الربط',
    text: 'ما وظيفة بروتوكول `ARP` في شبكات `IPv4`؟',
    options: [
      { id: 'a', text: 'تحويل اسم النطاق إلى عنوان IP' },
      { id: 'b', text: 'إيجاد عنوان MAC المقابل لعنوان IP معروف داخل الشبكة المحلية' },
      { id: 'c', text: 'توزيع عناوين IP على الأجهزة تلقائياً' },
      { id: 'd', text: 'اختيار أفضل مسار بين الشبكات' },
    ],
    correct: 'b',
    points: 1,
  },
  {
    id: 'q7',
    kind: 'tf',
    topic: 'ARP وطبقة الربط',
    text: 'يتكوّن عنوان MAC من 48 بت، ويُكتب عادةً بالنظام الست عشري مثل `3C:52:82:1A:7F:04`.',
    options: TF,
    correct: 't',
    points: 1,
  },
  {
    id: 'q8',
    kind: 'mcq',
    topic: 'طبقة التطبيقات',
    text: 'ما رقم المنفذ (~Port~) المستخدم افتراضياً لاستعلامات `DNS`؟',
    options: [
      { id: 'a', text: '53' },
      { id: 'b', text: '80' },
      { id: 'c', text: '443' },
      { id: 'd', text: '25' },
    ],
    correct: 'a',
    points: 1,
  },
  {
    id: 'q9',
    kind: 'mcq',
    topic: 'طبقة التطبيقات',
    text: 'ماذا يعني رمز الحالة `404` في بروتوكول `HTTP`؟',
    options: [
      { id: 'a', text: 'تمت معالجة الطلب بنجاح' },
      { id: 'b', text: 'المورد المطلوب غير موجود على الخادم' },
      { id: 'c', text: 'حدث خطأ داخلي في الخادم' },
      { id: 'd', text: 'نُقل المورد إلى عنوان جديد بشكل دائم' },
    ],
    correct: 'b',
    points: 1,
  },
  {
    id: 'q10',
    kind: 'mcq',
    topic: 'التبديل',
    text: 'على أي أساس يقرر المحوّل (~Switch~) إعادة توجيه الإطار (~Frame~) إلى منفذ معيّن؟',
    options: [
      { id: 'a', text: 'عنوان IP للوجهة' },
      { id: 'b', text: 'عنوان MAC للوجهة' },
      { id: 'c', text: 'رقم منفذ TCP' },
      { id: 'd', text: 'قيمة TTL في الحزمة' },
    ],
    correct: 'b',
    points: 1,
  },
  {
    id: 'q11',
    kind: 'mcq',
    topic: 'التوجيه',
    text: 'أي من بروتوكولات التوجيه التالية يعتمد على خوارزمية حالة الربط (~Link-State~)؟',
    options: [
      { id: 'a', text: '`RIP`' },
      { id: 'b', text: '`OSPF`' },
      { id: 'c', text: '`BGP`' },
      { id: 'd', text: '`EIGRP`' },
    ],
    correct: 'b',
    points: 1,
  },
  {
    id: 'q12',
    kind: 'tf',
    topic: 'التوجيه',
    text: 'تنقص قيمة `TTL` في ترويسة `IPv4` بمقدار واحد عند مرور الحزمة بكل موجّه، وتُهمل الحزمة عندما تصل القيمة إلى صفر.',
    options: TF,
    correct: 't',
    points: 1,
  },
]

export const OPTION_LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ']

/** Topics covered (used by the preparation section). */
export const NET_TOPICS = ['نموذج OSI', 'طبقة النقل', 'العنونة والشبكات الفرعية', 'ARP وطبقة الربط', 'طبقة التطبيقات', 'التبديل', 'التوجيه']

export const questionsFor = (examId: string) => (examId === 'net' ? NET_QUESTIONS : [])
