import { motion } from 'framer-motion'
import {
  ArrowSquareOut,
  Buildings,
  CloudSlash,
  CreditCard,
  Exam,
  FilePdf,
  Globe,
  LockKey,
  MapTrifold,
  ShieldCheck,
  Sparkle,
  UserCircle,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { nav } from '@/app/store'
import { BookStroke, BpcLogo, Card, ConceptTag, DemoTag, IconTile, ListGroup, ListRow, OfficialTag, SectionHeader, Screen, type ToneName } from '@/ui'
import { openSource } from '@/features/finance/parts'
import { APP_NAME, APP_VERSION, APP_VERSION_SHORT, TAGLINE } from './shared'

const fade = (i: number) => ({
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.32, delay: Math.min(i, 10) * 0.04, ease: [0.22, 1, 0.36, 1] as const },
})

interface Src {
  title: string
  url: string
  pdf?: boolean
}
const SOURCE_GROUPS: { title: string; items: Src[] }[] = [
  {
    title: 'الرسوم والقبول',
    items: [
      { title: 'التخصصات المتاحة والرسوم الدراسية والمنح الجزئية — 1448هـ', url: 'https://www.bpc.edu.sa/images/academia/centers/admission/admission_department/2-AvailablemajorsLatest_ar.pdf', pdf: true },
      { title: 'إدارة القبول والمنح', url: 'https://www.bpc.edu.sa/ar/centers_arabic/admission_grants_ar' },
      { title: 'اتصل بنا', url: 'https://www.bpc.edu.sa/ar/contact_arabic/contact_coll_college' },
    ],
  },
  {
    title: 'الخطط واللوائح والتقويم',
    items: [
      { title: 'منهج برنامج هندسة الحاسب', url: 'https://www.bpc.edu.sa/pdf_docs/eit/eit_program_curriculum.pdf', pdf: true },
      { title: 'صفحة برنامج هندسة الحاسب', url: 'https://www.bpc.edu.sa/ar/colleges_arabic/eitcollege_arabic/eit_ar_ce' },
      { title: 'التقويم الجامعي 1447/1448هـ', url: 'https://www.bpc.edu.sa/images/academia/centers/admission/admission_department/4-AcademicCalendar_ar.pdf', pdf: true },
      { title: 'لائحة الدراسة والاختبارات وقواعدها التنفيذية', url: 'https://www.bpc.edu.sa/images/academia/centers/admission/admission_department/7-StudyExaminationBylaws_ar.pdf', pdf: true },
      { title: 'دليل الإرشاد الأكاديمي', url: 'https://www.bpc.edu.sa/pdf_docs/arts/academic_advising_guide.pdf', pdf: true },
    ],
  },
  {
    title: 'عن الكليات',
    items: [
      { title: 'الرؤية والرسالة', url: 'https://www.bpc.edu.sa/ar/about_arabic/vision_arabic' },
      { title: 'النشأة', url: 'https://www.bpc.edu.sa/ar/about_arabic/creation_arabic' },
      { title: 'الهيكل التنظيمي', url: 'https://www.bpc.edu.sa/ar/about_arabic/organogram_arabic' },
      { title: 'الكليات والبرامج', url: 'https://www.bpc.edu.sa/ar/colleges_arabic' },
      { title: 'بوابة الطالب (SIS) — الشعار والتواصل', url: 'https://sis.bpc.edu.sa/ereg/public/login.xhtml' },
    ],
  },
]
const SOURCE_COUNT = SOURCE_GROUPS.reduce((s, g) => s + g.items.length, 0)

