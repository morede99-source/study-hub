/* ============================================================================
   Smart attendance — SIMULATED check-in.
   The student confirms presence for the live (or about-to-start) class by
   proximity to the room beacon or by scanning the room's QR code. Nothing is
   sent anywhere: the result is stored in local demo state and only updates
   this prototype's attendance figures. Not linked to the colleges' real
   attendance system.
   ========================================================================== */
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bluetooth, Broadcast, CalendarCheck, CheckCircle, CircleNotch, MapPin, QrCode, ShieldCheck } from '@phosphor-icons/react'
import { nav, setFlag, store, useFlag } from '@/app/store'
import { useParams } from '@/app/route'
import { Button, Card, DemoTag, KeyValue, SegmentedControl, StatusDot, Pressable, useNow } from '@/ui'
import { SCHEDULE, classesOn, sessionTimes, type ClassSession } from '@/data/student'
import { roomByCode, levelName } from '@/data/campus'
import { fmtTime } from '@/lib/time'
import { ATTENDANCE, overallAttendance, attRate, type CourseAttendance } from './data'

/* --------------------------------- State ---------------------------------- */
export type CheckInMethod = 'near' | 'qr'
export interface CheckInRec {
  id: string
  sessionId: string
  code: string
  room: string
  at: number
  method: CheckInMethod
}
const KEY = 'academic.checkins'
/** Check-in opens this many minutes before the class starts. */
export const OPEN_BEFORE_MIN = 15
const METHOD_AR: Record<CheckInMethod, string> = { near: 'القرب من القاعة', qr: 'رمز QR على باب القاعة' }

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
export const recIdFor = (sessionId: string, d: Date) => `${dayKey(d)}:${sessionId}`
export const useCheckIns = () => useFlag<CheckInRec[]>(KEY, [])

export interface CheckInSlot {
  s: ClassSession
  start: Date
  end: Date
  opensAt: Date
  /** inside the check-in window (15 min before start → end) */
  open: boolean
  live: boolean
}
export function slotFor(s: ClassSession, date: Date, now: Date): CheckInSlot {
  const { start, end } = sessionTimes(s, date)
  const opensAt = new Date(start.getTime() - OPEN_BEFORE_MIN * 60000)
  return { s, start, end, opensAt, open: now >= opensAt && now < end, live: now >= start && now < end }
}
/** Today's class to check in to: the live one (or the next one), or null when the study day is over. */
export function currentSlot(now: Date): CheckInSlot | null {
  const wd = now.getDay()
  if (wd > 4) return null
  for (const s of classesOn(wd)) {
    const slot = slotFor(s, now, now)
    if (now < slot.end) return slot
  }
  return null
}

/** Demo attendance with today's simulated check-ins counted as attended sessions. */
export function useAttendance() {
  const recs = useCheckIns()
  return useMemo(() => {
    const list: CourseAttendance[] = ATTENDANCE.map((a) => {
      const n = recs.filter((r) => r.code === a.code).length
      return n ? { ...a, held: a.held + n } : a
    })
    return { list, recs, of: (code: string) => list.find((a) => a.code === code), overall: overallAttendance(list), checkedToday: (code: string) => recs.filter((r) => r.code === code && r.id.startsWith(dayKey(new Date()))) }
  }, [recs])
}

export function openCheckIn(sessionId: string) {
  nav.openSheet('academicCheckIn', { title: 'تسجيل الحضور', sessionId })
}

/* ------------------------------- Inline strip ------------------------------ */
/** Compact check-in row for a class card (schedule «today» card, course page). */
export function CheckInStrip({ slot }: { slot: CheckInSlot }) {
  const recs = useCheckIns()
  const rec = recs.find((r) => r.id === recIdFor(slot.s.id, slot.start))
  const state = rec ? 'done' : slot.open ? 'open' : 'later'
  return (
    <div className={`ac-ci-strip is-${state}`}>
      <span className="ac-ci-strip-icon" aria-hidden>
        {state === 'done' ? <CheckCircle size={20} weight="fill" /> : <Broadcast size={19} weight="bold" />}
        {state === 'open' && <i />}
      </span>
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="t-subhead w6">{state === 'done' ? 'تم تسجيل حضورك' : 'تسجيل الحضور الذكي'}</div>
        <div className="t-caption ink-3">
          {state === 'done' ? (
            <>
              <span className="num">{fmtTime(new Date(rec!.at))}</span> · محاكاة
            </>
          ) : state === 'open' ? (
            <>
              متاح حتى <span className="num">{fmtTime(slot.end)}</span>
            </>
          ) : (
            <>
              يُفتح <span className="num">{fmtTime(slot.opensAt)}</span> · قبل البداية بربع ساعة
            </>
          )}
        </div>
      </div>
      {state === 'open' && (
        <Button size="sm" icon={Broadcast} onPress={() => openCheckIn(slot.s.id)}>
          سجّل الآن
        </Button>
      )}
      {state === 'later' && (
        <Button size="sm" variant="gray" onPress={() => nav.toast({ title: 'لم يُفتح تسجيل الحضور بعد', body: `يُتاح من ${fmtTime(slot.opensAt)} حتى نهاية المحاضرة (محاكاة).`, tone: 'info' })}>
          لاحقاً
        </Button>
      )}
    </div>
  )
}

