import { Fragment, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { DeviceMobile, Flask, PencilSimpleLine, TestTube, SealCheck, Path, CaretLeft, Play, CheckCircle, Lock, ShieldCheck, Prohibit, Gear, Eye, DeviceTablet, AppWindow, Info } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { nav, examRemainingSec, useStore } from '@/app/store'
import { Badge, BrandArc, Button, OfficialTag, Pass, Pressable, useNow, Notice, DemoTag } from '@/ui'
import { fmtClock, fmtDayMonth, fmtHijri, fmtTime, fmtTimeLong, fmtWeekday, fmtDuration } from '@/lib/time'
import { buildingByNumber, roomByCode } from '@/data/campus'
import { MODE_LABEL, examEnd, SRC_BYLAWS, SRC_CONDUCT, type ExamMode, type OfficialRule, type TimetableExam } from './data'
import { answeredCount, confirmationCode, Q_TOTAL } from './session'

/** Stable empty array for store selectors (a fresh [] would re-render forever). */
export const NONE: string[] = []

/* ------------------------------- Countdown -------------------------------- */
export function useCountdown(target: Date) {
  const now = useNow(1000)
  const sec = Math.max(0, Math.round((target.getTime() - now.getTime()) / 1000))
  return { sec, past: target.getTime() <= now.getTime(), now }
}

/** Big countdown blocks. Shows days when ≥ 24h. Clock order is LTR (h : m : s). */
export function CountdownBlocks({ sec, onDark = true, size = 'lg' }: { sec: number; onDark?: boolean; size?: 'lg' | 'md' }) {
  const d = Math.floor(sec / 86400)
  const h = Math.floor((sec % 86400) / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  const parts = d > 0 ? [[d, d === 1 ? 'يوم' : d === 2 ? 'يومان' : 'أيام'], [h, 'ساعة'], [m, 'دقيقة']] : [[h, 'ساعة'], [m, 'دقيقة'], [s, 'ثانية']]
  return (
    <div className={['ex-count', onDark ? 'is-dark' : '', `is-${size}`].join(' ')} dir="ltr" role="timer" aria-label={`${d ? d + ' يوم ' : ''}${h} ساعة ${m} دقيقة`}>
      {parts.map(([v, label], i) => (
        <Fragment key={i}>
          {i > 0 && <span className="ex-count-sep">:</span>}
          <span className="ex-count-block">
            <span className="ex-count-num num">{String(v).padStart(2, '0')}</span>
            <span className="ex-count-label">{label}</span>
          </span>
        </Fragment>
      ))}
    </div>
  )
}

/* --------------------------------- Badges --------------------------------- */
const MODE_ICON: Record<ExamMode, Icon> = { digital: DeviceMobile, paper: PencilSimpleLine, practical: TestTube }
export function ModeBadge({ mode, onDark }: { mode: ExamMode; onDark?: boolean }) {
  if (onDark) {
    const I = MODE_ICON[mode]
    return (
      <span className="ex-pass-chip">
        <I size={12} weight="bold" />
        {MODE_LABEL[mode]}
      </span>
    )
  }
  return (
    <span className="ex-keep">
      <Badge tone={mode === 'digital' ? 'indigo' : mode === 'practical' ? 'teal' : 'slate'} icon={MODE_ICON[mode]}>
        {MODE_LABEL[mode]}
      </Badge>
    </span>
  )
}

/** Persistent "simulation" marker for the secure exam mode. */
export function SimPill({ dark, label = 'محاكاة' }: { dark?: boolean; label?: string }) {
  return (
    <span className={['ex-sim', dark ? 'is-dark' : ''].join(' ')} title="محاكاة لقدرة مستقبلية — لا يتم قفل الجهاز فعلياً">
      <Flask size={11} weight="fill" />
      {label}
    </span>
  )
}

/** Calendar-style date tile used as a list leading element. */
export function DateTile({ date, highlight }: { date: Date; highlight?: boolean }) {
  const month = new Intl.DateTimeFormat('ar-SA-u-nu-latn-ca-gregory', { month: 'short' }).format(date)
  return (
    <span className={['ex-datetile', highlight ? 'is-on' : ''].join(' ')} aria-hidden>
      <span className="ex-datetile-m">{month}</span>
      <span className="ex-datetile-d num">{date.getDate()}</span>
    </span>
  )
}

/** Renders `backtick` segments left-to-right (IP addresses, protocol names). */
export function QText({ text }: { text: string }) {
  // `code` → LTR code chip; ~term~ → isolated LTR English term
  const parts = text.split(/(`[^`]+`|~[^~]+~)/g).filter(Boolean)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('`') ? (
          <bdi key={i} className="ex-code">
            {p.slice(1, -1)}
          </bdi>
        ) : p.startsWith('~') ? (
          <bdi key={i} className="ex-term" dir="ltr">
            {p.slice(1, -1)}
          </bdi>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  )
}
export const plainText = (t: string) => t.replace(/[`~]/g, '')

export function isToday(d: Date, now = new Date()) {
  return d.toDateString() === now.toDateString()
}
export function dayLabel(d: Date, now = new Date()) {
  const a = new Date(d)
  a.setHours(0, 0, 0, 0)
  const b = new Date(now)
  b.setHours(0, 0, 0, 0)
  const diff = Math.round((a.getTime() - b.getTime()) / 86400000)
  if (diff === 0) return 'اليوم'
  if (diff === 1) return 'غداً'
  if (diff === 2) return 'بعد غد'
  return fmtWeekday(d)
}

const LEVEL_AR = ['الأرضي', 'الأول', 'الثاني', 'الثالث']
export const levelShortAr = (l: number) => LEVEL_AR[l] ?? String(l)

export function roomLine(code: string) {
  const r = roomByCode(code)
  const b = r ? buildingByNumber(r.building) : undefined
  return { room: r, building: b }
}

/* ------------------------------ Hero exam pass ---------------------------- */
function PassField({ label, value, hint, wide }: { label: string; value: ReactNode; hint?: ReactNode; wide?: boolean }) {
  return (
    <div className={['ex-pf', wide ? 'is-wide' : ''].join(' ')}>
      <div className="ex-pf-label">{label}</div>
      <div className="ex-pf-value">{value}</div>
      {hint && <div className="ex-pf-hint">{hint}</div>}
    </div>
  )
}

/**
 * Wallet-style hero for an exam. `variant="home"` adds the actions row.
 * Reflects the live session state for the digital demo exam.
 */
export function ExamPass({ exam, variant = 'home', eyebrow }: { exam: TimetableExam; variant?: 'home' | 'detail'; eyebrow?: string }) {
  const { sec, now } = useCountdown(exam.start)
  const session = useStore((s) => s.exam)
  const isDemo = exam.id === 'net'
  const live = isDemo && (session.status === 'live' || session.status === 'paused')
  const finished = isDemo && (session.status === 'submitted' || session.status === 'ended')
  const today = isToday(exam.start, now)
  const tone = live ? 'night' : finished ? 'slate' : 'blue'
  const { building } = roomLine(exam.room)

  return (
    <Pass tone={tone} className="ex-pass" arc={false}>
      <div className="ex-pass-top">
        <span className="ex-pass-eyebrow">{eyebrow ?? (live ? 'اختبار جارٍ الآن' : finished ? 'آخر اختبار' : 'اختبارك القادم')}</span>
        <span className="row" style={{ gap: 6 }}>
          {today && !finished && <span className="ex-pass-chip is-gold">اليوم</span>}
          <ModeBadge mode={exam.mode} onDark />
        </span>
      </div>
      <div className="ex-pass-title">{exam.title}</div>
      <div className="ex-pass-sub">
        <span className="en">{exam.titleEn}</span>
        <span className="ex-dot" />
        <span className="en">{exam.code}</span>
      </div>
      <div className="ex-pass-type">{exam.type}</div>

      {live ? (
        <LiveStrip />
      ) : finished ? (
        <FinishedStrip />
      ) : (
        <div className="ex-pass-count">
          <div className="ex-pass-count-label">{sec > 0 ? 'يبدأ خلال' : 'حان موعد الاختبار'}</div>
          <CountdownBlocks sec={sec} />
        </div>
      )}

      <div className="ex-perf" aria-hidden />

      <div className="ex-pass-grid">
        <PassField wide label="التاريخ" value={`${dayLabel(exam.start, now)} · ${fmtDayMonth(exam.start)}`} hint={fmtHijri(exam.start)} />
        <PassField wide label="الوقت" value={fmtTimeLong(exam.start)} hint={`حتى ${fmtTime(examEnd(exam))} · ${fmtDuration(exam.durationMin * 60000)}`} />
        <PassField label="المبنى" value={building ? `مبنى ${building.number}` : '—'} hint={building?.short} />
        <PassField label="الدور" value={roomLine(exam.room).room ? levelShortAr(roomLine(exam.room).room!.level) : '—'} />
        <PassField label="القاعة" value={<span className="num">{exam.room}</span>} />
        <PassField label="المقعد" value={<span className="num">{exam.seat}</span>} />
      </div>

      {variant === 'home' && (
        <div className="ex-pass-actions">
          {live ? (
            <Button variant="gold" size="md" icon={Play} onPress={() => nav.present('examSession', { id: exam.id })}>
              متابعة الاختبار
            </Button>
          ) : finished ? (
            <Button variant="glass" size="md" icon={CheckCircle} onPress={() => nav.present('examSession', { id: exam.id })}>
              إيصال التسليم
            </Button>
          ) : (
            <Button variant="glass" size="md" iconEnd={CaretLeft} onPress={() => nav.push('examDetail', { id: exam.id })}>
              تفاصيل الاختبار
            </Button>
          )}
          <Button variant="glass" size="md" icon={Path} onPress={() => nav.present('wayfinding', { code: exam.room })}>
            المسار
          </Button>
        </div>
      )}
    </Pass>
  )
}

function LiveStrip() {
  const e = useStore((s) => s.exam)
  useNow(1000)
  const rem = examRemainingSec(e)
  return (
    <div className="ex-pass-live">
      <div className="ex-pass-live-row">
        <span className="ex-live-dot" />
        <span>{e.status === 'paused' ? 'متوقف مؤقتاً بأمر المراقب' : 'الوضع الآمن مفعّل'}</span>
        <SimPill dark />
      </div>
      <div className="ex-pass-live-time num" dir="ltr">
        {fmtClock(rem)}
      </div>
      <div className="ex-pass-live-sub">
        متبقٍ · أجبت عن {answeredCount(e)} من {Q_TOTAL}
      </div>
    </div>
  )
}

function FinishedStrip() {
  const e = useStore((s) => s.exam)
  return (
    <div className="ex-pass-live">
      <div className="ex-pass-live-row">
        <SealCheck size={16} weight="fill" />
        <span>{e.status === 'ended' ? 'أُنهي الاختبار وسُلّمت إجاباتك' : 'تم تسليم الاختبار'}</span>
      </div>
      <div className="ex-pass-live-code num" dir="ltr">
        {confirmationCode(e)}
      </div>
      <div className="ex-pass-live-sub">
        {e.submittedAt ? `الساعة ${fmtTime(new Date(e.submittedAt))}` : ''} · {answeredCount(e)} من {Q_TOTAL} إجابة
      </div>
    </div>
  )
}

/* ------------------------------ Official rules ---------------------------- */
export function RuleBlock({ rule, n }: { rule: OfficialRule; n: number }) {
  return (
    <div className="ex-rule">
      <span className="ex-rule-n num">{n}</span>
      <div className="grow">
        <div className="ex-rule-title">{rule.title}</div>
        <blockquote className="ex-rule-text">«{rule.text}»</blockquote>
        <div className="ex-rule-ref">
          {rule.src.doc} · {rule.ref}
        </div>
      </div>
    </div>
  )
}

/* ------------------------- Secure mode explainer sheet --------------------- */
const HOW: { icon: Icon; title: string; en?: string; body: string }[] = [
  { icon: DeviceTablet, title: 'أجهزة مُدارة بوضع الإشراف', en: 'Supervised devices · MDM', body: 'تُسجَّل أجهزة الاختبار (مثل أجهزة iPad المملوكة للكليات) في نظام لإدارة الأجهزة يتيح للكليات تطبيق سياسات الاختبار عليها.' },
  { icon: Lock, title: 'وضع التطبيق الواحد', en: 'Single App Mode', body: 'يرسل نظام الإدارة أمراً يقفل الجهاز على تطبيق الاختبار طوال المدة، فلا يمكن فتح تطبيق آخر حتى يُلغى القفل.' },
  { icon: AppWindow, title: 'وضع التطبيق الواحد الذاتي', en: 'Autonomous Single App Mode', body: 'يسمح لتطبيق معتمد مسبقاً في ملف إعداد الجهاز بتفعيل القفل عند بدء الاختبار وإلغائه بنفسه بعد التسليم.' },
  { icon: ShieldCheck, title: 'تهيئة التقييم التلقائي من Apple', en: 'Automatic Assessment Configuration', body: 'إطار تطوير من Apple لتطبيقات الاختبارات يقيّد الوصول إلى التطبيقات والميزات الأخرى أثناء التقييم، ويتطلب صلاحية خاصة تمنحها Apple للتطبيق.' },
]

export function SecureInfoSheet() {
  return (
    <div className="ex-col ex-sheet" style={{ gap: 18 }}>
      <div className="ex-sheet-hero">
        <span className="ex-sheet-hero-icon">
          <Lock size={26} weight="fill" />
        </span>
        <div>
          <div className="t-headline">ما تراه هنا محاكاة لقدرة مستقبلية</div>
          <div className="t-footnote ink-2">لا يستطيع تطبيق iPhone عادي قفل الجهاز أو منع المستخدم من مغادرته. يتطلب الوضع الآمن الحقيقي تجهيزاً تقنياً وإدارياً من الكليات.</div>
        </div>
      </div>

      <div>
        <div className="ex-sheet-h">كيف يعمل في التطبيق الفعلي؟</div>
        <div className="ex-how">
          {HOW.map(({ icon: I, title, en, body }, i) => (
            <div className="ex-how-row" key={i}>
              <span className="ex-how-icon">
                <I size={20} weight="duotone" />
              </span>
              <div className="grow">
                <div className="t-subhead w6">{title}</div>
                {en && <div className="t-caption ink-3 en ex-en-end">{en}</div>}
                <div className="t-footnote ink-2" style={{ marginTop: 2 }}>{body}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid-2 ex-can">
        <div className="ex-can-col">
          <div className="ex-can-h c-green">
            <Eye size={15} weight="bold" /> ما تعرضه المحاكاة
          </div>
          <ul>
            <li>واجهة الأسئلة والتنقل والمراجعة</li>
            <li>رصد مغادرة نافذة الاختبار وإبلاغ المراقب</li>
            <li>أوامر المراقب المباشرة: إيقاف، تمديد، رسالة، إنهاء</li>
          </ul>
        </div>
        <div className="ex-can-col">
          <div className="ex-can-h c-red">
            <Prohibit size={15} weight="bold" /> ما لا تقوم به
          </div>
          <ul>
            <li>لا تقفل الجهاز فعلياً</li>
            <li>لا تمنع لقطات الشاشة أو الإشعارات</li>
            <li>لا تتصل بأنظمة الكليات</li>
          </ul>
        </div>
      </div>

      <Notice icon={Gear} tone="slate" title="متطلبات التشغيل الفعلي">
        أجهزة مُدارة ومسجّلة، واعتماد سياسة للاختبارات الرقمية، وربط مع نظام الاختبارات، وخطة بديلة عند انقطاع الشبكة.
      </Notice>
      <div className="row" style={{ justifyContent: 'center' }}>
        <DemoTag label="تصور تقني — عرض توضيحي" />
      </div>
    </div>
  )
}

/** Sheet: the official documents quoted in the exams feature. */
export function SourcesSheet() {
  const docs = [
    { ...SRC_CONDUCT, note: 'تنطبق على جميع الاختبارات: المخالفات والمواد والأجهزة الممنوعة في قاعة الاختبار أو المعامل، والالتزام بإرشادات المراقب.' },
    { ...SRC_BYLAWS, note: 'تخص الاختبار النهائي: الدخول والخروج، الغياب، الحرمان بسبب الغياب، موعد الاختبارات النهائية، رصد الدرجات واعتمادها.' },
  ]
  return (
    <div className="ex-col ex-sheet" style={{ gap: 14 }}>
      <div className="t-footnote ink-2">النصوص الرسمية في مركز الاختبارات منقولة حرفياً من الوثائق التالية المنشورة على الموقع الرسمي للكليات. قواعد السلوك تشمل جميع الاختبارات، أما مواد اللائحة المقتبسة فمكتوبة للاختبار النهائي وتُعرض على الاختبارات الفصلية للاطلاع فقط.</div>
      {docs.map((d) => (
        <div key={d.url} className="ex-src">
          <div className="row between" style={{ alignItems: 'flex-start' }}>
            <span className="t-subhead w6 grow">{d.doc}</span>
            <OfficialTag compact source={d.url} />
          </div>
          <div className="t-footnote ink-2">{d.note}</div>
          <div className="ex-src-url en">{d.url.replace('https://', '')}</div>
        </div>
      ))}
      <Notice tone="slate" title="تعليمات الاختبارات الفصلية">
        لا يتضمن التقويم الأكاديمي مواعيد للاختبارات الفصلية، ولم تُنشر وثيقة مستقلة لتعليمات قاعة الاختبار؛ لذا فإرشادات الاختبار الفصلي في التطبيق مقترحة وموسومة بذلك.
      </Notice>
    </div>
  )
}

/** Small inline link that opens the explainer sheet. */
export function SecureInfoLink({ label = 'كيف يعمل الوضع الآمن؟' }: { label?: string }) {
  return (
    <Pressable feedback="dim" className="ex-link" onPress={() => nav.openSheet('examSecureInfo', { title: 'كيف يعمل الوضع الآمن؟' })}>
      <Info size={15} weight="bold" />
      {label}
    </Pressable>
  )
}

export function OfficialFooter({ children, source = 'bpc.edu.sa' }: { children: ReactNode; source?: string }) {
  return (
    <div className="ex-off-foot">
      <OfficialTag source={source} />
      <span>{children}</span>
    </div>
  )
}

export const fadeUp = (i = 0) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { delay: Math.min(i, 10) * 0.035, duration: 0.32, ease: [0.22, 1, 0.36, 1] as const } })
export const M = motion