const HONESTY: { icon: Icon; tone: ToneName; title: string; text: string }[] = [
  { icon: CloudSlash, tone: 'slate', title: 'واجهة أمامية فقط', text: 'لا يوجد خادم ولا اتصال بأنظمة الكليات (SIS أو Blackboard). كل البيانات محلية على الجهاز.' },
  { icon: UserCircle, tone: 'blue', title: 'لا يوجد تسجيل دخول حقيقي', text: 'الطالب «مراد عبدالله» وبياناته الأكاديمية والمالية تجريبية للعرض.' },
  { icon: CreditCard, tone: 'gold', title: 'لا توجد مدفوعات حقيقية', text: 'شاشات السداد ورفع الإيصالات توضيحية. بيانات الحساب البنكي تُعرض فقط بعد اعتمادها رسمياً.' },
  { icon: MapTrifold, tone: 'teal', title: 'الخريطة والمخططات تصورية', text: 'لم تُنشر خرائط رسمية للحرم؛ مواقع المباني والأدوار وأرقام القاعات مقترحة للعرض.' },
  { icon: Exam, tone: 'red', title: 'وضع الاختبار الآمن محاكاة', text: 'يتطلب في الإنتاج إدارة الأجهزة (MDM) ووضع التطبيق الواحد (Single App Mode) في iOS لمنع مغادرة التطبيق.' },
  { icon: Sparkle, tone: 'indigo', title: 'المساعد يعمل محلياً', text: 'يجيب من قاعدة معرفة مُعدّة من المصادر الرسمية، ويوضّح ما هو رسمي وما هو تجريبي أو تصوري في إجاباته.' },
]

function openSrc(s: Src) {
  openSource(s.title, s.url)
}

const host = (url: string) => {
  try {
    const u = new URL(url)
    const file = u.pathname.split('/').filter(Boolean).pop() ?? ''
    return `${u.hostname.replace(/^www\./, '')}/…/${decodeURIComponent(file)}`
  } catch {
    return url
  }
}