/* -------------------------------- Hero card -------------------------------- */
/** Attendance screen: the smart check-in entry for today's current / next class. */
export function CheckInCard() {
  const now = useNow(30000)
  const slot = currentSlot(now)
  const recs = useCheckIns()
  if (!slot)
    return (
      <Card className="ac-ci-card">
        <CardHead />
        <div className="t-footnote ink-2">لا توجد محاضرات متبقية اليوم. يُفتح تسجيل الحضور قبل كل محاضرة بـ 15 دقيقة ويبقى متاحاً حتى نهايتها.</div>
        <Button size="sm" variant="tinted" icon={CalendarCheck} onPress={() => nav.push('schedule')}>
          جدولي الدراسي
        </Button>
      </Card>
    )
  const rec = recs.find((r) => r.id === recIdFor(slot.s.id, slot.start))
  const r = roomByCode(slot.s.room)
  return (
    <Card className="ac-ci-card">
      <CardHead />
      <Pressable feedback="dim" className="ac-ci-class" onPress={() => nav.push('course', { code: slot.s.code })} aria-label={`${slot.s.title} — صفحة المقرر`}>
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="ac-ci-when">
            {slot.live ? (
              <>
                <StatusDot tone="green" pulse /> جارية الآن
              </>
            ) : (
              <>التالية</>
            )}
            <span className="num">
              {fmtTime(slot.start)} – {fmtTime(slot.end)}
            </span>
          </div>
          <div className="t-headline ellipsis">{slot.s.title}</div>
          <div className="t-caption ink-3">
            <span className="en">{slot.s.code}</span> · القاعة <span className="num">{slot.s.room}</span>
            {r ? ` · مبنى ${r.building}، ${levelName(r.level)}` : ''}
          </div>
        </div>
        <span className="ac-ci-room num">{slot.s.room}</span>
      </Pressable>
      {rec ? (
        <div className="ac-ci-ok">
          <CheckCircle size={22} weight="fill" />
          <div className="grow">
            <div className="t-subhead w6">تم تسجيل حضورك — محاكاة</div>
            <div className="t-caption">
              <span className="num">{fmtTime(new Date(rec.at))}</span> · {METHOD_AR[rec.method]}
            </div>
          </div>
        </div>
      ) : slot.open ? (
        <Button full icon={Broadcast} onPress={() => openCheckIn(slot.s.id)}>
          تسجيل الحضور
        </Button>
      ) : (
        <Button full variant="gray" onPress={() => nav.toast({ title: 'لم يُفتح تسجيل الحضور بعد', body: `يُتاح من ${fmtTime(slot.opensAt)} حتى نهاية المحاضرة (محاكاة).`, tone: 'info' })}>
          يُفتح التسجيل <span className="num">{fmtTime(slot.opensAt)}</span>
        </Button>
      )}
      <div className="t-caption ink-3">يتحقق التطبيق من وجودك قرب القاعة أو بمسح رمز QR على بابها، ثم يطابق جدولك الدراسي.</div>
    </Card>
  )
}

function CardHead() {
  return (
    <div className="row between" style={{ gap: 8 }}>
      <div className="row" style={{ gap: 10, minWidth: 0 }}>
        <span className="ac-ci-head-icon" aria-hidden>
          <Broadcast size={19} weight="bold" />
        </span>
        <span className="t-headline">تسجيل الحضور الذكي</span>
      </div>
      <DemoTag label="محاكاة" />
    </div>
  )
}

/* ---------------------------------- Sheet ---------------------------------- */
type Phase = 'ready' | 'verifying' | 'done'

