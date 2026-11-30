import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  IdentificationCard, DeviceMobile, BatteryHigh, WifiHigh, MapPin, BellSlash, CheckCircle, CircleNotch, Lock, LockOpen, Timer, Flag, CaretLeft, CaretRight,
  SquaresFour, X, Check, ListChecks, SignOut, Flask, Megaphone, Pause, Play, PlusCircle, StopCircle, Monitor, ShieldWarning, PaperPlaneTilt, Copy, SealCheck,
  HourglassHigh, ArrowCounterClockwise, Warning, Hourglass, Exam as ExamIcon, UserCheck,
} from '@phosphor-icons/react'
import { nav, examRemainingSec, store, useStore } from '@/app/store'
import { useParams, useRoute } from '@/app/route'
import { Screen, ListGroup, ListRow, Card, Button, Toggle, StatusDot, Sheet, Pressable, Badge, Notice, OfficialTag, DemoTag, EmptyState, Pass, useNow, useTimeout } from '@/ui'
import { STUDENT } from '@/data/student'
import { fmtClock, fmtTime } from '@/lib/time'
import { plural } from '@/lib/arabic'
import { examInfo, PROCTOR, ruleById, type TimetableExam } from './data'
import { NET_QUESTIONS, OPTION_LETTERS, type ExamQuestion } from './questions'
import { QText, SimPill, SecureInfoLink, plainText } from './parts'
import { student, proctor, getCohort, useCohort, useExamWatchdog, useLightStatusBar, useNoteAt, useSubmitReason, confirmationCode, answeredCount, Q_TOTAL } from './session'

const qCount = (n: number) => plural(n, ['سؤال واحد', 'سؤالان', 'أسئلة', 'سؤالاً'])

/* ============================================================================
   examSession — full-screen modal: pre-check → activation → exam → receipt.
   ========================================================================== */
export function ExamSession() {
  useExamWatchdog()
  const { id = 'net', demo = false } = useParams<{ id?: string; demo?: boolean }>()
  const exam = examInfo(id)
  const status = useStore((s) => s.exam.status)
  const [activating, setActivating] = useState(false)

  // Presenter mode (`demo: true`): always land on a usable pre-check, even after a rehearsal
  // that submitted / ended the exam or left the session paused.
  useLayoutEffect(() => {
    if (!demo || id !== 'net') return
    const ex = store.get().exam
    const c = getCohort()
    if (ex.status === 'submitted' || ex.status === 'ended' || c.phase === 'ended') proctor.reset()
    else if (c.phase === 'paused' && (ex.status === 'scheduled' || ex.status === 'checkin')) proctor.resume()
  }, [demo, id])

  if (id !== 'net' || !exam)
    return (
      <Screen title="الاختبار الرقمي">
        <EmptyState
          icon={ExamIcon}
          title="لم يُفتح هذا الاختبار بعد"
          message={exam ? `يُتاح الدخول إلى «${exam.title}» عند سماح المراقب في موعده. العرض التجريبي متاح لاختبار «شبكات الحاسب» اليوم.` : 'العرض التجريبي متاح لاختبار «شبكات الحاسب» اليوم.'}
          action={
            <div className="row" style={{ gap: 8, marginTop: 6 }}>
              <Button variant="gray" onPress={() => nav.dismiss()}>
                إغلاق
              </Button>
              <Button
                icon={Lock}
                onPress={() => {
                  nav.dismiss()
                  window.setTimeout(() => nav.present('examSession', { id: 'net' }), 380)
                }}
              >
                جرّب الاختبار التجريبي
              </Button>
            </div>
          }
        />
      </Screen>
    )

  if (activating) return <Activation durationMin={exam.durationMin} onDone={() => setActivating(false)} />
  if (status === 'scheduled' || status === 'checkin')
    return (
      <PreCheck
        exam={exam}
        demo={!!demo}
        onStart={() => {
          student.start(exam.durationMin * 60)
          setActivating(true)
        }}
      />
    )
  if (status === 'live' || status === 'paused') return <Runner />
  return <Receipt exam={exam} />
}

/** "9:16:49 ص" */
function fmtTimeSec(d: Date) {
  const h = d.getHours() % 12 === 0 ? 12 : d.getHours() % 12
  return `${h}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')} ${d.getHours() < 12 ? 'ص' : 'م'}`
}

/* ================================ Pre-check =============================== */
const checksFor = (exam: TimetableExam) => [
  { icon: IdentificationCard, title: 'الهوية', value: STUDENT.fullName },
  { icon: DeviceMobile, title: 'جهاز مُدار', value: 'شرط فعلي · محاكاة' },
  { icon: BatteryHigh, title: 'البطارية', value: '86% — كافية' },
  { icon: WifiHigh, title: 'الشبكة', value: 'BPC-Exams' },
  { icon: MapPin, title: 'المقعد', value: `القاعة ${exam.room} · ${exam.seat}` },
  { icon: BellSlash, title: 'الإشعارات', value: 'تُكتم حتى التسليم' },
]

