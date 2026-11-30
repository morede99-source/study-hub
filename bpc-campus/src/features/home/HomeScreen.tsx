import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { Icon } from '@phosphor-icons/react'
import {
  Bell,
  MagnifyingGlass,
  Exam,
  DoorOpen,
  MapTrifold,
  CalendarDots,
  Path,
  Wallet,
  ChatsCircle,
  Sparkle,
  NavigationArrow,
  CaretLeft,
  ArrowUpLeft,
  CheckCircle,
  Check,
  MapPin,
  UsersThree,
  CalendarStar,
  ClipboardText,
  Flask,
  Notepad,
  ChalkboardTeacher,
  SealCheck,
  Coffee,
} from '@phosphor-icons/react'
import { nav, useStore, examRemainingSec } from '@/app/store'
import { screenTitles, useRoute } from '@/app/route'
import {
  Screen,
  Pressable,
  IconButton,
  Avatar,
  Pass,
  Button,
  IconTile,
  StatusDot,
  SectionHeader,
  ListGroup,
  ListRow,
  ProgressBar,
  ActivityRings,
  DemoTag,
  ConceptTag,
  OfficialTag,
  BpcLogo,
  useNow,
  useInterval,
} from '@/ui'
import { STUDENT, PROGRESS, studyDay, upcomingExams, type ExamInfo } from '@/data/student'
import { campusEvents, studentTasks, EVENT_CATEGORY_AR, type CampusEvent, type StudentTask } from '@/data/campuslife'
import { BUILDINGS, placeById, roomByCode } from '@/data/campus'
import { fmtFull, fmtHijri, fmtDayMonth, fmtWeekday, fmtTime, fmtDuration, fmtRelative, fmtSAR, fmtClock, greeting } from '@/lib/time'
import { plural } from '@/lib/arabic'
import { FEE, daysLabel, daysUntil, useFinance } from '@/features/finance/data'
import { CheckInStrip, slotFor } from '@/features/academic/checkin'
import {
  agendaFor,
  nextStudyDay,
  fmtRange,
  roomLine,
  sameDay,
  notices,
  openNotice,
  useReadIds,
  useUnreadCount,
  NOTICE_META,
  noticeTime,
  useTasksDone,
  toggleTask,
  relDays,
  FEE_SOURCE,
  ATTENDANCE_RATE,
  PassArc,
  type AgendaItem,
} from './shared'

const fadeUp = (i: number) => ({
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { delay: Math.min(i, 10) * 0.04, duration: 0.42, ease: [0.22, 1, 0.36, 1] as const },
})

/* ============================================================================
   HOME — «وش تحتاج اليوم؟»
   ========================================================================== */
