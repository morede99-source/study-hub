import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion, type PanInfo } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Buildings,
  ChalkboardTeacher,
  CheckCircle,
  Compass,
  Desktop,
  EnvelopeSimple,
  GraduationCap,
  IdentificationBadge,
  Lifebuoy,
  LockKey,
  MagnifyingGlass,
  MapTrifold,
  Quotes,
  Sparkle,
  Student,
  Books,
  Storefront,
  UserList,
  ArrowSquareOut,
} from '@phosphor-icons/react'
import { nav, setFlag, useFlag } from '@/app/store'
import { useRoute } from '@/app/route'
import { BpcLogo, Button, ConceptTag, DemoTag, IconTile, ListGroup, ListRow, OfficialTag, Pressable, Ring, Screen, Toggle } from '@/ui'
import { CampusMapSVG } from '@/components/CampusMap'
import { placeById } from '@/data/campus'
import { STUDENT } from '@/data/student'
import { BPC_OFFICIAL, SRC, WEEK1_CHECKLIST } from './data'
import { SourceLine, openLink } from './parts'

/* ============================================================================
   NEW STUDENT GUIDE — 6-page guided onboarding (swipe or «التالي»).
   Vision/mission, campus facts and portal links: OFFICIAL. Campus layout: CONCEPT.
   ========================================================================== */

const K_CHECK = 'xt.ns.check'
const PAGES = ['welcome', 'map', 'accounts', 'week', 'offices', 'finish'] as const
type PageId = (typeof PAGES)[number]
const PAGE_TITLE: Record<PageId, string> = {
  welcome: 'مرحباً بك',
  map: 'اعرف طريقك',
  accounts: 'حساباتك',
  week: 'أسبوعك الأول',
  offices: 'مكاتب تحتاجها',
  finish: 'جاهز',
}