function PreCheck({ exam, demo, onStart }: { exam: TimetableExam; demo: boolean; onStart: () => void }) {
  const cohort = useCohort()
  const { route, presentation } = useRoute()
  const checks = checksFor(exam)
  const [step, setStep] = useState(0)
  const [approvedAt, setApprovedAt] = useState<number | null>(null)
  // presenter mode: the pledge is pre-accepted so «ابدأ الاختبار» is one tap away
  const [pledge, setPledge] = useState(demo)
  const checksDone = step >= checks.length

  useEffect(() => {
    // only the live modal checks in (not a copy that is animating out after «إعادة ضبط العرض»)
    const live = presentation !== 'modal' || store.get().modals.some((m) => m.key === route.key)
    if (live) student.checkin()
    return () => student.leaveCheckin()
  }, [])
  useEffect(() => {
    if (checksDone) return
    const t = window.setTimeout(() => setStep((s) => s + 1), demo ? (step === 0 ? 140 : 70) : step === 0 ? 450 : 260)
    return () => window.clearTimeout(t)
  }, [step, checksDone])
  // the proctor "approves" after the device checks (≈ instantly in presenter mode or when the session is open)
  useTimeout(() => setApprovedAt(Date.now()), checksDone && !approvedAt && cohort.phase !== 'paused' && cohort.phase !== 'ended' ? (demo ? 80 : cohort.phase === 'open' ? 500 : 1500) : null)

  const close = () => {
    student.leaveCheckin()
    nav.dismiss()
  }
  const blocked = cohort.phase === 'paused' || cohort.phase === 'ended'
  const ready = checksDone && !!approvedAt && pledge && !blocked
  const label = !checksDone ? 'جارٍ التحقق من الجهاز…' : blocked ? (cohort.phase === 'ended' ? 'انتهت جلسة الاختبار' : 'الجلسة متوقفة مؤقتاً') : !approvedAt ? 'بانتظار سماح المراقب…' : !pledge ? 'فعّل التعهد أعلاه للمتابعة' : 'ابدأ الاختبار'
  const done = Math.min(step, checks.length)

  return (
    <Screen
      title="الدخول إلى الاختبار"
      compact
      onBack={close}
      footer={
        <div className="ex-footer">
          <div className={['ex-pc-pledge', pledge ? 'is-on' : ''].join(' ')}>
            <span className="ex-pc-pledge-icon">
              <UserCheck size={18} weight={pledge ? 'fill' : 'bold'} />
            </span>
            <span className="grow ex-pc-pledge-text">
              أتعهد بالالتزام بتعليمات الاختبار وإرشادات المراقب، وعدم استخدام مواد أو أجهزة غير مسموحة.
            </span>
            <Toggle checked={pledge} onChange={setPledge} label="التعهد بالالتزام بتعليمات الاختبار" />
          </div>
          <Button full size="lg" icon={ready ? Lock : undefined} disabled={!ready} loading={!checksDone} onPress={onStart}>
            {label}
          </Button>
          <div className="ex-footer-note">
            يُفعَّل وضع الاختبار الآمن عند البدء <SimPill />
          </div>
        </div>
      }
    >
      <Pass tone="night" className="ex-pc-pass">
        <div className="ex-pc-pass-row">
          <motion.span className="ex-pc-lock" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 22 }}>
            <Lock size={24} weight="fill" />
          </motion.span>
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="ex-pass-eyebrow">وضع الاختبار الآمن</div>
            <div className="ex-pc-title">{exam.title}</div>
            <div className="ex-pass-sub">
              <span className="en">{exam.code}</span>
              <span className="ex-dot" />
              <span>{exam.type}</span>
            </div>
          </div>
          <SimPill dark />
        </div>
        <div className="ex-pc-facts">
          <span>
            <b className="num">{exam.durationMin}</b> دقيقة
          </span>
          <span>
            <b className="num">{Q_TOTAL}</b> سؤالاً
          </span>
          <span>
            القاعة <b className="num">{exam.room}</b>
          </span>
          <span>
            المقعد <b className="num">{exam.seat}</b>
          </span>
        </div>
      </Pass>

      <Card className="ex-pc-checkcard">
        <div className="row between">
          <span className="t-subhead w7">التحقق قبل البدء</span>
          <span className={['ex-pc-count', checksDone ? 'is-done' : ''].join(' ')}>
            {checksDone ? <CheckCircle size={14} weight="fill" /> : <CircleNotch size={13} weight="bold" className="ex-spin" />}
            <span className="num">
              {done}/{checks.length}
            </span>
          </span>
        </div>
        <div className="ex-pc-checks">
          {checks.map((c, i) => {
            const state = i < step ? 'done' : i === step ? 'run' : 'wait'
            const I = c.icon
            return (
              <div key={c.title} className={['ex-pc-check', `is-${state}`].join(' ')}>
                <span className="ex-pc-check-icon">
                  <I size={16} weight="bold" />
                </span>
                <span className="grow" style={{ minWidth: 0 }}>
                  <span className="ex-pc-check-t">{c.title}</span>
                  <span className="ex-pc-check-v">{c.value}</span>
                </span>
                <span className={['ex-pc-state', `is-${state}`].join(' ')}>
                  {state === 'done' ? <CheckCircle size={18} weight="fill" /> : state === 'run' ? <CircleNotch size={16} weight="bold" className="ex-spin" /> : <span className="ex-pc-wait" />}
                </span>
              </div>
            )
          })}
        </div>
      </Card>

      <Card className="ex-proctor">
        <span className={['ex-proctor-dot', blocked ? 'is-red' : approvedAt ? 'is-green' : checksDone ? 'is-orange' : 'is-slate'].join(' ')}>
          {blocked ? (
            cohort.phase === 'ended' ? <StopCircle size={20} weight="fill" /> : <Pause size={18} weight="fill" />
          ) : approvedAt ? (
            <motion.span initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 20 }} style={{ display: 'grid' }}>
              <SealCheck size={21} weight="fill" />
            </motion.span>
          ) : (
            <StatusDot tone={checksDone ? 'orange' : 'slate'} pulse={checksDone} />
          )}
        </span>
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="t-subhead w6">
            {cohort.phase === 'ended' ? 'انتهت جلسة الاختبار' : cohort.phase === 'paused' ? 'أوقف المراقب الجلسة مؤقتاً' : approvedAt ? 'سمح مراقب القاعة بالدخول' : checksDone ? 'بانتظار سماح مراقب القاعة…' : 'جلسة المراقبة'}
          </div>
          <div className="t-caption ink-3">
            {approvedAt && !blocked ? `الساعة ${fmtTime(new Date(approvedAt))}` : PROCTOR.role} · القاعة <span className="num">{exam.room}</span>
          </div>
        </div>
        {cohort.phase === 'ended' ? (
          <Button size="sm" variant="tinted" icon={ArrowCounterClockwise} onPress={() => proctor.reset()}>
            إعادة العرض
          </Button>
        ) : cohort.phase === 'paused' ? (
          <Button size="sm" variant="tinted" icon={Play} onPress={() => proctor.resume()}>
            استئناف
          </Button>
        ) : (
          <Badge tone="slate">محاكاة</Badge>
        )}
      </Card>

      <div className="ex-pc-explain">
        <div className="t-footnote ink-2">
          في التطبيق الفعلي على أجهزة مُدارة (MDM) يُقفل الجهاز على التطبيق حتى التسليم، وتُكتم الإشعارات، ويُبلَّغ المراقب بأي محاولة للخروج. <b className="w6">ما تراه هنا محاكاة.</b>
        </div>
        <SecureInfoLink />
      </div>

      <OfficialPledgeNote />
    </Screen>
  )
}