export function HomeScreen() {
  const now = useNow(30000)
  const unread = useUnreadCount()
  const dayKey = now.toDateString()
  const day = useMemo(() => studyDay(now), [dayKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const exams = useMemo(() => upcomingExams(), [])
  const agenda = useMemo(() => agendaFor(day.date, day.weekday, exams), [day, exams])

  return (
    <Screen
      title={`${greeting(now)}، ${STUDENT.firstName}`}
      backTitle="الرئيسية"
      className="hm-screen"
      subtitle={
        <span className="hm-dateline">
          <span>{fmtFull(now)}</span>
          <span className="hm-dot" aria-hidden />
          <span>{fmtHijri(now)}</span>
        </span>
      }
      titleAccessory={
        <div className="hm-head-actions">
          <IconButton icon={Bell} label={unread ? `الإشعارات — ${unread} غير مقروءة` : 'الإشعارات'} variant="glass" size={40} badge={unread || undefined} onPress={() => nav.push('notifications')} />
          <Pressable className="hm-avatar-btn" onPress={() => nav.go('profile')} aria-label="حسابي">
            <Avatar name={STUDENT.fullName} size={40} ring />
          </Pressable>
        </div>
      }
    >
      <motion.div {...fadeUp(0)}>
        <SearchLauncher />
      </motion.div>

      <section className="hm-intents">
        <motion.div className="hm-ask" {...fadeUp(1)}>
          <div className="row between" style={{ alignItems: 'baseline' }}>
            <h2 className="hm-question">وش تحتاج اليوم؟</h2>
            <Pressable feedback="dim" className="link-btn hm-all" onPress={() => nav.push('more')}>
              كل الخدمات
            </Pressable>
          </div>
          <p className="t-subhead ink-2">اختر طلبك، ونوصلك له مباشرة.</p>
        </motion.div>
        <motion.div {...fadeUp(2)}>
          <ExamHero exam={exams[0]} />
        </motion.div>
        <IntentGrid agenda={agenda} day={day} />
        <motion.div {...fadeUp(9)}>
          <AssistantCard />
        </motion.div>
      </section>

      <TodaySection day={day} agenda={agenda} now={now} />
      <ComingUp exams={exams} now={now} />
      <Announcements now={now} />
      <Tasks now={now} />
      <EventsCarousel now={now} />
      <ProgressSnapshot />

      <footer className="hm-foot">
        <BpcLogo height={34} />
        <div className="t-caption ink-3">BPC CAMPUS · نموذج أولي تفاعلي لكليات بريدة الأهلية</div>
        <div className="row wrap" style={{ justifyContent: 'center', gap: 6 }}>
          <DemoTag label="الجدول والبيانات الشخصية تجريبية" />
          <ConceptTag label="أرقام القاعات: مخطط تصوري" />
        </div>
      </footer>
    </Screen>
  )
}

/* ------------------------------ Search launcher --------------------------- */
const HINTS = ['ابحث عن قاعة، مبنى، إدارة أو مقرر', 'جرّب: 2111', 'وين الإدارة المالية؟', 'المكتبة المركزية', 'مقرر COE351', 'مواقف الطلاب']

function SearchLauncher() {
  const [i, setI] = useState(0)
  useInterval(() => setI((v) => (v + 1) % HINTS.length), 3200)
  return (
    <Pressable className="hm-search" onPress={() => nav.push('search')} aria-label="البحث الذكي">
      <MagnifyingGlass size={19} weight="bold" className="hm-search-icon" />
      <span className="hm-search-hint">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} className="ellipsis">
            {HINTS[i]}
          </motion.span>
        </AnimatePresence>
      </span>
      <span className="hm-search-kbd">
        <Sparkle size={13} weight="fill" />
        بحث ذكي
      </span>
    </Pressable>
  )
}

/* -------------------------------- Exam hero ------------------------------- */
function ExamHero({ exam }: { exam: ExamInfo }) {
  const now = useNow(1000)
  const session = useStore((s) => s.exam)
  const status = session.examId === exam.id ? session.status : 'scheduled'
  const room = roomByCode(exam.room)
  const isToday = sameDay(exam.start, now)
  const startsIn = Math.max(0, Math.round((exam.start.getTime() - now.getTime()) / 1000))
  const live = status === 'live' || status === 'paused'
  const done = status === 'submitted' || status === 'ended'
  const open = () => nav.push('examDetail', { id: exam.id })

  if (!isToday) {
    return (
      <IntentCard icon={Exam} title="عندي اختبار اليوم" helper={`لا اختبارات اليوم · القادم ${fmtRelative(exam.start, now)}`} onPress={open} wide />
    )
  }

  let label = 'يبدأ خلال'
  let clock = fmtClock(startsIn)
  if (live) {
    label = status === 'paused' ? 'الاختبار متوقف مؤقتاً · الوقت المتبقي' : 'الاختبار جارٍ الآن · الوقت المتبقي'
    clock = fmtClock(examRemainingSec(session, now.getTime()))
  } else if (startsIn === 0 && !done) {
    label = 'حان وقت الاختبار'
    clock = '00:00'
  }

  return (
    <Pass tone="night" className="hm-exam" style={{ padding: 0 }} arc={false}>
      <PassArc />
      <Pressable feedback="none" className="hm-exam-main" onPress={open} aria-label={`عندي اختبار اليوم: ${exam.title}`}>
        <div className="row between" style={{ alignItems: 'center' }}>
          <span className="hm-exam-eyebrow">
            <span className="hm-exam-eyeicon">
              <Exam size={15} weight="fill" />
            </span>
            عندي اختبار اليوم
          </span>
          <span className="row" style={{ gap: 6 }}>
            {live ? (
              <span className="hm-pill hm-pill-live">
                <StatusDot tone="green" pulse /> مباشر
              </span>
            ) : done ? (
              <span className="hm-pill hm-pill-done">
                <CheckCircle size={13} weight="fill" /> تم التسليم
              </span>
            ) : (
              <span className="hm-pill">{exam.mode === 'digital' ? 'اختبار رقمي' : 'اختبار ورقي'}</span>
            )}
          </span>
        </div>

        <div className="hm-exam-title">{exam.title}</div>
        <div className="hm-exam-sub muted">
          <span className="en">{exam.code}</span> · {exam.type}
        </div>

        {done ? (
          <div className="hm-exam-done">
            <CheckCircle size={22} weight="fill" />
            <div>
              <div className="w7">أنهيت اختبار اليوم — بالتوفيق!</div>
              <div className="muted t-footnote">سُلِّمت إجاباتك وتظهر النتيجة بعد اعتمادها.</div>
            </div>
          </div>
        ) : (
          <div className="hm-exam-count">
            <div className="muted t-footnote">{label}</div>
            <div className="hm-exam-clock num" dir="ltr">
              {clock}
            </div>
            <div className="hm-exam-hint">{live ? 'أنت في وضع الاختبار الآمن' : 'احضر قبل الموعد بـ 15 دقيقة · أحضر بطاقتك الجامعية'}</div>
          </div>
        )}

        <div className="hm-exam-meta">
          <div>
            <div className="muted t-caption">الوقت</div>
            <div className="w7">{fmtTime(exam.start)}</div>
          </div>
          <div>
            <div className="muted t-caption">القاعة</div>
            <div className="w7 num">{exam.room}</div>
          </div>
          <div>
            <div className="muted t-caption">المبنى</div>
            <div className="w7">{room ? `مبنى ${room.building} · ${room.level === 1 ? 'الأول' : room.level === 0 ? 'الأرضي' : `الدور ${room.level}`}` : '—'}</div>
          </div>
          <div>
            <div className="muted t-caption">المقعد</div>
            <div className="w7 num">{exam.seat}</div>
          </div>
        </div>
      </Pressable>
      <div className="hm-exam-actions">
        {live ? (
          <Button variant="gold" size="md" full onPress={() => nav.present('examSession', { id: exam.id })}>
            العودة للاختبار
          </Button>
        ) : (
          <Button variant="gold" size="md" full iconEnd={CaretLeft} onPress={open}>
            تفاصيل الاختبار
          </Button>
        )}
        <Button variant="glass" size="md" icon={NavigationArrow} onPress={() => nav.present('wayfinding', { code: exam.room })} ariaLabel={`الاتجاهات إلى القاعة ${exam.room}`}>
          الاتجاهات
        </Button>
      </div>
    </Pass>
  )
}

/* ------------------------------- Intent cards ----------------------------- */
const lecturesLabel = (n: number) => plural(n, ['محاضرة واحدة', 'محاضرتان', 'محاضرات', 'محاضرة'])

function IntentCard({ icon: I, title, helper, onPress, badge, wide }: { icon: Icon; title: string; helper: string; onPress: () => void; badge?: string; wide?: boolean }) {
  return (
    <Pressable className={['hm-intent', wide ? 'is-wide' : ''].join(' ')} onPress={onPress} aria-label={title}>
      <div className="hm-intent-top">
        <IconTile icon={I} tone="blue" size={42} />
        {badge ? <span className="hm-intent-badge">{badge}</span> : <ArrowUpLeft size={16} weight="bold" className="hm-intent-arrow" />}
      </div>
      <div className="hm-intent-title">{title}</div>
      <div className="hm-intent-helper">{helper}</div>
    </Pressable>
  )
}

function IntentGrid({ agenda, day }: { agenda: AgendaItem[]; day: ReturnType<typeof studyDay> }) {
  const now = useNow(30000)
  // the next room the student needs: the current/next class or exam today, else the first one of the next study day
  const upcoming = day.isToday ? agenda.find((a) => a.end > now) : agenda[0]
  const fallback = useMemo(() => {
    const n = nextStudyDay(day.date)
    return agendaFor(n.date, n.weekday)[0]
  }, [day])
  const target = upcoming ?? fallback
  const classesToday = agenda.filter((a) => a.kind !== 'exam')
  const nextClass = day.isToday ? classesToday.find((a) => a.start > now) : classesToday[0]
  const pct = Math.round(PROGRESS.percent * 100)
  const fin = useFinance()
  const feeDays = fin.next ? daysUntil(fin.next.due, now) : 0
  const feeHelper = fin.settled
    ? 'رسوم الفصل مسددة بالكامل'
    : fin.next?.status === 'review'
      ? 'إثبات السداد قيد المراجعة'
      : fin.next
        ? `${fin.next.title} ${feeDays < 0 ? 'متأخر' : daysLabel(feeDays)}`
        : 'الرسوم والأقساط'

  let roomHelper = 'ابحث برقم القاعة أو اسمها'
  if (target) {
    const isNowItem = !!upcoming && target.start <= now
    const what = target.kind === 'exam' ? 'اختبارك' : target.kind === 'lab' ? 'معملك' : 'محاضرتك'
    const when = isNowItem ? 'الآن' : target.kind === 'lecture' ? 'القادمة' : 'القادم'
    roomHelper = `${what} ${when} · ${isNowItem ? `حتى ${fmtTime(target.end)}` : fmtTime(target.start)}`
  }

  const cards = [
    { icon: DoorOpen, title: 'أبي أعرف قاعتي', helper: roomHelper, badge: target ? target.room : undefined, run: () => (target ? nav.push('room', { code: target.room }) : nav.push('search')) },
    { icon: MapTrifold, title: 'أبي أروح لمبنى معين', helper: `${plural(BUILDINGS.length, ['مبنى واحد', 'مبنيان', 'مبانٍ', 'مبنى'])} · خريطة الحرم التفاعلية`, run: () => nav.go('map') },
    {
      icon: CalendarDots,
      title: 'أبي أراجع جدولي',
      helper: day.isToday ? (classesToday.length ? `${lecturesLabel(classesToday.length)}${nextClass ? ` · التالية ${fmtTime(nextClass.start)}` : ' · انتهت لليوم'}` : 'لا محاضرات اليوم') : `جدول ${fmtWeekday(day.date)} · ${lecturesLabel(classesToday.length)}`,
      run: () => nav.push('schedule'),
    },
    { icon: Path, title: 'أبي أشوف خطتي الدراسية', helper: `أنجزت ${pct}% من ${PROGRESS.total} ساعة`, run: () => nav.push('studyPlan') },
    { icon: Wallet, title: 'أبي أسدد رسوم دراستي', helper: feeHelper, run: () => nav.push('finance') },
    { icon: ChatsCircle, title: 'أبي أتواصل مع الكلية', helper: 'هاتف، بريد رسمي وواتساب', run: () => nav.push('contact') },
  ]
  return (
    <div className="hm-intent-grid">
      {cards.map((c, i) => (
        <motion.div key={c.title} {...fadeUp(3 + i)}>
          <IntentCard icon={c.icon} title={c.title} helper={c.helper} badge={c.badge} onPress={c.run} />
        </motion.div>
      ))}
    </div>
  )
}

/* ------------------------------ Assistant card ---------------------------- */
const ASK = ['وين الإدارة المالية؟', 'كم باقي على تخرجي؟', 'متى اختباري؟']

function AssistantCard() {
  return (
    <div className="hm-assist">
      <Pressable feedback="none" className="hm-assist-main" onPress={() => nav.go('assistant')} aria-label="اسأل المساعد الذكي">
        <span className="hm-orb" aria-hidden>
          <span className="hm-orb-glow" />
          <Sparkle size={22} weight="fill" />
        </span>
        <div className="grow">
          <div className="hm-assist-title">اسأل المساعد الذكي</div>
          <div className="t-footnote ink-2">اسأل بأسلوبك عن القاعات والإدارات والاختبارات والرسوم.</div>
        </div>
        <CaretLeft size={16} weight="bold" className="ink-3" />
      </Pressable>
      <div className="hm-assist-chips">
        {ASK.map((q) => (
          <Pressable key={q} feedback="scale" className="hm-ask-chip" onPress={() => nav.go('assistant', 'assistant', { ask: q, _n: Date.now() })}>
            {q}
          </Pressable>
        ))}
      </div>
    </div>
  )
}

/* ---------------------------------- Today --------------------------------- */
const KIND_AR = { lecture: 'محاضرة', lab: 'معمل', exam: 'اختبار' } as const

function TodaySection({ day, agenda, now }: { day: ReturnType<typeof studyDay>; agenda: AgendaItem[]; now: Date }) {
  const live = useNow(15000)
  const t = live.getTime() > now.getTime() ? live : now
  const classes = agenda.filter((a) => a.kind !== 'exam')
  const current = day.isToday ? classes.find((c) => c.start <= t && c.end > t) : undefined
  const next = day.isToday ? classes.find((c) => c.start > t) : classes[0]
  const focus = current ?? next
  const nextDay = useMemo(() => nextStudyDay(day.date), [day])
  const tomorrowFirst = useMemo(() => (focus ? undefined : agendaFor(nextDay.date, nextDay.weekday)[0]), [focus, nextDay])

  const title = day.isToday ? 'اليوم' : `جدول ${fmtWeekday(day.date)}`
  const sub = day.isToday
    ? `${fmtWeekday(day.date)} ${fmtDayMonth(day.date)} · ${classes.length ? lecturesLabel(classes.length) : 'لا محاضرات'}`
    : `عطلة نهاية الأسبوع — أول يوم دراسي ${fmtDayMonth(day.date)}`

  return (
    <motion.section {...fadeUp(10)}>
      <SectionHeader title={title} sub={sub} action="جدولي" onAction={() => nav.push('schedule')} />
      <div className="card hm-class">
        {focus ? (
          <ClassFocus item={focus} isNow={!!current} now={t} weekendLabel={!day.isToday} />
        ) : (
          <div className="hm-class-done">
            <IconTile icon={SealCheck} tone="green" size={44} />
            <div className="grow">
              <div className="t-headline">انتهت محاضرات اليوم</div>
              <div className="t-footnote ink-2">
                {tomorrowFirst ? `أول محاضرة ${sameDay(nextDay.date, new Date(t.getTime() + 86400000)) ? 'غداً' : `يوم ${fmtWeekday(nextDay.date)}`}: ${tomorrowFirst.title} · ${fmtTime(tomorrowFirst.start)} · القاعة ${tomorrowFirst.room}` : 'لا محاضرات قادمة'}
              </div>
            </div>
          </div>
        )}
        {agenda.length > 0 && (
          <div className="hm-agenda">
            {agenda.map((a) => {
              const past = day.isToday && a.end <= t
              const isNow = day.isToday && a.start <= t && a.end > t
              const isFocus = focus?.id === a.id
              return (
                <Pressable
                  key={a.id}
                  feedback="dim"
                  className={['hm-agenda-row', past ? 'is-past' : '', isNow ? 'is-now' : '', a.kind === 'exam' ? 'is-exam' : '', isFocus ? 'is-focus' : ''].join(' ')}
                  onPress={() => (a.exam ? nav.push('examDetail', { id: a.exam.id }) : nav.push('course', { code: a.code }))}
                  aria-label={`${KIND_AR[a.kind]} ${a.title} ${fmtTime(a.start)}`}
                >
                  <span className="hm-agenda-time num">{fmtTime(a.start)}</span>
                  <span className="hm-agenda-dot" aria-hidden>
                    {past ? <Check size={9} weight="bold" /> : null}
                  </span>
                  <span className="hm-agenda-name ellipsis">
                    {a.kind === 'exam' ? 'اختبار ' : ''}
                    {a.title}
                  </span>
                  <span className="hm-agenda-room num">{a.room}</span>
                </Pressable>
              )
            })}
          </div>
        )}
      </div>
    </motion.section>
  )
}

function ClassFocus({ item, isNow, now, weekendLabel }: { item: AgendaItem; isNow: boolean; now: Date; weekendLabel: boolean }) {
  const total = item.end.getTime() - item.start.getTime()
  const elapsed = Math.max(0, Math.min(1, (now.getTime() - item.start.getTime()) / total))
  const KindIcon = item.kind === 'lab' ? Flask : ChalkboardTeacher
  const minutes = Math.round(total / 60000)
  // smart attendance (simulated) — only for today's classes, from the academic feature
  const slot = !weekendLabel && item.session ? slotFor(item.session, item.start, now) : null
  return (
    <div className="hm-class-focus">
      <div className="row between">
        {isNow ? (
          <span className="hm-tag hm-tag-now">
            <StatusDot tone="green" pulse /> الآن
          </span>
        ) : (
          <span className="hm-tag hm-tag-next">{weekendLabel ? `أول محاضرة · ${fmtWeekday(item.start)}` : 'التالية'}</span>
        )}
        <span className="t-footnote ink-2 num">{fmtRange(item.start, item.end)}</span>
      </div>
      <div className="hm-class-title">{item.title}</div>
      <div className="hm-class-meta">
        <span className="row" style={{ gap: 4 }}>
          <KindIcon size={14} weight="duotone" />
          <span className="en">{item.code}</span> · {KIND_AR[item.kind]}
        </span>
        <span className="hm-sep" />
        <span>{plural(minutes, ['دقيقة', 'دقيقتان', 'دقائق', 'دقيقة'])}</span>
      </div>
      {isNow ? (
        <div className="hm-class-progress">
          <ProgressBar value={elapsed} tone="green" height={6} />
          <span className="t-caption ink-2">تنتهي بعد {fmtDuration(item.end.getTime() - now.getTime())}</span>
        </div>
      ) : (
        <div className="t-footnote c-tint w6">{weekendLabel ? `يوم ${fmtWeekday(item.start)} ${fmtDayMonth(item.start)} · ${fmtTime(item.start)}` : `تبدأ ${fmtRelative(item.start, now)}`}</div>
      )}
      <div className="hm-class-room">
        <span className="hm-room-badge">
          <MapPin size={16} weight="fill" />
          <span>
            <span className="t-caption ink-3">القاعة</span>
            <span className="hm-room-code num">{item.room}</span>
          </span>
        </span>
        <div className="grow t-footnote ink-2">{roomLine(item.room)}</div>
        <Button variant="tinted" size="sm" icon={NavigationArrow} onPress={() => nav.push('room', { code: item.room })}>
          خذني للقاعة
        </Button>
      </div>
      {slot && <CheckInStrip slot={slot} />}
    </div>
  )
}

/* -------------------------------- Coming up ------------------------------- */
function DateTile({ date, tone = 'gold' }: { date: Date; tone?: 'gold' | 'green' | 'blue' }) {
  return (
    <span className={`hm-datetile is-${tone}`} aria-hidden>
      <span className="hm-datetile-m">{new Intl.DateTimeFormat('ar-SA-u-nu-latn-ca-gregory', { month: 'short' }).format(date)}</span>
      <span className="hm-datetile-d num">{date.getDate()}</span>
    </span>
  )
}

function ComingUp({ exams, now }: { exams: ExamInfo[]; now: Date }) {
  const nextExam = exams.find((e) => !sameDay(e.start, now) && e.start > now)
  const fin = useFinance()
  const next = fin.next
  const days = next ? daysUntil(next.due, now) : 0
  const inReview = next?.status === 'review'
  return (
    <motion.section {...fadeUp(11)}>
      <SectionHeader title="قريباً" sub="اختبارك القادم والتزاماتك المالية" />
      <div className="col" style={{ gap: 12 }}>
        {nextExam && (
          <ListGroup>
            <ListRow
              leading={<DateTile date={nextExam.start} />}
              title={`اختبار ${nextExam.title}`}
              subtitle={`${fmtWeekday(nextExam.start)} · ${fmtTime(nextExam.start)} · القاعة ${nextExam.room}`}
              value={relDays(nextExam.start, now)}
              onPress={() => nav.push('examDetail', { id: nextExam.id })}
            />
          </ListGroup>
        )}
        <Pressable className="card card-pad hm-fee" onPress={() => nav.push('finance')} aria-label="الرسوم الدراسية">
          <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
            <IconTile icon={fin.settled ? CheckCircle : Wallet} tone="green" size={40} />
            <div className="grow">
              <div className="row between" style={{ alignItems: 'baseline' }}>
                <span className="t-headline">{fin.settled || !next ? 'رسوم الفصل' : next.title}</span>
                <span className="hm-fee-amount num">{fin.settled || !next ? fmtSAR(FEE.after) : fmtSAR(next.amount - next.covered)}</span>
              </div>
              <div className="t-footnote ink-2">
                {fin.settled || !next ? (
                  <span className="c-green w6">مسددة بالكامل — لا مانع مالي من تنزيل جدول الفصل التالي</span>
                ) : inReview ? (
                  <span className="c-orange w6">أرسلت إثبات السداد — بانتظار اعتماد الإدارة المالية</span>
                ) : (
                  <>
                    يستحق {fmtWeekday(next.due)}، {fmtDayMonth(next.due)} · <span className={days <= 3 ? 'c-red w6' : 'c-orange w6'}>{days < 0 ? 'متأخر' : daysLabel(days)}</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="hm-fee-bar">
            <ProgressBar value={fin.pct} tone="green" height={6} />
            <div className="row between t-caption ink-3">
              <span>
                مدفوع <b className="num ink-2">{fmtSAR(fin.paid)}</b> من <span className="num">{fmtSAR(FEE.after)}</span>
              </span>
              <span className="row" style={{ gap: 4 }}>
                <OfficialTag compact source={FEE_SOURCE} />
                <DemoTag label="تجريبي" />
              </span>
            </div>
          </div>
        </Pressable>
      </div>
    </motion.section>
  )
}

/* ------------------------------- Announcements ---------------------------- */
function Announcements({ now }: { now: Date }) {
  const read = useReadIds()
  const top = useMemo(() => {
    const list = notices()
    return [...list].sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent) || b.at.getTime() - a.at.getTime()).slice(0, 2)
  }, [])
  return (
    <motion.section {...fadeUp(12)}>
      <SectionHeader title="إعلانات مهمة" action="عرض الكل" onAction={() => nav.push('notifications')} />
      <div className="list-group">
        {top.map((n) => {
          const meta = NOTICE_META[n.kind]
          const unread = !read.includes(n.id)
          return (
            <Pressable key={n.id} feedback="none" className={['hm-notice', n.urgent ? 'is-urgent' : ''].join(' ')} onPress={() => openNotice(n)}>
              <IconTile icon={meta.icon} tone={n.urgent ? 'red' : meta.tone} size={36} />
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="row between" style={{ gap: 8, alignItems: 'baseline' }}>
                  <span className="hm-notice-title">{n.title}</span>
                  <span className="t-caption ink-3 nowrap">{noticeTime(n.at, now)}</span>
                </div>
                <div className="t-footnote ink-2 clamp-2">{n.body}</div>
                {n.urgent && (
                  <span className="hm-urgent">
                    <span className="hm-urgent-dot" /> عاجل
                  </span>
                )}
              </div>
              {unread && <span className="hm-unread" aria-label="غير مقروء" />}
            </Pressable>
          )
        })}
      </div>
    </motion.section>
  )
}

/* ---------------------------------- Tasks --------------------------------- */
const TASK_ICON: Record<StudentTask['kind'], Icon> = { assignment: Notepad, lab: Flask, survey: ClipboardText, admin: UsersThree }
const TASK_VERB: Record<StudentTask['kind'], string> = { assignment: 'التسليم', lab: 'التسليم', survey: 'تُغلق', admin: 'الموعد' }

/** «التسليم اليوم 11:59 م» · «التسليم غداً 12:00 م» · «الموعد الخميس» · «تُغلق بعد 8 أيام». */
function taskDue(t: StudentTask, now: Date) {
  if (t.due.getTime() <= now.getTime()) return 'انتهى الموعد'
  const verb = TASK_VERB[t.kind]
  const rd = relDays(t.due, now)
  if (rd === 'اليوم' || rd === 'غداً') return `${verb} ${rd} ${fmtTime(t.due)}`
  const n = Math.round((new Date(t.due).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 86400000)
  return n <= 6 ? `${verb} ${fmtWeekday(t.due)}` : `${verb} ${rd}`
}

function Tasks({ now }: { now: Date }) {
  const tasks = useMemo(() => studentTasks().sort((a, b) => a.due.getTime() - b.due.getTime()), [])
  const done = useTasksDone()
  const doneCount = tasks.filter((t) => done.includes(t.id)).length
  const ordered = [...tasks].sort((a, b) => Number(done.includes(a.id)) - Number(done.includes(b.id)))
  return (
    <motion.section {...fadeUp(13)}>
      <SectionHeader title="مهامي الأكاديمية" sub={doneCount === tasks.length ? 'أنجزت كل مهامك — عمل رائع' : `أنجزت ${doneCount} من ${tasks.length} · رتّبناها حسب الموعد`} />
      <div className="list-group hm-tasks">
        {ordered.map((t) => {
          const isDone = done.includes(t.id)
          const ms = t.due.getTime() - now.getTime()
          const soon = ms < 36 * 3600000
          const TI = TASK_ICON[t.kind]
          return (
            <motion.div layout key={t.id} transition={{ type: 'spring', stiffness: 420, damping: 36 }}>
              <Pressable feedback="none" className={['hm-task', isDone ? 'is-done' : ''].join(' ')} onPress={() => toggleTask(t.id)} role="checkbox" aria-checked={isDone} aria-label={t.title}>
                <span className="hm-check">
                  <motion.span className="hm-check-fill" initial={false} animate={{ scale: isDone ? 1 : 0, opacity: isDone ? 1 : 0 }} transition={{ type: 'spring', stiffness: 520, damping: 26 }}>
                    <Check size={13} weight="bold" />
                  </motion.span>
                </span>
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="hm-task-title">{t.title}</div>
                  <div className="hm-task-sub">
                    <TI size={13} weight="duotone" />
                    {t.course && <span className="en">{t.course}</span>}
                    {t.course && <span>·</span>}
                    {isDone ? <span>مكتملة</span> : <span className={soon ? 'c-orange w6' : ''}>{taskDue(t, now)}</span>}
                  </div>
                </div>
              </Pressable>
            </motion.div>
          )
        })}
      </div>
    </motion.section>
  )
}

/* ------------------------------ Events carousel --------------------------- */
const EVENT_TONE: Record<CampusEvent['tone'], string> = {
  blue: 'var(--tint)',
  gold: 'var(--gold)',
  teal: 'var(--teal)',
  green: 'var(--green)',
  indigo: 'var(--indigo)',
  orange: 'var(--orange)',
}

function eventPlace(e: CampusEvent) {
  if (e.placeId) return placeById(e.placeId)?.name ?? 'الحرم الجامعي'
  if (e.room) return `القاعة ${e.room} · مبنى ${e.room[0]}`
  return 'الحرم الجامعي'
}

function EventsCarousel({ now }: { now: Date }) {
  const events = useMemo(() => campusEvents().sort((a, b) => a.start.getTime() - b.start.getTime()), [])
  return (
    <motion.section {...fadeUp(14)}>
      <SectionHeader title="فعاليات الحرم" sub={<span className="row" style={{ gap: 6 }}>ورش وندوات وأنشطة هذا الشهر <DemoTag /></span>} action="الكل" onAction={() => nav.push('events')} />
      <div className="hscroll hm-events">
        {events.map((e) => {
          const fill = e.registered / e.seats
          const left = e.seats - e.registered
          return (
            <Pressable key={e.id} className="hm-event" onPress={() => nav.push('event', { id: e.id })} style={{ ['--ev' as any]: EVENT_TONE[e.tone] }} aria-label={e.title}>
              <div className="hm-event-head">
                <span className="hm-event-date">
                  <span className="hm-event-day num">{e.start.getDate()}</span>
                  <span className="hm-event-month">{new Intl.DateTimeFormat('ar-SA-u-nu-latn-ca-gregory', { month: 'long' }).format(e.start)}</span>
                </span>
                <span className="hm-event-cat">{EVENT_CATEGORY_AR[e.category]}</span>
              </div>
              <div className="hm-event-title clamp-2">{e.title}</div>
              <div className="hm-event-meta">
                <span className="row" style={{ gap: 4 }}>
                  <CalendarStar size={13} weight="duotone" />
                  {sameDay(e.start, new Date(now.getTime() + 86400000)) ? 'غداً' : fmtWeekday(e.start)} · {fmtTime(e.start)}
                </span>
                <span className="row ellipsis" style={{ gap: 4 }}>
                  {e.placeId === 'cafeteria' ? <Coffee size={13} weight="duotone" /> : <MapPin size={13} weight="duotone" />}
                  <span className="ellipsis">{eventPlace(e)}</span>
                </span>
              </div>
              <div className="hm-event-seats">
                <div className="hm-event-track">
                  <span style={{ width: `${Math.round(fill * 100)}%` }} />
                </div>
                <span className={['t-caption', left <= 5 ? 'c-red w6' : 'ink-3'].join(' ')}>{left <= 0 ? 'اكتمل العدد' : left <= 5 ? `باقي ${plural(left, ['مقعد واحد', 'مقعدان', 'مقاعد', 'مقعداً'])}` : `${e.registered} مسجّل من ${e.seats}`}</span>
              </div>
            </Pressable>
          )
        })}
      </div>
    </motion.section>
  )
}

/* ---------------------------- Progress snapshot --------------------------- */
function ProgressSnapshot() {
  const done = useTasksDone()
  const total = studentTasks().length
  const doneCount = Math.min(total, done.length)
  const rows = [
    { color: 'var(--gold-bright)', label: 'التقدم نحو التخرج', value: `${Math.round(PROGRESS.percent * 100)}%`, sub: `${PROGRESS.completed} من ${PROGRESS.total} ساعة` },
    { color: 'var(--tint)', label: 'نسبة الحضور', value: `${Math.round(ATTENDANCE_RATE * 100)}%`, sub: 'الحد الأدنى 75%' },
    { color: 'var(--teal)', label: 'مهام هذا الأسبوع', value: `${doneCount}/${total}`, sub: doneCount === total ? 'مكتملة' : `${total - doneCount} متبقية` },
  ]
  return (
    <motion.section {...fadeUp(15)}>
      <SectionHeader title="تقدّمك" sub={<span className="row" style={{ gap: 6 }}>{STUDENT.levelName} · {STUDENT.program.replace('برنامج ', '')}</span>} />
      <Pressable className="card card-pad hm-progress" onPress={() => nav.push('academic')} aria-label="السجل الأكاديمي">
        <ActivityRings values={[PROGRESS.percent, ATTENDANCE_RATE, total ? doneCount / total : 0]} size={112} stroke={11} />
        <div className="hm-progress-rows">
          {rows.map((r) => (
            <div key={r.label} className="hm-progress-row">
              <span className="hm-legend" style={{ background: r.color }} />
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="t-footnote ink-2">{r.label}</div>
                <div className="row" style={{ gap: 6, alignItems: 'baseline' }}>
                  <span className="hm-progress-val num">{r.value}</span>
                  <span className="t-caption ink-3">{r.sub}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Pressable>
      <div className="row between hm-progress-foot">
        <span className="row" style={{ gap: 6 }}>
          <DemoTag />
          <span className="t-caption ink-3">المعدل التراكمي {PROGRESS.gpa.toFixed(2)} من 5</span>
        </span>
        <Pressable feedback="dim" className="link-btn t-subhead" onPress={() => nav.push('academic')}>
          السجل الأكاديمي
        </Pressable>
      </div>
    </motion.section>
  )
}