/** Bottom sheet `academicCheckIn` — simulated proximity / QR verification. */
export function CheckInSheet() {
  const { sessionId } = useParams<{ sessionId?: string }>()
  const [now] = useState(() => new Date())
  const s = SCHEDULE.find((x) => x.id === sessionId) ?? currentSlot(now)?.s
  const recs = useCheckIns()
  const existing = s ? recs.find((r) => r.id === recIdFor(s.id, now)) : undefined
  const [phase, setPhase] = useState<Phase>(existing ? 'done' : 'ready')
  const [method, setMethod] = useState<CheckInMethod>(existing?.method ?? 'near')
  const [step, setStep] = useState(0)
  const [rec, setRec] = useState<CheckInRec | undefined>(existing)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  if (!s) return <div className="t-subhead ink-2">لا توجد محاضرة متاحة لتسجيل الحضور الآن.</div>
  const slot = slotFor(s, now, now)
  const room = roomByCode(s.room)
  const where = room ? `مبنى ${room.building}، ${levelName(room.level)}` : 'داخل الحرم'
  const steps = [
    { icon: MapPin, label: `موقعك داخل الحرم — ${where}` },
    method === 'near' ? { icon: Bluetooth, label: `إشارة القاعة ${s.room} قريبة منك` } : { icon: QrCode, label: `رمز القاعة ${s.room} صالح` },
    { icon: CalendarCheck, label: `مطابقة جدولك — ${s.code} · ${fmtTime(slot.start)}` },
  ]

  const verify = () => {
    if (!slot.open) {
      nav.toast({ title: 'لم يُفتح تسجيل الحضور بعد', body: `يُتاح من ${fmtTime(slot.opensAt)} حتى نهاية المحاضرة.`, tone: 'info' })
      return
    }
    setPhase('verifying')
    setStep(0)
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const dt = reduce ? 120 : method === 'qr' ? 820 : 700
    steps.forEach((_, i) => timers.current.push(window.setTimeout(() => setStep(i + 1), dt * (i + 1))))
    timers.current.push(
      window.setTimeout(() => {
        const at = new Date()
        const r: CheckInRec = { id: recIdFor(s.id, now), sessionId: s.id, code: s.code, room: s.room, at: at.getTime(), method }
        const cur = (store.get().flags[KEY] as CheckInRec[] | undefined) ?? []
        setFlag(KEY, [...cur.filter((x) => x.id !== r.id), r])
        setRec(r)
        setPhase('done')
      }, dt * steps.length + 380),
    )
  }

  return (
    <div className="col ac-ci-sheet" style={{ gap: 16 }}>
      <div className="ac-ci-sheet-class">
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="t-headline">{s.title}</div>
          <div className="t-caption ink-3">
            <span className="en">{s.code}</span> · {s.kind === 'lab' ? 'معمل' : 'محاضرة'} ·{' '}
            <span className="num">
              {fmtTime(slot.start)} – {fmtTime(slot.end)}
            </span>
          </div>
        </div>
        <span className="ac-ci-room num">{s.room}</span>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {phase === 'done' && rec ? (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25 }} className="col" style={{ gap: 14 }}>
            <Done rec={rec} />
          </motion.div>
        ) : (
          <motion.div key="verify" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.2 }} className="col" style={{ gap: 14 }}>
            {phase === 'ready' && (
              <SegmentedControl
                size="sm"
                value={method}
                onChange={setMethod}
                options={[
                  { value: 'near', label: 'القرب من القاعة' },
                  { value: 'qr', label: 'مسح رمز QR' },
                ]}
              />
            )}
            <div className={['ac-ci-stage', phase === 'verifying' ? 'is-busy' : ''].join(' ')}>{method === 'near' ? <Radar busy={phase === 'verifying'} /> : <QrFinder code={s.room} busy={phase === 'verifying'} />}</div>
            <div className="t-footnote ink-2" style={{ textAlign: 'center' }}>
              {phase === 'ready'
                ? method === 'near'
                  ? `اقترب من باب القاعة ${s.room}، ثم اضغط «تحقق وسجّل».`
                  : `وجّه الكاميرا إلى الرمز الملصق على باب القاعة ${s.room}.`
                : 'جارٍ التحقق…'}
            </div>
            <div className="ac-ci-steps">
              {steps.map((x, i) => {
                const st = phase !== 'verifying' ? 'idle' : step > i ? 'done' : step === i ? 'busy' : 'idle'
                const I = x.icon
                return (
                  <div key={i} className={`ac-ci-step is-${st}`}>
                    <span className="ac-ci-step-icon">{st === 'done' ? <CheckCircle size={18} weight="fill" /> : st === 'busy' ? <CircleNotch size={16} weight="bold" className="ac-spin" /> : <I size={16} weight="bold" />}</span>
                    <span className="grow">{x.label}</span>
                  </div>
                )
              })}
            </div>
            <Button full size="lg" icon={ShieldCheck} loading={phase === 'verifying'} onPress={verify}>
              {phase === 'verifying' ? 'جارٍ التحقق' : 'تحقق وسجّل'}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="ac-source" style={{ justifyContent: 'center' }}>
        <DemoTag label="محاكاة" />
        <span>لا يرتبط بنظام الحضور الفعلي في الكليات.</span>
      </div>
    </div>
  )
}