function OfficialPledgeNote() {
  const r = ruleById('proctor')
  return (
    <div className="ex-pledge-note">
      <OfficialTag compact source={`${r.src.doc} — ${r.ref}`} /> «{r.text}»
      <span className="ex-pledge-ref">
        {r.src.doc} · {r.ref}
      </span>
    </div>
  )
}

/* =============================== Activation =============================== */
const RING_C = 2 * Math.PI * 58

function Activation({ durationMin, onDone }: { durationMin: number; onDone: () => void }) {
  useLightStatusBar(true)
  const [locked, setLocked] = useState(false)
  useTimeout(() => setLocked(true), 850)
  useTimeout(onDone, 2900)
  return (
    <motion.div className="exa" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }} role="status" aria-live="assertive">
      <div className="exa-center">
        <div className="exa-lock">
          <svg width="132" height="132" viewBox="0 0 132 132" aria-hidden>
            <circle cx="66" cy="66" r="58" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="5" />
            <motion.circle cx="66" cy="66" r="58" fill="none" stroke="var(--gold-bright)" strokeWidth="5" strokeLinecap="round" strokeDasharray={RING_C} initial={{ strokeDashoffset: RING_C }} animate={{ strokeDashoffset: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} transform="rotate(-90 66 66)" />
          </svg>
          <AnimatePresence mode="wait">
            <motion.span key={locked ? 'l' : 'u'} className="exa-lock-icon" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 20 }}>
              {locked ? <Lock size={52} weight="fill" /> : <LockOpen size={52} weight="fill" />}
            </motion.span>
          </AnimatePresence>
        </div>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: locked ? 1 : 0, y: locked ? 0 : 8 }} transition={{ duration: 0.4 }} className="exa-text">
          <div className="exa-title">تم تفعيل وضع الاختبار الآمن</div>
          <SimPill dark label="محاكاة — لا يُقفل الجهاز فعلياً" />
          <ul className="exa-list">
            {['قفل الجهاز على التطبيق (يتطلب جهازاً مُداراً)', 'كتم الإشعارات حتى التسليم', 'مراقب القاعة متصل بجلستك'].map((t, i) => (
              <motion.li key={t} initial={{ opacity: 0, x: -8 }} animate={{ opacity: locked ? 1 : 0, x: locked ? 0 : -8 }} transition={{ delay: 0.25 + i * 0.12 }}>
                <CheckCircle size={17} weight="fill" /> {t}
              </motion.li>
            ))}
          </ul>
        </motion.div>
      </div>
      <motion.div className="exa-foot" initial={{ opacity: 0 }} animate={{ opacity: locked ? 1 : 0 }} transition={{ delay: 0.7 }}>
        <Timer size={16} weight="bold" /> بدأ المؤقت · {plural(durationMin, ['دقيقة', 'دقيقتان', 'دقائق', 'دقيقة'])} · بالتوفيق
      </motion.div>
    </motion.div>
  )
}