export function AboutScreen() {
  return (
    <Screen title="عن التطبيق" compact>
      {/* -------------------------------- Hero ------------------------------- */}
      <motion.div className="pf-about-hero" {...fade(0)}>
        <div className="pf-about-logo">
          <BpcLogo height={64} />
        </div>
        <div className="pf-about-name en">{APP_NAME}</div>
        <div className="pf-about-tag">{TAGLINE}</div>
        <BookStroke width={120} color="var(--tint-soft-2)" stroke={4} style={{ margin: '2px auto 0' }} />
        <div className="row wrap" style={{ gap: 6, justifyContent: 'center' }}>
          <span className="pf-ver">{APP_VERSION}</span>
          <span className="pf-ver is-soft">تطبيق iOS تصوري · نوفمبر 2026</span>
        </div>
      </motion.div>

      {/* ------------------------------- Vision ------------------------------ */}
      <motion.div {...fade(1)}>
        <Card className="pf-vision">
          <span className="pf-k">رؤية التطبيق</span>
          <p className="t-callout">
            تجربة جامعية رقمية واحدة لطلاب كليات بريدة الأهلية: يعرف الطالب أين قاعته، ومتى اختباره، وكم تبقّى من رسومه، ولمن يتوجّه — في تطبيق واضح وموثوق يذكر مصدر كل معلومة.
          </p>
          <div className="pf-divider" />
          <span className="pf-k">رؤية الكليات</span>
          <blockquote className="pf-quote">«كليات متميزة بين مؤسسات التعليم الجامعي الأهلي محلياً.»</blockquote>
          <div className="row wrap" style={{ gap: 6 }}>
            <span className="t-footnote ink-2">الشعار: «طلابنا فخرنا»</span>
            <OfficialTag source="الرؤية والرسالة" />
          </div>
        </Card>
      </motion.div>

      {/* ------------------------------ Provenance --------------------------- */}
      <motion.section {...fade(2)}>
        <SectionHeader title="مصدر كل معلومة" sub="وسوم تظهر بجانب البيانات في كل الشاشات" />
        <div className="pf-legend">
          <div className="pf-legend-row">
            <OfficialTag compact />
            <div className="grow">
              <div className="t-subhead w7">رسمي</div>
              <div className="t-footnote ink-2">منقول من الموقع الرسمي bpc.edu.sa أو ملفاته المنشورة، مع ذكر المصدر: الرسوم والمنح، الخطة الدراسية، اللوائح، التقويم وبيانات التواصل.</div>
            </div>
          </div>
          <div className="pf-legend-row">
            <DemoTag label="تجريبي" />
            <div className="grow">
              <div className="t-subhead w7">تجريبي</div>
              <div className="t-footnote ink-2">بيانات توضيحية لإظهار التجربة: الطالب ودرجاته وحضوره وجدوله، الأقساط والمدفوعات، الاختبارات والإشعارات.</div>
            </div>
          </div>
          <div className="pf-legend-row">
            <ConceptTag label="تصوري" />
            <div className="grow">
              <div className="t-subhead w7">تصوري</div>
              <div className="t-footnote ink-2">مقترح تصميمي: مواقع المباني والمخططات الداخلية وأرقام القاعات، والميزات المستقبلية كالدفع داخل التطبيق.</div>
            </div>
          </div>
          <div className="pf-legend-row is-missing">
            <span className="pf-missing-chip">بانتظار الاعتماد</span>
            <div className="grow">
              <div className="t-subhead w7">غير منشور</div>
              <div className="t-footnote ink-2">بيانات لم تنشرها الكليات (مثل الحساب البنكي ورقم سداد) تظهر كحقول فارغة — لا يخترع التطبيق أي معلومة رسمية.</div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* ------------------------------- Sources ----------------------------- */}
      <motion.section className="pf-col" {...fade(3)}>
        <SectionHeader title="المصادر الرسمية" sub={`${SOURCE_COUNT} صفحة وملفاً من bpc.edu.sa — اضغط لفتح المصدر`} />
        {SOURCE_GROUPS.map((g) => (
          <ListGroup key={g.title} header={g.title}>
            {g.items.map((s) => (
              <ListRow
                key={s.url}
                icon={s.pdf ? FilePdf : Globe}
                tone={s.pdf ? 'red' : 'blue'}
                title={s.title}
                subtitle={<span className="pf-url ltr">{host(s.url)}</span>}
                accessory={<ArrowSquareOut size={16} className="ink-3" />}
                chevron={false}
                onPress={() => openSrc(s)}
              />
            ))}
          </ListGroup>
        ))}
      </motion.section>

      {/* ------------------------------- Honesty ----------------------------- */}
      <motion.section {...fade(4)}>
        <SectionHeader title="ملاحظات تقنية بشفافية" sub="ما يفعله النموذج الأولي وما يتطلبه الإنتاج" />
        <div className="pf-honest">
          {HONESTY.map((h) => (
            <div key={h.title} className="pf-honest-row">
              <IconTile icon={h.icon} tone={h.tone} size={34} />
              <div className="grow">
                <div className="t-subhead w7">{h.title}</div>
                <div className="t-footnote ink-2">{h.text}</div>
              </div>
            </div>
          ))}
        </div>
      </motion.section>

      <motion.div {...fade(5)}>
        <ListGroup header="للانتقال إلى الإنتاج" footer="مسار مقترح للتنفيذ بعد اعتماد التصور من إدارة الكليات.">
          <ListRow icon={LockKey} tone="blue" title="الدخول الموحّد بالحساب الجامعي" subtitle="ربط آمن مع نظام الطالب" />
          <ListRow icon={Buildings} tone="teal" title="اعتماد خرائط الحرم والمباني" subtitle="من إدارة المرافق لتحل محل المخطط التصوري" />
          <ListRow icon={CreditCard} tone="gold" title="تفعيل السداد الإلكتروني" subtitle="بعد اعتماد البيانات البنكية وبوابة الدفع" onPress={() => nav.push('payment')} />
          <ListRow icon={ShieldCheck} tone="green" title="وضع الاختبار الآمن" subtitle="أجهزة مُدارة (MDM) + وضع التطبيق الواحد" onPress={() => nav.go('exams')} />
        </ListGroup>
      </motion.div>

      <div className="pf-foot">
        <BpcLogo height={24} />
        <span>صُمّم لكليات بريدة الأهلية كعرض تصوري للإدارة</span>
        <span className="en">React · TypeScript · {APP_VERSION_SHORT}</span>
      </div>
    </Screen>
  )
}