export function NewStudentScreen() {
  const [[page, dir], setPage] = useState<[number, number]>([0, 0])
  const route = useRoute()
  const checks = useFlag<string[]>(K_CHECK, [])
  const go = (n: number) => {
    const next = Math.max(0, Math.min(PAGES.length - 1, n))
    if (next !== page) setPage([next, next > page ? 1 : -1])
  }
  const finish = () => {
    if (route.depth > 0) nav.pop()
    else nav.go('home')
    nav.toast({ title: 'أهلاً بك في كليات بريدة الأهلية', body: 'الدليل متاح دائماً من «كل الخدمات».', tone: 'success' })
  }
  // RTL: the next page lives to the left — drag right (positive x) to advance.
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x > 70 || info.velocity.x > 500) go(page + 1)
    else if (info.offset.x < -70 || info.velocity.x < -500) go(page - 1)
  }
  const last = page === PAGES.length - 1
  const id = PAGES[page]

  return (
    <Screen
      title="دليل الطالب الجديد"
      compact
      fixed
      trailing={
        !last ? (
          <Pressable feedback="dim" className="link-btn" onPress={() => go(PAGES.length - 1)}>
            تخطي
          </Pressable>
        ) : null
      }
    >
      <div className={['xt-ns', route.presentation === 'stack' ? 'in-tabs' : ''].join(' ')}>
        <div className="xt-ns-pager">
          <AnimatePresence initial={false} custom={dir} mode="popLayout">
            <motion.div
              key={id}
              className="xt-ns-page"
              custom={dir}
              variants={{
                enter: (d: number) => ({ x: d > 0 ? '-38%' : d < 0 ? '38%' : 0, opacity: 0 }),
                center: { x: 0, opacity: 1 },
                exit: (d: number) => ({ x: d > 0 ? '38%' : '-38%', opacity: 0 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ type: 'spring', stiffness: 320, damping: 34, mass: 0.9 }}
              drag="x"
              dragDirectionLock
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragEnd={onDragEnd}
            >
              {id === 'welcome' && <Welcome />}
              {id === 'map' && <FindWay />}
              {id === 'accounts' && <Accounts />}
              {id === 'week' && <Week checks={checks} />}
              {id === 'offices' && <Offices />}
              {id === 'finish' && <Finish checks={checks} onRestart={() => go(0)} />}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="xt-ns-foot">
          <div className="xt-ns-dots" role="tablist" aria-label="صفحات الدليل">
            {PAGES.map((p, i) => (
              <button key={p} role="tab" aria-selected={i === page} aria-label={`${i + 1} — ${PAGE_TITLE[p]}`} className={['xt-ns-dot', i === page ? 'is-on' : i < page ? 'is-done' : ''].join(' ')} onClick={() => go(i)} />
            ))}
          </div>
          <div className="row" style={{ gap: 10 }}>
            {page > 0 && (
              <Button size="lg" variant="gray" icon={ArrowRight} onPress={() => go(page - 1)} ariaLabel="السابق" />
            )}
            <div className="grow">
              {last ? (
                <Button full size="lg" variant="filled" icon={Sparkle} onPress={finish}>
                  ابدأ رحلتك
                </Button>
              ) : (
                <Button full size="lg" iconEnd={ArrowLeft} onPress={() => go(page + 1)}>
                  {page === 0 ? 'لنبدأ' : `التالي: ${PAGE_TITLE[PAGES[page + 1]]}`}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </Screen>
  )
}

/* -------------------------------- helpers -------------------------------- */
function PageHead({ step, title, sub, icon: I }: { step: number; title: string; sub: ReactNode; icon: typeof Compass }) {
  return (
    <div className="xt-ns-head">
      <span className="xt-ns-step">
        <I size={15} weight="fill" /> الخطوة {step} من 6
      </span>
      <h2 className="t-title1">{title}</h2>
      <p className="t-subhead ink-2">{sub}</p>
    </div>
  )
}

/* ------------------------------- 1. welcome ------------------------------- */
function Welcome() {
  return (
    <div className="xt-ns-body">
      <div className="xt-ns-hero">
        <span className="xt-ns-glow" aria-hidden />
        <motion.span initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} style={{ position: 'relative' }}>
          <BpcLogo height={74} />
        </motion.span>
      </div>
      <div className="xt-ns-head is-center">
        <span className="xt-ns-step">
          <Student size={15} weight="fill" /> الخطوة 1 من 6
        </span>
        <h2 className="t-title1">أهلاً بك في كليات بريدة الأهلية</h2>
        <p className="t-subhead ink-2">دليلك السريع لأسبوعك الأول: الحرم، حساباتك، والمكاتب التي ستحتاجها.</p>
      </div>

      <div className="xt-ns-quote">
        <Quotes size={26} weight="fill" className="xt-ns-quote-mark" />
        <div className="t-caption w7 c-gold">رؤية الكليات</div>
        <p className="xt-ns-quote-text">{BPC_OFFICIAL.vision}</p>
        <div className="t-caption w7 ink-3" style={{ marginTop: 10 }}>
          الرسالة
        </div>
        <p className="t-footnote ink-2">{BPC_OFFICIAL.mission}.</p>
        <div className="row between wrap" style={{ marginTop: 12, gap: 8 }}>
          <span className="xt-ns-slogan">«{BPC_OFFICIAL.slogan}»</span>
          <OfficialTag source="الرؤية والرسالة — bpc.edu.sa" compact />
        </div>
      </div>

      <div className="xt-ns-facts">
        <div>
          <b className="num">{BPC_OFFICIAL.colleges}</b>
          <span>كليات</span>
        </div>
        <div>
          <b className="num">{BPC_OFFICIAL.buildings}</b>
          <span>مبانٍ رئيسية</span>
        </div>
        <div>
          <b className="num">250</b>
          <span>ألف م² مساحة الحرم</span>
        </div>
      </div>
      <SourceLine label={SRC.creation.label} url={SRC.creation.url} />
    </div>
  )
}

/* ------------------------------- 2. find way ------------------------------ */
function FindWay() {
  const orientation = placeById('orientation')
  return (
    <div className="xt-ns-body">
      <PageHead step={2} icon={Compass} title="اعرف طريقك في الحرم" sub="كل مبنى له رقم، وكل قاعة لها رمز من 4 أرقام يدلك على مكانها." />
      <Pressable className="xt-ns-map" onPress={() => nav.go('map')} aria-label="افتح خريطة الحرم">
        <CampusMapSVG labels="numbers" depth={0.8} highlight={['b1', 'b6', 'b7']} north={false} viewBox={{ x: 20, y: 70, w: 480, h: 560 }} />
        <span className="xt-ns-map-cta">
          <MapTrifold size={16} weight="bold" /> افتح الخريطة
        </span>
      </Pressable>

      <div className="xt-ns-code">
        <div className="xt-ns-code-digits num ltr">
          <span className="is-b">2</span>
          <span className="is-f">1</span>
          <span className="is-r">11</span>
        </div>
        <div className="xt-ns-code-legend">
          <span>
            <i className="is-b" /> مبنى 2
          </span>
          <span>
            <i className="is-f" /> الدور الأول
          </span>
          <span>
            <i className="is-r" /> القاعة 11
          </span>
        </div>
      </div>

      <ListGroup>
        <ListRow icon={Buildings} tone="slate" title="مبنى 1 — الإدارة" subtitle="القبول والتسجيل، الإدارة المالية، شؤون الطلاب" onPress={() => nav.go('map', 'building', { id: 'b1' })} />
        <ListRow icon={Books} tone="gold" title="مبنى 6 — المكتبة المركزية" subtitle="مذاكرة، إعارة، خدمات بحث" onPress={() => nav.push('library')} />
        <ListRow icon={Storefront} tone="orange" title="مبنى 7 — الخدمات الطلابية" subtitle="الكافتيريا، العيادة، الأندية، التخطيط المهني" onPress={() => nav.go('map', 'building', { id: 'b7' })} />
        <ListRow icon={Compass} tone="teal" title={orientation?.name ?? 'مكتب توجيه الطلاب الجدد'} subtitle={`مبنى 1 · الدور الأرضي · ${orientation?.room ?? '1011'}`} onPress={() => nav.go('map', 'place', { id: 'orientation' })} />
      </ListGroup>
      <div className="row" style={{ gap: 6 }}>
        <ConceptTag label="أرقام المباني والقاعات وفق مخطط تصوري" />
      </div>
    </div>
  )
}

/* ------------------------------- 3. accounts ------------------------------ */
function Accounts() {
  return (
    <div className="xt-ns-body">
      <PageHead step={3} icon={IdentificationBadge} title="حساباتك الرقمية" sub="منصتان رسميتان سترافقانك طوال دراستك." />
      <div className="col" style={{ gap: 10 }}>
        <Pressable className="xt-ns-acct" onPress={() => openLink('النظام الأكاديمي', SRC.sis.url)}>
          <IconTile icon={GraduationCap} tone="blue" size={46} />
          <div className="grow">
            <div className="row" style={{ gap: 6 }}>
              <b>النظام الأكاديمي</b>
              <span className="en t-caption ink-3">SIS</span>
            </div>
            <span>الجدول الدراسي والخطط الدراسية وبياناتك الأكاديمية</span>
            <span className="en ltr xt-ns-url">sis.bpc.edu.sa</span>
          </div>
          <ArrowSquareOut size={18} weight="bold" className="c-tint" />
        </Pressable>
        <Pressable className="xt-ns-acct" onPress={() => openLink('منصة Blackboard', SRC.blackboard.url)}>
          <IconTile icon={Desktop} tone="indigo" size={46} />
          <div className="grow">
            <div className="row" style={{ gap: 6 }}>
              <b>منصة التعلم الإلكتروني</b>
              <span className="en t-caption ink-3">Blackboard</span>
            </div>
            <span>محتوى المقررات والواجبات والإعلانات</span>
            <span className="en ltr xt-ns-url">buraydah.blackboard.com</span>
          </div>
          <ArrowSquareOut size={18} weight="bold" className="c-tint" />
        </Pressable>
        <div className="row" style={{ gap: 6 }}>
          <OfficialTag source="روابط منشورة على bpc.edu.sa" />
        </div>
        <div className="xt-ns-acct is-static">
          <IconTile icon={EnvelopeSimple} tone="teal" size={46} />
          <div className="grow">
            <b>بريدك الجامعي</b>
            <span>تصل عليه إشعارات الكليات والمقررات</span>
            <span className="en ltr xt-ns-url">{STUDENT.email}</span>
          </div>
          <DemoTag label="صيغة توضيحية" />
        </div>
      </div>
      <div className="xt-ns-tip">
        <LockKey size={18} weight="fill" />
        <span>لا تشارك كلمة المرور مع أي شخص، ولا تُدخلها إلا في الروابط الرسمية أعلاه.</span>
      </div>
      <ListGroup>
        <ListRow icon={Lifebuoy} tone="red" title="مشكلة في الدخول؟" subtitle="الدعم الفني — مبنى 1، الدور الأول" onPress={() => nav.push('department', { id: 'it-support' })} />
        <ListRow icon={Desktop} tone="indigo" title="التعلم الإلكتروني" subtitle="المساعدة في استخدام Blackboard" onPress={() => nav.push('department', { id: 'elearning' })} />
      </ListGroup>
    </div>
  )
}

/* -------------------------------- 4. week --------------------------------- */
function Week({ checks }: { checks: string[] }) {
  const pct = checks.length / WEEK1_CHECKLIST.length
  return (
    <div className="xt-ns-body">
      <PageHead step={4} icon={CheckCircle} title="قائمة أسبوعك الأول" sub="ست خطوات صغيرة تجعل بدايتك أسهل. علّم ما أنجزته." />
      <div className="xt-ns-week">
        <div className="xt-ns-week-head">
          <Ring value={pct} size={62} stroke={7}>
            <span className="t-footnote w7 num">
              {checks.length}/{WEEK1_CHECKLIST.length}
            </span>
          </Ring>
          <div className="grow">
            <div className="t-headline">{pct === 1 ? 'أحسنت! أنجزت كل الخطوات' : pct === 0 ? 'ابدأ بأول خطوة' : 'تقدم رائع، أكمل'}</div>
            <div className="t-footnote ink-2">يمكنك العودة إلى القائمة في أي وقت</div>
          </div>
        </div>
        {WEEK1_CHECKLIST.map((c, i) => {
          const on = checks.includes(c.id)
          return (
            <motion.div key={c.id} className={['xt-check-row', on ? 'is-on' : ''].join(' ')} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.035 }}>
              <span className={['xt-ns-num num', on ? 'is-on' : ''].join(' ')}>{on ? <CheckCircle size={18} weight="fill" /> : i + 1}</span>
              <div className="grow">
                <div className="t-subhead w6">{c.label}</div>
                <div className="t-caption ink-3">{c.sub}</div>
              </div>
              <Toggle
                checked={on}
                label={c.label}
                onChange={(v) => {
                  const next = v ? [...checks, c.id] : checks.filter((x) => x !== c.id)
                  setFlag(K_CHECK, next)
                  if (v && next.length === WEEK1_CHECKLIST.length) nav.toast({ title: 'أنجزت قائمة الأسبوع الأول', body: 'بداية موفقة!', tone: 'success' })
                }}
              />
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

/* ------------------------------- 5. offices ------------------------------- */
function Offices() {
  const rows: { id: string; icon: typeof Buildings; tone: 'blue' | 'gold' | 'teal' | 'indigo'; title: string; why: string }[] = [
    { id: 'admissions', icon: UserList, tone: 'blue', title: 'إدارة القبول والمنح', why: 'استكمال ملف القبول والمنح الجزئية' },
    { id: 'registration', icon: ChalkboardTeacher, tone: 'indigo', title: 'الشؤون التعليمية', why: 'التسجيل والجداول والحذف والإضافة' },
    { id: 'student-affairs', icon: Student, tone: 'gold', title: 'شؤون الطلاب', why: 'الخطابات والأنشطة وخدمات الطلاب' },
    { id: 'advising-eit', icon: GraduationCap, tone: 'teal', title: 'الإرشاد الأكاديمي', why: 'مرشدك يساعدك في اختيار المقررات' },
  ]
  return (
    <div className="xt-ns-body">
      <PageHead step={5} icon={Buildings} title="مكاتب تحتاجها" sub="أهم الجهات في سنتك الأولى — اضغط لمعرفة الخدمات والموقع." />
      <ListGroup>
        {rows.map((r) => {
          const p = placeById(r.id)
          return (
            <ListRow
              key={r.id}
              icon={r.icon}
              tone={r.tone}
              title={r.title}
              wrap
              subtitle={
                <>
                  {r.why}
                  {p && (
                    <span className="xt-ns-loc num">
                      مبنى {p.building} · {p.room}
                    </span>
                  )}
                </>
              }
              accessory={p?.official ? <OfficialTag compact /> : undefined}
              onPress={() => nav.push('department', { id: r.id })}
            />
          )
        })}
      </ListGroup>
      <div className="row wrap" style={{ gap: 6 }}>
        <OfficialTag source="أسماء الإدارات — bpc.edu.sa" />
        <ConceptTag label="المواقع تصورية" />
      </div>
      <Pressable className="xt-ns-ask" onPress={() => nav.go('assistant', 'assistant', { ask: 'أنا طالب جديد، وش أسوي في أول أسبوع؟', _n: Date.now() })}>
        <span className="xt-ns-ask-icon">
          <Sparkle size={20} weight="fill" />
        </span>
        <div className="grow">
          <b>اسأل المساعد الذكي</b>
          <span>«أنا طالب جديد، وش أسوي في أول أسبوع؟»</span>
        </div>
        <MagnifyingGlass size={18} weight="bold" />
      </Pressable>
    </div>
  )
}

/* -------------------------------- 6. finish ------------------------------- */
function Finish({ checks, onRestart }: { checks: string[]; onRestart: () => void }) {
  return (
    <div className="xt-ns-body is-center">
      <div className="xt-ns-finish">
        <svg viewBox="0 0 200 200" className="xt-ns-finish-arc" aria-hidden>
          <path className="xt-draw" pathLength={1} d="M 32 132 A 76 76 0 1 1 168 120" fill="none" stroke="var(--gold-bright)" strokeWidth="10" strokeLinecap="round" />
        </svg>
        <motion.span className="xt-ns-finish-icon" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.35, type: 'spring', stiffness: 300, damping: 18 }}>
          <GraduationCap size={54} weight="duotone" />
        </motion.span>
      </div>
      <h2 className="t-title1">أنت جاهز للانطلاق</h2>
      <p className="t-subhead ink-2" style={{ maxWidth: 300 }}>
        كل ما تحتاجه في رحلتك الجامعية في مكان واحد: الخريطة، جدولك، اختباراتك، وخدمات الكليات.
      </p>
      <div className="xt-ns-summary">
        <div>
          <b className="num">
            {checks.length}/{WEEK1_CHECKLIST.length}
          </b>
          <span>خطوات الأسبوع الأول</span>
        </div>
        <div>
          <b>«{BPC_OFFICIAL.slogan}»</b>
          <span>شعار الكليات</span>
        </div>
      </div>
      <Button variant="plain" onPress={onRestart}>
        راجع الدليل من البداية
      </Button>
    </div>
  )
}