/* ================================= Runner ================================= */
function Runner() {
  const e = useStore((s) => s.exam)
  const now = useNow(500)
  const noteAt = useNoteAt()
  const [view, setView] = useState<'questions' | 'review'>('questions')
  const [dir, setDir] = useState(1)
  const [gridOpen, setGridOpen] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const [violation, setViolation] = useState<{ t: number; kind: 'leave-attempt' | 'focus-lost' } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [flash, setFlash] = useState(0)
  const bodyRef = useRef<HTMLDivElement>(null)
  const prevExtra = useRef(e.extraSec)
  const lastViolation = useRef(0)

  const i = e.current
  const q = NET_QUESTIONS[i]
  const rem = examRemainingSec(e, now.getTime())
  const answered = answeredCount(e)
  const paused = e.status === 'paused'

  // admin extended the time → toast + flash the timer
  useEffect(() => {
    const delta = e.extraSec - prevExtra.current
    prevExtra.current = e.extraSec
    if (delta > 0) {
      nav.toast({ title: `تمت إضافة ${plural(Math.round(delta / 60), ['دقيقة', 'دقيقتين', 'دقائق', 'دقيقة'])}`, body: 'مدّد مراقب القاعة وقت الاختبار', tone: 'success' })
      setFlash((f) => f + 1)
    }
  }, [e.extraSec])

  // admin message → toast
  const firstNote = useRef(noteAt)
  useEffect(() => {
    if (noteAt && noteAt !== firstNote.current && e.adminNote) nav.toast({ title: 'رسالة من المراقب', body: e.adminNote, tone: 'info' })
  }, [noteAt])

  // leaving attempts: demo control + real tab/window switches
  const registerViolation = (kind: 'leave-attempt' | 'focus-lost') => {
    const t = Date.now()
    if (t - lastViolation.current < 1500) return
    lastViolation.current = t
    student.violation(kind)
    setViolation({ t, kind })
  }
  useEffect(() => {
    if (e.status !== 'live') return
    const onVis = () => document.visibilityState === 'hidden' && registerViolation('focus-lost')
    const onBlur = () => registerViolation('focus-lost')
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('blur', onBlur)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('blur', onBlur)
    }
  }, [e.status])

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 })
  }, [i, view])

  const go = (n: number) => {
    setDir(n > i ? 1 : -1)
    student.goTo(n)
    setView('questions')
  }

  const askClose = () =>
    nav.alert({
      title: 'مغادرة شاشة الاختبار؟',
      message: 'في الوضع الآمن الفعلي لا يمكن مغادرة الاختبار قبل التسليم. في هذا العرض سيستمر المؤقت وتبقى إجاباتك محفوظة.',
      actions: [
        { label: 'متابعة الاختبار', style: 'cancel' },
        { label: 'مغادرة مؤقتاً', onPress: () => nav.dismiss() },
        { label: 'إنهاء المحاكاة وإعادة الضبط', style: 'destructive', onPress: () => { proctor.reset(); nav.dismiss() } },
      ],
    })

  const askSubmit = () => {
    const un = Q_TOTAL - answered
    nav.alert({
      title: 'تسليم الاختبار؟',
      message: `أجبت عن ${answered} من ${Q_TOTAL} سؤالاً.${un ? ` لديك ${qCount(un)} بلا إجابة.` : ''} لن تتمكن من تعديل إجاباتك بعد التسليم.`,
      actions: [
        { label: 'إلغاء', style: 'cancel' },
        {
          label: 'تسليم',
          style: 'primary',
          onPress: () => {
            setSubmitting(true)
            window.setTimeout(() => {
              student.submit('student')
              setSubmitting(false)
            }, 1400)
          },
        },
      ],
    })
  }

  const tone = rem <= 60 ? 'danger' : rem <= 300 ? 'warn' : 'normal'
  const flagged = e.flagged.includes(q.id)

  return (
    <div className="exr">
      <header className="exr-top">
        <div className="exr-bar">
          <Pressable feedback="dim" className="exr-close" onPress={askClose} aria-label="مغادرة شاشة الاختبار">
            <X size={16} weight="bold" />
          </Pressable>
          <motion.span key={flash} className={['exr-timer', `is-${tone}`, paused ? 'is-paused' : ''].join(' ')} initial={flash ? { scale: 1.18 } : false} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }} role="timer" aria-label={`الوقت المتبقي ${fmtClock(rem)}`}>
            {paused ? <Pause size={15} weight="fill" /> : <Timer size={15} weight="bold" />}
            <span className="num" dir="ltr">{fmtClock(rem)}</span>
          </motion.span>
          <span className="exr-lock" title="وضع الاختبار الآمن — محاكاة">
            <Lock size={13} weight="fill" />
            <span>وضع آمن</span>
            <SimPill />
          </span>
        </div>
        <div className="exr-seg" role="list" aria-label="تقدم الإجابة">
          {NET_QUESTIONS.map((qq, n) => (
            <button
              key={qq.id}
              role="listitem"
              aria-label={`السؤال ${n + 1}`}
              className={['exr-seg-i', e.answers[qq.id] ? 'is-ans' : '', e.flagged.includes(qq.id) ? 'is-flag' : '', n === i && view === 'questions' ? 'is-cur' : ''].join(' ')}
              onClick={() => go(n)}
            />
          ))}
        </div>
        <div className="exr-sub">
          <span>
            {view === 'review' ? 'مراجعة قبل التسليم' : (
              <>
                السؤال <b className="num">{i + 1}</b> من <span className="num">{Q_TOTAL}</span>
              </>
            )}
          </span>
          <span className="ink-3">
            أُجيب <span className="num">{answered}</span>/<span className="num">{Q_TOTAL}</span>
          </span>
          <Pressable feedback="dim" className="exr-grid-btn" onPress={() => setGridOpen(true)} aria-label="كل الأسئلة">
            <SquaresFour size={17} weight="bold" /> الأسئلة
          </Pressable>
        </div>
      </header>

      <div className="exr-body" ref={bodyRef}>
        <AnimatePresence>
          {e.adminNote && (
            <motion.div className="exr-note" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0, marginBottom: 0 }}>
              <span className="exr-note-icon">
                <Megaphone size={18} weight="fill" />
              </span>
              <div className="grow">
                <div className="t-caption w6 c-tint">رسالة من المراقب{noteAt ? ` · ${fmtTime(new Date(noteAt))}` : ''}</div>
                <div className="t-subhead">{e.adminNote}</div>
              </div>
              <Pressable feedback="dim" className="exr-note-x" onPress={() => student.dismissNote()} aria-label="إخفاء الرسالة">
                <X size={14} weight="bold" />
              </Pressable>
            </motion.div>
          )}
        </AnimatePresence>

        {view === 'questions' ? <QuestionCard key={q.id} q={q} index={i} dir={dir} selected={e.answers[q.id]} flagged={flagged} /> : <Review onJump={go} />}

        <div className="exr-demo">
          <span className="exr-demo-label">
            <Flask size={12} weight="fill" /> أدوات العرض التجريبي
          </span>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Pressable feedback="scale" className="exr-demo-btn" onPress={() => registerViolation('leave-attempt')}>
              <SignOut size={15} weight="bold" /> محاولة الخروج من التطبيق
            </Pressable>
            <Pressable feedback="scale" className="exr-demo-btn" onPress={() => setToolsOpen(true)}>
              <Monitor size={15} weight="bold" /> أوامر المراقب
            </Pressable>
          </div>
        </div>
      </div>

      <footer className="exr-foot">
        {view === 'questions' ? (
          <>
            <Button variant="gray" size="md" icon={CaretRight} disabled={i === 0} onPress={() => go(i - 1)}>
              السابق
            </Button>
            <Pressable feedback="scale" className={['exr-flag', flagged ? 'is-on' : ''].join(' ')} onPress={() => student.toggleFlag(q.id)} aria-pressed={flagged} aria-label={flagged ? 'إزالة علامة المراجعة' : 'تعليم للمراجعة'}>
              <Flag size={19} weight={flagged ? 'fill' : 'bold'} />
              <span>{flagged ? 'معلّم' : 'علّم'}</span>
            </Pressable>
            {i < Q_TOTAL - 1 ? (
              <Button size="md" iconEnd={CaretLeft} onPress={() => go(i + 1)}>
                التالي
              </Button>
            ) : (
              <Button size="md" icon={ListChecks} onPress={() => setView('review')}>
                المراجعة
              </Button>
            )}
          </>
        ) : (
          <>
            <Button variant="gray" size="md" icon={CaretRight} onPress={() => setView('questions')}>
              الأسئلة
            </Button>
            <Button size="md" icon={PaperPlaneTilt} onPress={askSubmit} className="grow">
              تسليم الاختبار
            </Button>
          </>
        )}
      </footer>

      <Sheet open={gridOpen} onClose={() => setGridOpen(false)} title="كل الأسئلة">
        <Navigator
          onPick={(n) => {
            setGridOpen(false)
            go(n)
          }}
          onReview={() => {
            setGridOpen(false)
            setView('review')
          }}
        />
      </Sheet>

      <Sheet open={toolsOpen} onClose={() => setToolsOpen(false)} title="أدوات العرض التجريبي">
        <DemoTools
          close={() => setToolsOpen(false)}
          onLeave={() => {
            setToolsOpen(false)
            window.setTimeout(() => registerViolation('leave-attempt'), 300)
          }}
        />
      </Sheet>

      <AnimatePresence>{paused && <PausedOverlay key="p" rem={rem} />}</AnimatePresence>
      <AnimatePresence>{violation && !paused && <ViolationOverlay key={violation.t} v={violation} count={e.violations.length} onBack={() => setViolation(null)} />}</AnimatePresence>
      <AnimatePresence>
        {submitting && (
          <motion.div className="exr-submitting" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <CircleNotch size={34} weight="bold" className="ex-spin c-tint" />
            <div className="t-headline">جارٍ حفظ إجاباتك وتسليمها…</div>
            <div className="t-footnote ink-2">لا تغلق التطبيق</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------ Question card ----------------------------- */
function QuestionCard({ q, index, dir, selected, flagged }: { q: ExamQuestion; index: number; dir: number; selected?: string; flagged: boolean }) {
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const pick = (opt: string) => {
    student.answer(q.id, opt)
    setSavedAt(Date.now())
  }
  return (
    <motion.article className="exq" initial={{ opacity: 0, x: dir * -28 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}>
      <div className="exq-meta">
        <span className="exq-num">السؤال {index + 1}</span>
        <Badge tone={q.kind === 'tf' ? 'teal' : 'indigo'}>{q.kind === 'tf' ? 'صح أو خطأ' : 'اختيار من متعدد'}</Badge>
        {flagged && (
          <Badge tone="orange" icon={Flag}>
            للمراجعة
          </Badge>
        )}
        <span className="exq-pts">درجة واحدة</span>
      </div>
      <div className="exq-topic">{q.topic}</div>
      <h2 className="exq-text">
        <QText text={q.text} />
      </h2>

      {q.kind === 'tf' ? (
        <div className="exq-tf">
          {q.options.map((o) => {
            const on = selected === o.id
            const I = o.id === 't' ? Check : X
            return (
              <Pressable key={o.id} feedback="scale" className={['exq-tf-opt', on ? 'is-on' : '', `is-${o.id}`].join(' ')} onPress={() => pick(o.id)} aria-pressed={on}>
                <span className="exq-tf-icon">
                  <I size={26} weight="bold" />
                </span>
                <span className="t-headline">{o.text}</span>
              </Pressable>
            )
          })}
        </div>
      ) : (
        <div className="exq-opts" role="radiogroup">
          {q.options.map((o, n) => {
            const on = selected === o.id
            return (
              <Pressable key={o.id} feedback="scale" className={['exq-opt', on ? 'is-on' : ''].join(' ')} onPress={() => pick(o.id)} role="radio" aria-checked={on}>
                <span className="exq-letter">{on ? <Check size={15} weight="bold" /> : OPTION_LETTERS[n]}</span>
                <span className="exq-opt-text">
                  <QText text={o.text} />
                </span>
              </Pressable>
            )
          })}
        </div>
      )}
      <div className="exq-hint">
        {savedAt ? (
          <motion.span key={savedAt} className="exq-saved" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <CheckCircle size={14} weight="fill" /> حُفظت إجابتك تلقائياً
          </motion.span>
        ) : (
          'اختر إجابة واحدة — يمكنك تغييرها قبل التسليم'
        )}
      </div>
    </motion.article>
  )
}

/* ------------------------------- Navigator -------------------------------- */
function Navigator({ onPick, onReview }: { onPick: (n: number) => void; onReview: () => void }) {
  const e = useStore((s) => s.exam)
  const answered = answeredCount(e)
  return (
    <div className="ex-col ex-sheet" style={{ gap: 16 }}>
      <div className="exn-sum">
        <span>
          أجبت عن <b className="num">{answered}</b> من <span className="num">{Q_TOTAL}</span>
        </span>
        <span className="ink-3">·</span>
        <span>
          <b className="num">{e.flagged.length}</b> معلّمة للمراجعة
        </span>
      </div>
      <div className="exn-grid">
        {NET_QUESTIONS.map((q, n) => {
          const a = !!e.answers[q.id]
          const f = e.flagged.includes(q.id)
          return (
            <Pressable key={q.id} feedback="scale" className={['exn-cell', a ? 'is-ans' : '', f ? 'is-flag' : '', n === e.current ? 'is-cur' : ''].join(' ')} onPress={() => onPick(n)} aria-label={`السؤال ${n + 1}${a ? ' — تمت الإجابة' : ''}${f ? ' — معلّم' : ''}`}>
              <span className="num">{n + 1}</span>
              {f && <Flag size={10} weight="fill" className="exn-flag" />}
            </Pressable>
          )
        })}
      </div>
      <div className="exn-legend">
        <span>
          <i className="is-ans" /> تمت الإجابة
        </span>
        <span>
          <i /> بلا إجابة
        </span>
        <span>
          <i className="is-flag" /> للمراجعة
        </span>
        <span>
          <i className="is-cur" /> الحالي
        </span>
      </div>
      <Button full variant="tinted" icon={ListChecks} onPress={onReview}>
        مراجعة وتسليم
      </Button>
    </div>
  )
}

/* -------------------------------- Review ---------------------------------- */
function Review({ onJump }: { onJump: (n: number) => void }) {
  const e = useStore((s) => s.exam)
  const answered = answeredCount(e)
  const unanswered = NET_QUESTIONS.map((q, n) => ({ q, n })).filter(({ q }) => !e.answers[q.id])
  const flagged = NET_QUESTIONS.map((q, n) => ({ q, n })).filter(({ q }) => e.flagged.includes(q.id))
  return (
    <motion.div className="exrv" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <div className="exrv-stats">
        <div className="exrv-stat is-green">
          <b className="num">{answered}</b>
          <span>تمت الإجابة</span>
        </div>
        <div className={['exrv-stat', unanswered.length ? 'is-orange' : ''].join(' ')}>
          <b className="num">{unanswered.length}</b>
          <span>بلا إجابة</span>
        </div>
        <div className={['exrv-stat', flagged.length ? 'is-orange' : ''].join(' ')}>
          <b className="num">{flagged.length}</b>
          <span>للمراجعة</span>
        </div>
      </div>

      {unanswered.length > 0 ? (
        <Notice tone="orange" icon={Warning} title={`${qCount(unanswered.length)} بلا إجابة`}>
          راجعها قبل التسليم؛ السؤال غير المُجاب لا يُحتسب.
        </Notice>
      ) : (
        <Notice tone="green" icon={SealCheck} title="أجبت عن جميع الأسئلة">
          يمكنك التسليم الآن أو مراجعة الأسئلة المعلّمة.
        </Notice>
      )}

      {flagged.length > 0 && (
        <ListGroup header="معلّمة للمراجعة">
          {flagged.map(({ q, n }) => (
            <ReviewRow key={q.id} q={q} n={n} ans={e.answers[q.id]} flagged onPress={() => onJump(n)} />
          ))}
        </ListGroup>
      )}
      <ListGroup header="جميع الأسئلة">
        {NET_QUESTIONS.map((q, n) => (
          <ReviewRow key={q.id} q={q} n={n} ans={e.answers[q.id]} flagged={e.flagged.includes(q.id)} onPress={() => onJump(n)} />
        ))}
      </ListGroup>
    </motion.div>
  )
}

function ReviewRow({ q, n, ans, flagged, onPress }: { q: ExamQuestion; n: number; ans?: string; flagged: boolean; onPress: () => void }) {
  const idx = q.options.findIndex((o) => o.id === ans)
  const plain = plainText
  return (
    <ListRow
      leading={<span className={['exrv-n', ans ? 'is-ans' : ''].join(' ')}>{n + 1}</span>}
      title={<span className="clamp-2 t-subhead">{plain(q.text)}</span>}
      subtitle={ans ? `إجابتك: ${q.kind === 'tf' ? q.options[idx].text : `${OPTION_LETTERS[idx]} — ${plain(q.options[idx].text)}`}` : <span className="c-orange">بلا إجابة</span>}
      accessory={flagged ? <Flag size={16} weight="fill" className="c-orange" /> : undefined}
      onPress={onPress}
    />
  )
}

/* ------------------------------- Demo tools ------------------------------- */
function DemoTools({ close, onLeave }: { close: () => void; onLeave: () => void }) {
  const e = useStore((s) => s.exam)
  const paused = e.status === 'paused'
  return (
    <div className="ex-col ex-sheet" style={{ gap: 18 }}>
      <div className="t-footnote ink-2">أدوات لمقدّم العرض لمحاكاة ما يحدث في القاعة. لا تظهر للطالب في التطبيق الفعلي.</div>
      <ListGroup header="تجربة الطالب">
        <ListRow icon={SignOut} tone="red" title="محاولة الخروج من التطبيق" subtitle="تُمنع المحاولة وتُسجَّل ويُبلَّغ المراقب" onPress={onLeave} />
        <ListRow
          icon={HourglassHigh}
          tone="orange"
          title="اقتراب نهاية الوقت"
          subtitle="تقديم المؤقت إلى آخر أربع دقائق ونصف (للطالب واللوحة)"
          onPress={() => {
            student.fastForward(270)
            close()
          }}
        />
      </ListGroup>
      <ListGroup header="أوامر المراقب (من لوحة المراقبة)">
        <ListRow
          icon={paused ? Play : Pause}
          tone="gold"
          title={paused ? 'استئناف الاختبار' : 'إيقاف مؤقت'}
          subtitle="يتوقف المؤقت لدى جميع الطلاب"
          onPress={() => {
            close()
            paused ? proctor.resume() : proctor.pause()
          }}
        />
        <ListRow
          icon={PlusCircle}
          tone="green"
          title="تمديد الوقت 10 دقائق"
          onPress={() => {
            close()
            proctor.extend(10)
          }}
        />
        <ListRow
          icon={Megaphone}
          tone="blue"
          title="رسالة من المراقب"
          subtitle="«تبقّى نصف الوقت تقريباً…»"
          onPress={() => {
            close()
            proctor.message('تبقّى نصف الوقت تقريباً. راجع الأسئلة المعلّمة قبل التسليم.')
          }}
        />
        <ListRow
          icon={StopCircle}
          tone="red"
          title="إنهاء الاختبار"
          subtitle="تسليم تلقائي لإجابات جميع الطلاب"
          onPress={() => {
            close()
            nav.alert({ title: 'إنهاء الاختبار لجميع الطلاب؟', message: 'ستُسلَّم الإجابات الحالية تلقائياً ويُلغى قفل الأجهزة.', actions: [{ label: 'إلغاء', style: 'cancel' }, { label: 'إنهاء', style: 'destructive', onPress: () => proctor.end() }] })
          }}
        />
      </ListGroup>
      <ListGroup>
        <ListRow icon={Monitor} tone="indigo" title="فتح لوحة المراقبة" subtitle="يستمر الاختبار — عد إليه من «متابعة الاختبار»" onPress={() => nav.go('exams', 'examAdmin')} />
      </ListGroup>
    </div>
  )
}

/* -------------------------------- Overlays -------------------------------- */
function PausedOverlay({ rem }: { rem: number }) {
  useLightStatusBar(true)
  return (
    <motion.div className="exo exo-pause" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="alertdialog" aria-label="الاختبار متوقف مؤقتاً">
      <div className="exo-center">
        <motion.span className="exo-icon is-gold" initial={{ scale: 0.7 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }}>
          <Pause size={40} weight="fill" />
        </motion.span>
        <div className="exo-title">أوقف المراقب الاختبار مؤقتاً</div>
        <div className="exo-body">المؤقت متوقف وإجاباتك محفوظة. ابقَ في مقعدك وانتظر تعليمات المراقب.</div>
        <div className="exo-time num" dir="ltr">
          {fmtClock(rem)}
        </div>
        <div className="exo-caption">الوقت المتبقي — متوقف</div>
      </div>
      <div className="exo-foot">
        <SimPill dark />
        <Pressable feedback="scale" className="exo-demo" onPress={() => proctor.resume()}>
          <Play size={14} weight="fill" /> استئناف (محاكاة أمر المراقب)
        </Pressable>
      </div>
    </motion.div>
  )
}

function ViolationOverlay({ v, count, onBack }: { v: { t: number; kind: 'leave-attempt' | 'focus-lost' }; count: number; onBack: () => void }) {
  useLightStatusBar(true)
  return (
    <motion.div className="exo exo-warn" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="alertdialog" aria-label="تم منع محاولة الخروج">
      <div className="exo-center">
        <motion.span className="exo-icon is-red" initial={{ scale: 0.6, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 360, damping: 14 }}>
          <ShieldWarning size={44} weight="fill" />
        </motion.span>
        <div className="exo-title">{v.kind === 'leave-attempt' ? 'تم منع محاولة الخروج' : 'غادرت نافذة الاختبار'}</div>
        <div className="exo-body">
          {v.kind === 'leave-attempt' ? 'أنت في وضع الاختبار الآمن ولا يمكن مغادرة التطبيق قبل التسليم.' : 'رُصد انتقالك إلى نافذة أو تطبيق آخر أثناء الاختبار.'} سُجّلت المحاولة وأُبلغ المراقب.
        </div>
        <div className="exo-facts">
          <div>
            <span>وقت المحاولة</span>
            <b className="num">{fmtTimeSec(new Date(v.t))}</b>
          </div>
          <div>
            <span>عدد المحاولات</span>
            <b className="num">{count}</b>
          </div>
          <div>
            <span>الحالة</span>
            <b>أُبلغ المراقب</b>
          </div>
        </div>
        <div className="exo-note">قد تُراجَع المحاولات المتكررة وفق تعليمات الاختبار وقواعد السلوك والانضباط الطلابي.</div>
      </div>
      <div className="exo-foot">
        <Button full size="lg" variant="glass" onPress={onBack}>
          العودة إلى الاختبار
        </Button>
        <SimPill dark label="محاكاة — لم يُقفل الجهاز فعلياً" />
      </div>
    </motion.div>
  )
}

/* ================================= Receipt ================================ */
function Receipt({ exam }: { exam: TimetableExam }) {
  const { title, code } = exam
  const e = useStore((s) => s.exam)
  const reason = useSubmitReason()
  const ended = e.status === 'ended'
  const timeup = !ended && reason === 'timeup'
  const answered = answeredCount(e)
  const usedMs = e.submittedAt && e.startedAt ? e.submittedAt - e.startedAt - e.pausedTotalMs : 0
  const leaveAt = e.startedAt ? e.startedAt + (e.durationSec * 1000) / 2 : 0
  const canLeave = !e.submittedAt || e.submittedAt >= leaveAt
  const cc = confirmationCode(e)
  const head = ended
    ? { icon: StopCircle, tone: 'is-indigo', title: 'أنهى المراقب الاختبار', sub: 'تم حفظ إجاباتك وتسليمها تلقائياً.' }
    : timeup
      ? { icon: Hourglass, tone: 'is-orange', title: 'انتهى وقت الاختبار', sub: 'سُلّمت إجاباتك تلقائياً عند انتهاء الوقت.' }
      : { icon: SealCheck, tone: 'is-green', title: 'تم تسليم اختبارك بنجاح', sub: 'حُفظت إجاباتك وأُرسلت بشكل آمن.' }
  const HI = head.icon

  return (
    <Screen
      title="إيصال التسليم"
      compact
      footer={
        <div className="row" style={{ gap: 10 }}>
          <Button variant="gray" size="lg" icon={ArrowCounterClockwise} onPress={() => proctor.reset()} ariaLabel="إعادة العرض التجريبي">
            إعادة العرض
          </Button>
          <Button size="lg" className="grow" onPress={() => nav.dismiss()}>
            تم
          </Button>
        </div>
      }
    >
      <div className="exrc-hero">
        <motion.span className={['exrc-icon', head.tone].join(' ')} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 16 }}>
          <HI size={46} weight="fill" />
        </motion.span>
        <div className="t-title2">{head.title}</div>
        <div className="t-subhead ink-2">{head.sub}</div>
      </div>

      <motion.div className="exrc-ticket" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.4 }}>
        <div className="exrc-top">
          <div>
            <div className="t-headline">{title}</div>
            <div className="t-caption ink-3">
              <span className="en">{code}</span> · {exam.type}
            </div>
          </div>
          <Badge tone={ended ? 'indigo' : timeup ? 'orange' : 'green'}>{ended ? 'تسليم بأمر المراقب' : timeup ? 'تسليم تلقائي' : 'تسليم يدوي'}</Badge>
        </div>
        <div className="exrc-code">
          <span className="t-caption ink-3">رمز التأكيد</span>
          <div className="row" style={{ justifyContent: 'center', gap: 8 }}>
            <b className="num" dir="ltr">
              {cc}
            </b>
            <Pressable
              feedback="dim"
              className="exrc-copy"
              onPress={() => {
                try {
                  navigator.clipboard?.writeText(cc)
                } catch {
                  /* clipboard unavailable */
                }
                nav.toast({ title: 'تم نسخ رمز التأكيد', body: cc, tone: 'success' })
              }}
              aria-label="نسخ رمز التأكيد"
            >
              <Copy size={16} weight="bold" />
            </Pressable>
          </div>
        </div>
        <div className="exrc-perf" aria-hidden />
        <div className="exrc-grid">
          <div>
            <span>وقت التسليم</span>
            <b className="num">{e.submittedAt ? fmtTime(new Date(e.submittedAt)) : '—'}</b>
          </div>
          <div>
            <span>الإجابات</span>
            <b className="num">
              {answered} من {Q_TOTAL}
            </b>
          </div>
          <div>
            <span>المدة المستغرقة</span>
            <b className="num" dir="ltr">
              {fmtClock(usedMs / 1000)}
            </b>
          </div>
          <div>
            <span>معلّمة للمراجعة</span>
            <b className="num">{e.flagged.length}</b>
          </div>
          <div>
            <span>محاولات الخروج</span>
            <b className={['num', e.violations.length ? 'c-red' : ''].join(' ')}>{e.violations.length}</b>
          </div>
          <div>
            <span>القاعة · المقعد</span>
            <b className="num">
              {exam.room} / {exam.seat}
            </b>
          </div>
        </div>
      </motion.div>

      <ListGroup>
        <ListRow icon={LockOpen} tone="green" title="أُلغي قفل الجهاز" subtitle="عاد الجهاز إلى وضعه الطبيعي (محاكاة)" />
        <ListRow icon={SealCheck} tone="blue" title="النتيجة" subtitle="تُعلن بعد التصحيح واعتماد أستاذ المقرر، وسيصلك إشعار بذلك" wrap />
      </ListGroup>

      {e.violations.length > 0 && (
        <Notice tone="orange" icon={ShieldWarning} title={`سُجّلت ${plural(e.violations.length, ['محاولة خروج واحدة', 'محاولتا خروج', 'محاولات خروج', 'محاولة خروج'])}`}>
          أُبلغ المراقب بها أثناء الاختبار، وقد تُراجَع وفق تعليمات الاختبار.
        </Notice>
      )}

      <Card className="exrc-rule">
        <div className="row between">
          <span className="t-subhead w6">مغادرة القاعة</span>
          <DemoTag label="إرشاد مقترح" />
        </div>
        <div className={['exrc-leave', canLeave ? 'is-ok' : ''].join(' ')}>
          {canLeave ? <CheckCircle size={16} weight="fill" /> : <Timer size={16} weight="bold" />}
          {canLeave ? 'يمكنك مغادرة القاعة بهدوء بعد إذن المراقب.' : `ابقَ في مقعدك بهدوء حتى يأذن المراقب — يُقترح عدم المغادرة قبل الساعة ${fmtTime(new Date(leaveAt))} (نصف مدة الاختبار).`}
        </div>
        <div className="t-caption ink-3">في الاختبارات النهائية تمنع القواعد التنفيذية الخروج قبل مضي نصف مدة الاختبار المعتمدة (المادة الثلاثون — البند 4).</div>
      </Card>

      <Pressable feedback="dim" className="ex-link" style={{ alignSelf: 'center' }} onPress={() => nav.go('exams', 'examAdmin')}>
        <Monitor size={15} weight="bold" /> كيف ظهر تسليمك في لوحة المراقبة؟
      </Pressable>
    </Screen>
  )
}