function Done({ rec }: { rec: CheckInRec }) {
  const { of } = useAttendance()
  const a = of(rec.code)
  return (
    <>
      <div className="ac-ci-done">
        <motion.span className="ac-ci-done-badge" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 18 }}>
          <CheckCircle size={58} weight="fill" />
        </motion.span>
        <div className="t-title3 w7">تم تسجيل حضورك</div>
        <div className="t-footnote ink-3">محاكاة — لم يُرسل أي شيء إلى نظام الكليات</div>
      </div>
      <Card padded={false} className="ac-ci-receipt">
        <KeyValue
          rows={[
            { label: 'وقت التسجيل', value: <span className="num">{fmtTime(new Date(rec.at))}</span> },
            { label: 'طريقة التحقق', value: METHOD_AR[rec.method] },
            ...(a ? [{ label: 'حضورك في المقرر', value: <span className="num ltr">{Math.round(attRate(a) * 100)}%</span>, hint: `${a.held - a.absent} من ${a.held} بعد احتساب اليوم` }] : []),
          ]}
        />
      </Card>
      <div className="row" style={{ gap: 10 }}>
        <Button
          variant="gray"
          className="grow"
          onPress={() => {
            nav.closeSheet()
            window.setTimeout(() => nav.push('attendance'), 180)
          }}
        >
          سجل الحضور
        </Button>
        <Button
          className="grow"
          onPress={() => {
            nav.closeSheet()
            nav.toast({ title: 'تم تسجيل حضورك — محاكاة', body: `${rec.code} · القاعة ${rec.room}`, tone: 'success' })
          }}
        >
          تم
        </Button>
      </div>
    </>
  )
}

/* -------------------------------- Visuals ---------------------------------- */
function Radar({ busy }: { busy: boolean }) {
  return (
    <div className={['ac-ci-radar', busy ? 'is-busy' : ''].join(' ')} aria-hidden>
      {[0, 1, 2].map((i) => (
        <i key={i} style={{ animationDelay: `${i * (busy ? 0.46 : 0.8)}s` }} />
      ))}
      <span className="ac-ci-radar-core">
        <Bluetooth size={26} weight="bold" />
      </span>
      <span className="ac-ci-radar-phone">
        <span />
      </span>
    </div>
  )
}

/** Deterministic pseudo-QR pattern for the room (decorative). */
function QrFinder({ code, busy }: { code: string; busy: boolean }) {
  const cells = useMemo(() => {
    const n = 13
    let seed = [...code].reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7)
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648)
    const out: [number, number][] = []
    const finder = (x: number, y: number) => (x < 4 && y < 4) || (x > n - 5 && y < 4) || (x < 4 && y > n - 5)
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!finder(x, y) && rnd() > 0.52) out.push([x, y])
    return out
  }, [code])
  return (
    <div className="ac-ci-qr" aria-hidden>
      <svg viewBox="-1 -1 15 15" className="ac-ci-qr-code">
        {[
          [0, 0],
          [9, 0],
          [0, 9],
        ].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <rect x={x + 0.25} y={y + 0.25} width={3.5} height={3.5} rx={0.7} fill="none" stroke="currentColor" strokeWidth={0.5} />
            <rect x={x + 1.1} y={y + 1.1} width={1.8} height={1.8} rx={0.35} fill="currentColor" />
          </g>
        ))}
        {cells.map(([x, y]) => (
          <rect key={`${x}.${y}`} x={x + 0.08} y={y + 0.08} width={0.84} height={0.84} rx={0.2} fill="currentColor" />
        ))}
      </svg>
      <i className="c1" />
      <i className="c2" />
      <i className="c3" />
      <i className="c4" />
      <b className={['ac-ci-scanline', busy ? 'is-busy' : ''].join(' ')} />
    </div>
  )
}
