import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import {
  Info, Play, Pause, PlusCircle, Megaphone, StopCircle, ArrowCounterClockwise, Users, WifiHigh, PencilSimpleLine, CheckCircle, Warning, WifiSlash, ShieldWarning,
  SignOut, Eye, BatteryLow, LockOpen, ClockCountdown, CalendarBlank, Gear, ListBullets, Broadcast,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { nav, useStore } from '@/app/store'
import { useParams } from '@/app/route'
import { plural } from '@/lib/arabic'
import { Screen, ListGroup, ListRow, SectionHeader, SearchField, Chip, Badge, Avatar, Pass, Ring, Pressable, ConceptTag, DemoTag, EmptyState, IconButton, Button, useNow } from '@/ui'
import { fmtClock, fmtTime, fmtTimeLong, fmtRelative, fmtDayMonth } from '@/lib/time'
import { examInfo, adminOtherExams, PROCTOR, MODE_LABEL } from './data'
import { DateTile, ModeBadge, SimPill, dayLabel, fadeUp } from './parts'
import {
  getCohort, useCohort, useLog, useOverrides, useCheckinAt, useExamWatchdog, liveRoster, rosterStats, cohortRemainingSec, cohortElapsedSec, proctor, done,
  STATUS_META, SEAT_COLS, SEAT_ROWS, Q_TOTAL, MURAD_ID, type LiveStudent, type SimEvent, type SimStatus, type LogEntry,
} from './session'

/** Shared hook: the whole cohort, recomputed every second. */
export function useLiveRoster() {
  const now = useNow(1000)
  const exam = useStore((s) => s.exam)
  const cohort = useCohort()
  const overrides = useOverrides()
  const log = useLog()
  const checkinAt = useCheckinAt()
  const list = useMemo(() => liveRoster(now.getTime(), exam, cohort, overrides, log, checkinAt), [now, exam, cohort, overrides, log, checkinAt])
  return { list, now, exam, cohort, log }
}

/** Start the simulated cohort (same action as «بدء الاختبار», without the confirmation). */
function startLive() {
  proctor.open()
  done('بدأت المحاكاة الحية', 'سُمح للطلاب المتصلين بالدخول وبدأ المؤقت')
}

export function ExamAdmin() {
  useExamWatchdog()
  // `live: true` (e.g. from the presenter journey) opens the session on arrival so the
  // dashboard shows remaining time, progress and alerts right away.
  const { live = false } = useParams<{ live?: boolean }>()
  useEffect(() => {
    if (live && getCohort().phase === 'idle') proctor.open()
  }, [live])
  const { list, now, exam, cohort, log } = useLiveRoster()
  const stats = rosterStats(list)
  const [filter, setFilter] = useState<Filter>('all')
  const listRef = useRef<HTMLDivElement>(null)
  const pickFilter = (f: Filter) => {
    setFilter(f)
    window.setTimeout(() => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }

  return (
    <Screen title="لوحة مراقبة الاختبارات" trailing={<IconButton icon={Info} label="عن هذا التصور" onPress={() => nav.openSheet('examSecureInfo', { title: 'كيف يعمل الوضع الآمن؟' })} />}>
      <motion.div className="exad-banner" {...fadeUp(0)}>
        <Info size={18} weight="fill" />
        <div>
          <b>تصور إداري — عرض توضيحي غير متصل بأجهزة حقيقية</b>
          <span>الطلاب والأجهزة محاكاة؛ جلسة «{list[0].name}» وحدها تعكس الاختبار الجاري على هذا الجهاز.</span>
        </div>
      </motion.div>

      <SessionCard />

      <motion.section {...fadeUp(2)}>
        <SectionHeader title="مؤشرات مباشرة" sub={<span className="row" style={{ gap: 6 }}><span className="exad-live"><i /> تحديث كل ثانية</span></span>} />
        <div className="exad-stats">
          <StatTile icon={Users} tone="slate" n={stats.total} label="الطلاب" onPress={() => pickFilter('all')} />
          <StatTile icon={WifiHigh} tone="teal" n={stats.connected} label="متصلون" onPress={() => pickFilter('all')} />
          <StatTile icon={PencilSimpleLine} tone="green" n={stats.inProgress} label="قيد الاختبار" onPress={() => pickFilter('active')} />
          <StatTile icon={CheckCircle} tone="blue" n={stats.submitted} label="سلّموا" onPress={() => pickFilter('submitted')} />
          <StatTile icon={Warning} tone="red" n={stats.warnings} label="تنبيهات" onPress={() => pickFilter('warn')} hot={stats.warnings > 0} />
          <StatTile icon={WifiSlash} tone="orange" n={stats.offline} label="غير متصلين" onPress={() => pickFilter('offline')} />
        </div>
      </motion.section>

      <Controls stats={stats} />
      <SeatMap list={list} stats={stats} />
      <Feed list={list} />
      <div ref={listRef} style={{ scrollMarginTop: 60 }}>
        <Students list={list} filter={filter} setFilter={setFilter} />
      </div>
      <ActionsLog log={log} list={list} />
      <OtherExams />

      <ListGroup footer="هذه اللوحة تصور لما يمكن أن تقدمه منصة اختبارات رقمية متكاملة مع أجهزة مُدارة. لا تتصل بأي نظام فعلي.">
        <ListRow icon={Gear} tone="slate" title="متطلبات التشغيل الفعلي" subtitle="أجهزة مُدارة، وضع التطبيق الواحد، ربط بنظام الاختبارات" onPress={() => nav.openSheet('examSecureInfo', { title: 'كيف يعمل الوضع الآمن؟' })} />
      </ListGroup>
    </Screen>
  )
}

/* ------------------------------ Session card ------------------------------ */
function SessionCard() {
  const now = useNow(1000)
  const exam = useStore((s) => s.exam)
  const cohort = useCohort()
  const info = examInfo('net')!
  const rem = cohortRemainingSec(cohort, exam, now.getTime())
  const total = exam.durationSec + exam.extraSec
  const elapsed = cohortElapsedSec(cohort, now.getTime())
  const startAt = cohort.openedAt ? new Date(cohort.openedAt) : info.start
  const endAt = cohort.endedAt ? new Date(cohort.endedAt) : new Date(startAt.getTime() + total * 1000 + cohort.pausedTotalMs + (cohort.pausedAt ? now.getTime() - cohort.pausedAt : 0))
  const phase = cohort.phase
  const chip = phase === 'open' ? { t: 'مباشر', c: 'is-green' } : phase === 'paused' ? { t: 'متوقف مؤقتاً', c: 'is-gold' } : phase === 'ended' ? { t: 'منتهية', c: '' } : { t: 'مجدولة', c: '' }

  return (
    <motion.div {...fadeUp(1)}>
      <Pass tone="night" className="exad-session" arc={false}>
        <div className="ex-pass-top">
          <span className="ex-pass-eyebrow">الجلسة النشطة</span>
          <span className={['ex-pass-chip', chip.c].join(' ')}>
            {phase === 'open' && <i className="exad-pulse" />}
            {chip.t}
          </span>
        </div>
        <div className="exad-session-main">
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="ex-pass-title" style={{ fontSize: 24 }}>
              {info.title}
            </div>
            <div className="ex-pass-sub">
              <span className="en">{info.code}</span>
              <span className="ex-dot" />
              <span>{info.type}</span>
            </div>
            <div className="exad-clock">
              {phase === 'idle' ? (
                <>
                  <span className="exad-clock-label">موعد البدء</span>
                  <span className="exad-clock-num">{fmtTime(info.start)}</span>
                  <span className="exad-clock-sub">{info.start.getTime() > now.getTime() ? fmtRelative(info.start, now) : 'حان الموعد'}</span>
                </>
              ) : phase === 'ended' ? (
                <>
                  <span className="exad-clock-label">انتهت الجلسة</span>
                  <span className="exad-clock-num">{fmtTime(endAt)}</span>
                </>
              ) : (
                <>
                  <span className="exad-clock-label">{phase === 'paused' ? 'الوقت المتبقي — متوقف' : 'الوقت المتبقي'}</span>
                  <span className="exad-clock-num num" dir="ltr">
                    {fmtClock(rem)}
                  </span>
                </>
              )}
            </div>
          </div>
          <Ring value={phase === 'idle' ? 0 : phase === 'ended' ? 1 : elapsed / total} size={92} stroke={9} track="rgba(255,255,255,.14)">
            <div className="col" style={{ gap: 0, alignItems: 'center', color: '#fff' }}>
              <span className="t-headline num">{phase === 'idle' ? '0' : Math.min(100, Math.round(phase === 'ended' ? 100 : (elapsed / total) * 100))}%</span>
              <span className="t-caption2" style={{ opacity: 0.7 }}>
                منقضٍ
              </span>
            </div>
          </Ring>
        </div>
        {phase === 'idle' && (
          <div className="exad-live-cta">
            <Button variant="gold" size="md" full icon={Broadcast} onPress={startLive}>
              ابدأ المحاكاة الحية
            </Button>
            <span className="exad-live-cta-note">يبدأ المؤقت ويتصل الطلاب، وتتحرك المؤشرات والتنبيهات مباشرة</span>
          </div>
        )}
        <div className="ex-perf" aria-hidden />
        <div className="ex-pass-grid is-3">
          <Field label="البداية" value={fmtTime(startAt)} hint={cohort.openedAt ? 'فعلية' : 'مجدولة'} />
          <Field label="النهاية" value={fmtTime(endAt)} hint={exam.extraSec ? `بعد تمديد ${Math.round(exam.extraSec / 60)} د` : 'متوقعة'} />
          <Field label="القاعة" value={<span className="num">{info.room}</span>} hint={`مبنى ${info.room[0]}`} />
          <Field label="المراقبة" value={PROCTOR.role} hint="متصل باللوحة" />
          <Field label="الأسئلة" value={`${Q_TOTAL} سؤالاً`} hint="رقمي — الوضع الآمن" />
          <Field label="المدة" value={`${Math.round(exam.durationSec / 60)} دقيقة`} hint={exam.extraSec ? `مع التمديد ${Math.round(total / 60)} دقيقة` : undefined} />
        </div>
      </Pass>
    </motion.div>
  )
}
function Field({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="ex-pf">
      <div className="ex-pf-label">{label}</div>
      <div className="ex-pf-value ellipsis">{value}</div>
      {hint && <div className="ex-pf-hint">{hint}</div>}
    </div>
  )
}

/* ------------------------------- Stat tiles ------------------------------- */
function StatTile({ icon: I, tone, n, label, onPress, hot }: { icon: Icon; tone: string; n: number; label: string; onPress: () => void; hot?: boolean }) {
  return (
    <Pressable feedback="scale" className={['exad-stat', `t-${tone}`, hot ? 'is-hot' : ''].join(' ')} onPress={onPress} aria-label={`${label}: ${n}`}>
      <span className="exad-stat-icon">
        <I size={16} weight="bold" />
      </span>
      <motion.span key={n} className="exad-stat-n num" initial={{ opacity: 0.4, y: -3 }} animate={{ opacity: 1, y: 0 }}>
        {n}
      </motion.span>
      <span className="exad-stat-l">{label}</span>
    </Pressable>
  )
}

/* -------------------------------- Controls -------------------------------- */
function Controls({ stats }: { stats: ReturnType<typeof rosterStats> }) {
  const cohort = useCohort()
  const exam = useStore((s) => s.exam)
  const phase = cohort.phase
  const ended = phase === 'ended'

  const primary =
    phase === 'idle'
      ? { icon: Play, label: 'بدء الاختبار', sub: `المتصلون الآن: ${stats.connected}`, tone: 'green', run: () => confirm('بدء الاختبار؟', `سيُسمح للطلاب المتصلين (${stats.connected}) بالدخول ويبدأ المؤقت (${Math.round(exam.durationSec / 60)} دقيقة).`, 'بدء', () => { proctor.open(); done('بدأ الاختبار', 'سُمح للطلاب بالدخول وبدأ المؤقت') }) }
      : phase === 'open'
        ? { icon: Pause, label: 'إيقاف مؤقت', sub: 'تجميد المؤقت للجميع', tone: 'gold', run: () => confirm('إيقاف الاختبار مؤقتاً؟', 'يتوقف المؤقت لدى جميع الطلاب وتظهر لهم رسالة الإيقاف حتى الاستئناف.', 'إيقاف', () => { proctor.pause(); done('أُوقف الاختبار مؤقتاً', 'المؤقت متوقف لدى جميع الطلاب') }) }
        : phase === 'paused'
          ? { icon: Play, label: 'استئناف', sub: 'متابعة المؤقت', tone: 'green', run: () => confirm('استئناف الاختبار؟', 'يعود المؤقت للعمل لدى جميع الطلاب من حيث توقف.', 'استئناف', () => { proctor.resume(); done('استُؤنف الاختبار') }) }
          : { icon: CheckCircle, label: 'انتهى الاختبار', sub: 'سُلّمت الإجابات', tone: 'slate', run: undefined }

  return (
    <motion.section {...fadeUp(3)}>
      <SectionHeader title="التحكم في الجلسة" sub="تتطلب كل عملية تأكيداً، وتُسجَّل في سجل الإجراءات" />
      <div className="exad-ctl">
        <CtlTile icon={primary.icon} tone={primary.tone} label={primary.label} sub={primary.sub} onPress={primary.run} disabled={!primary.run} />
        <CtlTile
          icon={PlusCircle}
          tone="blue"
          label="تمديد الوقت"
          sub="10 دقائق إضافية للجميع"
          disabled={ended}
          onPress={() => confirm('تمديد الوقت 10 دقائق؟', 'يُضاف الوقت لجميع الطلاب ويصلهم إشعار بذلك فوراً.', 'تمديد', () => { proctor.extend(10); done('مُدّد الوقت 10 دقائق', 'وصل الإشعار إلى جميع الطلاب') })}
        />
        <CtlTile icon={Megaphone} tone="indigo" label="رسالة للطلاب" sub={exam.adminNote ? 'أُرسلت رسالة' : 'تظهر أعلى شاشة الاختبار'} disabled={ended} onPress={() => nav.openSheet('examAdminMessage', { title: 'رسالة إلى الطلاب' })} />
        <CtlTile
          icon={StopCircle}
          tone="red"
          label="إنهاء الاختبار"
          sub="تسليم تلقائي للجميع"
          disabled={phase === 'idle' || ended}
          onPress={() =>
            nav.alert({
              title: 'إنهاء الاختبار؟',
              message: 'ستُسلَّم الإجابات الحالية لجميع الطلاب تلقائياً ويُلغى قفل الأجهزة. لا يمكن التراجع عن هذا الإجراء.',
              actions: [
                { label: 'إلغاء', style: 'cancel' },
                { label: 'إنهاء الاختبار', style: 'destructive', onPress: () => { proctor.end(); done('انتهى الاختبار', 'سُلّمت إجابات جميع الطلاب وأُلغي القفل') } },
              ],
            })
          }
        />
      </div>
      {exam.adminNote && (
        <div className="exad-lastnote">
          <Megaphone size={14} weight="fill" /> آخر رسالة: «{exam.adminNote}»
        </div>
      )}
      <Pressable
        feedback="dim"
        className="ex-link"
        style={{ marginTop: 10 }}
        onPress={() =>
          nav.alert({
            title: 'إعادة ضبط العرض التجريبي؟',
            message: 'تعود الجلسة إلى حالتها المجدولة ويُمسح اختبار هذا الجهاز وسجل الإجراءات.',
            actions: [{ label: 'إلغاء', style: 'cancel' }, { label: 'إعادة الضبط', style: 'destructive', onPress: () => { proctor.reset(); nav.toast({ title: 'أُعيد ضبط العرض', tone: 'info' }) } }],
          })
        }
      >
        <ArrowCounterClockwise size={14} weight="bold" /> إعادة ضبط العرض التجريبي
      </Pressable>
    </motion.section>
  )
}

function confirm(title: string, message: string, label: string, run: () => void) {
  nav.alert({ title, message, actions: [{ label: 'إلغاء', style: 'cancel' }, { label, style: 'primary', onPress: run }] })
}

function CtlTile({ icon: I, tone, label, sub, onPress, disabled }: { icon: Icon; tone: string; label: string; sub: string; onPress?: () => void; disabled?: boolean }) {
  return (
    <Pressable feedback="scale" className={['exad-ctl-tile', `t-${tone}`].join(' ')} onPress={onPress} disabled={disabled}>
      <span className="exad-ctl-icon">
        <I size={22} weight="fill" />
      </span>
      <span className="exad-ctl-label">{label}</span>
      <span className="exad-ctl-sub">{sub}</span>
    </Pressable>
  )
}

/* -------------------------------- Seat map -------------------------------- */
const SEAT_TONE: Record<SimStatus, string> = { active: 'green', paused: 'gold', waiting: 'teal', submitted: 'blue', ended: 'indigo', offline: 'orange', notjoined: 'slate', absent: 'red' }

function SeatMap({ list, stats }: { list: LiveStudent[]; stats: ReturnType<typeof rosterStats> }) {
  const bySeat = new Map(list.map((s) => [s.seat, s]))
  const total = list.length
  const seg = [
    { n: stats.locked, c: 'var(--green)', l: 'مقفل' },
    { n: stats.unlocked, c: 'var(--red)', l: 'غير مقفل' },
    { n: stats.submitted, c: 'var(--tint)', l: 'سلّم' },
    { n: total - stats.locked - stats.unlocked - stats.submitted, c: 'var(--fill-3)', l: 'غير متاح' },
  ]
  return (
    <motion.section {...fadeUp(4)}>
      <SectionHeader title="حالة الأجهزة والقفل" sub={<span className="row" style={{ gap: 6 }}>القاعة 2111 · 48 مقعداً <ConceptTag label="مخطط تصوري" /></span>} />
      <div className="card card-pad exad-seats">
        <div className="exad-lockbar" aria-label="توزيع حالة القفل">
          {seg.map((s, i) => (s.n > 0 ? <span key={i} style={{ flexGrow: s.n, background: s.c }} /> : null))}
        </div>
        <div className="exad-lock-legend">
          {seg.map((s, i) => (
            <span key={i}>
              <i style={{ background: s.c }} /> {s.l} <b className="num">{s.n}</b>
            </span>
          ))}
        </div>
        <div className="exad-board">السبورة · مكتب المراقب</div>
        <div className="exad-grid" style={{ gridTemplateColumns: `repeat(${SEAT_COLS / 2}, 1fr) 14px repeat(${SEAT_COLS / 2}, 1fr)` }}>
          {Array.from({ length: SEAT_ROWS }).flatMap((_, r) =>
            Array.from({ length: SEAT_COLS + 1 }).map((__, c) => {
              if (c === SEAT_COLS / 2) return <span key={`a${r}`} className="exad-aisle" />
              const col = c > SEAT_COLS / 2 ? c - 1 : c
              const seat = r * SEAT_COLS + col + 1
              const s = bySeat.get(seat)
              if (!s) return <span key={seat} className="exad-seat is-empty" aria-hidden />
              return (
                <Pressable
                  key={seat}
                  feedback="scale"
                  className={['exad-seat', `t-${SEAT_TONE[s.status]}`, s.isMurad ? 'is-me' : '', s.lock === 'unlocked' ? 'is-unlocked' : ''].join(' ')}
                  onPress={() => nav.push('examAdminStudent', { id: s.id })}
                  aria-label={`المقعد ${seat}: ${s.name} — ${STATUS_META[s.status].label}`}
                >
                  <span className="num">{seat}</span>
                  {s.warnings.length > 0 && <i className="exad-seat-warn" />}
                </Pressable>
              )
            }),
          )}
        </div>
        <div className="exad-seat-legend">
          {(['active', 'waiting', 'submitted', 'offline', 'paused', 'absent'] as SimStatus[]).map((k) => (
            <span key={k}>
              <i className={`t-${SEAT_TONE[k]}`} /> {STATUS_META[k].label}
            </span>
          ))}
          <span>
            <i className="is-me-dot" /> مراد (هذا الجهاز)
          </span>
        </div>
      </div>
    </motion.section>
  )
}

/* ---------------------------------- Feed ---------------------------------- */
const EVENT_ICON: Partial<Record<SimEvent['kind'], Icon>> = { 'leave-attempt': SignOut, 'focus-lost': Eye, offline: WifiSlash, unlocked: LockOpen, battery: BatteryLow, late: ClockCountdown }

function Feed({ list }: { list: LiveStudent[] }) {
  const [all, setAll] = useState(false)
  const items = list.flatMap((s) => s.warnings.map((w) => ({ s, w }))).sort((a, b) => b.w.t - a.w.t)
  const shown = all ? items : items.slice(0, 5)
  return (
    <motion.section {...fadeUp(5)}>
      <SectionHeader title="سجل التنبيهات" sub="يُرصد تلقائياً من أجهزة الطلاب (محاكاة)" action={items.length > 5 ? (all ? 'عرض أقل' : `الكل (${items.length})`) : undefined} onAction={() => setAll(!all)} />
      {items.length === 0 ? (
        <ListGroup>
          <ListRow icon={ShieldWarning} tone="green" title="لا توجد تنبيهات حتى الآن" subtitle="تظهر هنا محاولات الخروج وانقطاع الاتصال وحالات القفل فور حدوثها." wrap />
        </ListGroup>
      ) : (
        <ListGroup>
          {shown.map(({ s, w }, i) => (
            <ListRow
              key={`${s.id}-${w.t}-${i}`}
              icon={EVENT_ICON[w.kind] ?? Warning}
              tone={w.kind === 'offline' || w.kind === 'battery' || w.kind === 'late' ? 'orange' : 'red'}
              title={w.text}
              subtitle={
                <span>
                  {s.name} · المقعد <span className="num">{s.seat}</span> · {fmtTime(new Date(w.t))}
                  {s.isMurad && <span className="exad-me-tag">مباشر من هذا الجهاز</span>}
                </span>
              }
              wrap
              onPress={() => nav.push('examAdminStudent', { id: s.id })}
            />
          ))}
        </ListGroup>
      )}
    </motion.section>
  )
}

/* -------------------------------- Students -------------------------------- */
type Filter = 'all' | 'active' | 'waiting' | 'submitted' | 'warn' | 'offline'
const FILTERS: { v: Filter; l: string; f: (s: LiveStudent) => boolean }[] = [
  { v: 'all', l: 'الكل', f: () => true },
  { v: 'active', l: 'قيد الاختبار', f: (s) => s.status === 'active' || s.status === 'paused' },
  { v: 'waiting', l: 'بانتظار', f: (s) => s.status === 'waiting' || s.status === 'notjoined' },
  { v: 'submitted', l: 'سلّموا', f: (s) => s.status === 'submitted' || s.status === 'ended' },
  { v: 'warn', l: 'تنبيهات', f: (s) => s.warnings.length > 0 },
  { v: 'offline', l: 'غير متصلين', f: (s) => s.status === 'offline' || s.status === 'notjoined' || s.status === 'absent' },
]

function Students({ list, filter, setFilter }: { list: LiveStudent[]; filter: Filter; setFilter: (f: Filter) => void }) {
  const [q, setQ] = useState('')
  const [more, setMore] = useState(false)
  const f = FILTERS.find((x) => x.v === filter)!
  const query = q.trim()
  const rows = list.filter(f.f).filter((s) => !query || s.name.includes(query) || s.sid.includes(query) || String(s.seat) === query)
  const shown = more || query || filter !== 'all' ? rows : rows.slice(0, 8)
  return (
    <section className="ex-col" style={{ gap: 12 }}>
      <SectionHeader title="الطلاب" sub={<span className="row" style={{ gap: 6 }}>{plural(list.length, ['طالب واحد', 'طالبان', 'طلاب', 'طالباً'])} في القاعة 2111 <DemoTag label="أسماء افتراضية" /></span>} />
      <SearchField value={q} onChange={setQ} placeholder="ابحث بالاسم أو الرقم الجامعي أو المقعد" />
      <div className="hscroll exad-chips">
        {FILTERS.map((x) => (
          <Chip key={x.v} selected={filter === x.v} onPress={() => setFilter(x.v)}>
            {x.l} <span className="num" style={{ opacity: 0.6 }}>{list.filter(x.f).length}</span>
          </Chip>
        ))}
      </div>
      {rows.length === 0 ? (
        <div className="card">
          <EmptyState icon={Users} title="لا يوجد طلاب مطابقون" message="جرّب تصفية أخرى أو امسح البحث." />
        </div>
      ) : (
        <ListGroup>
          {shown.map((s) => (
            <StudentRow key={s.id} s={s} />
          ))}
          {shown.length < rows.length && <ListRow icon={ListBullets} tone="slate" title={`عرض جميع الطلاب (${rows.length})`} onPress={() => setMore(true)} />}
        </ListGroup>
      )}
    </section>
  )
}

function StudentRow({ s }: { s: LiveStudent }) {
  const meta = STATUS_META[s.status]
  return (
    <ListRow
      leading={
        <span className={['exad-av', s.isMurad ? 'is-me' : ''].join(' ')}>
          <Avatar name={s.name} size={36} />
          {s.warnings.length > 0 && <i className="exad-av-warn num">{s.warnings.length}</i>}
        </span>
      }
      title={
        <span className="row" style={{ gap: 6 }}>
          <span className="ellipsis">{s.name}</span>
          {s.isMurad && <span className="exad-me-tag">هذا الجهاز</span>}
        </span>
      }
      subtitle={
        <span>
          المقعد <span className="num">{s.seat}</span> ·{' '}
          {['active', 'paused', 'offline', 'submitted', 'ended'].includes(s.status) ? (
            <>
              أجاب <span className="num">{s.answered}</span> من <span className="num">{Q_TOTAL}</span>
            </>
          ) : (
            s.device.split(' — ')[0]
          )}
        </span>
      }
      accessory={
        <span className="ex-keep">
          <Badge tone={meta.tone}>{meta.label}</Badge>
        </span>
      }
      onPress={() => nav.push('examAdminStudent', { id: s.id })}
    />
  )
}

/* ------------------------------ Actions log ------------------------------- */
const LOG_TEXT: Record<LogEntry['kind'], string> = {
  open: 'بدء الاختبار',
  pause: 'إيقاف مؤقت',
  resume: 'استئناف الاختبار',
  extend: 'تمديد الوقت',
  end: 'إنهاء الاختبار',
  message: 'رسالة للطلاب',
  warn: 'تنبيه لطالب',
  'student-extend': 'تمديد وقت طالب',
  'student-end': 'إنهاء جلسة طالب',
  reset: 'إعادة ضبط',
}
const LOG_ICON: Record<LogEntry['kind'], Icon> = { open: Play, pause: Pause, resume: Play, extend: PlusCircle, end: StopCircle, message: Megaphone, warn: Warning, 'student-extend': PlusCircle, 'student-end': StopCircle, reset: ArrowCounterClockwise }

function ActionsLog({ log, list }: { log: LogEntry[]; list: LiveStudent[] }) {
  const name = (id?: string) => list.find((s) => s.id === id)?.name
  return (
    <section>
      <SectionHeader title="سجل إجراءات المراقب" sub="كل إجراء موثّق بالوقت" />
      {log.length === 0 ? (
        <ListGroup>
          <ListRow icon={ListBullets} tone="slate" title="لم تُتخذ إجراءات بعد" subtitle="تظهر هنا عمليات البدء والإيقاف والتمديد والرسائل." wrap />
        </ListGroup>
      ) : (
        <ListGroup>
          {log.slice(0, 6).map((l, i) => (
            <ListRow
              key={`${l.t}-${i}`}
              icon={LOG_ICON[l.kind]}
              tone={l.kind === 'end' || l.kind === 'student-end' ? 'red' : l.kind === 'pause' || l.kind === 'warn' ? 'gold' : 'blue'}
              title={`${LOG_TEXT[l.kind]}${l.kind === 'extend' || l.kind === 'student-extend' ? ` · ${l.text} دقائق` : ''}`}
              subtitle={[l.target ? name(l.target) : null, l.kind === 'message' ? `«${l.text}»` : null, `${PROCTOR.role} · ${fmtTimeLong(new Date(l.t))}`].filter(Boolean).join(' · ')}
              wrap
            />
          ))}
        </ListGroup>
      )}
    </section>
  )
}

/* ------------------------------- Other exams ------------------------------ */
function OtherExams() {
  // same source as the student screens (examTimetable → data/student upcomingExams)
  const list = useMemo(() => adminOtherExams(), [])
  if (list.length === 0) return null
  return (
    <section>
      <SectionHeader title="جلسات مجدولة أخرى" sub={<span className="row" style={{ gap: 6 }}>شعبة المستوى السابع — هندسة الحاسب <DemoTag /></span>} />
      <ListGroup>
        {list.map((e) => (
          <ListRow
            key={e.id}
            leading={<DateTile date={e.start} />}
            title={e.title}
            subtitle={
              <span>
                {dayLabel(e.start)} · {fmtTime(e.start)} · {e.durationMin} دقيقة
                <br />
                القاعة <span className="num">{e.room}</span> · <span className="en">{e.code}</span> · {plural(e.students, ['طالب واحد', 'طالبان', 'طلاب', 'طالباً'])}
              </span>
            }
            wrap
            accessory={<ModeBadge mode={e.mode} />}
            onPress={() =>
              nav.toast({
                title: `${e.title} — ${fmtDayMonth(e.start)} · ${fmtTime(e.start)}`,
                body:
                  e.mode === 'digital'
                    ? 'تُفتح لوحة الجلسة قبل موعدها بـ 30 دقيقة (تصور).'
                    : `اختبار ${MODE_LABEL[e.mode]} — يُتابع حضورياً في ${e.mode === 'practical' ? 'المعمل' : 'القاعة'} ${e.room}.`,
                tone: 'info',
              })
            }
          />
        ))}
      </ListGroup>
    </section>
  )
}

/* -------------------------- Message composer (sheet) ---------------------- */
const PRESETS = ['تبقّى 15 دقيقة على نهاية الاختبار.', 'يرجى إبقاء الأجهزة على الطاولة والالتزام بالهدوء.', 'توضيح للسؤال 5: المطلوب عنوان البث للشبكة المذكورة.', 'يرجى عدم مغادرة القاعة قبل التسليم وإذن المراقب.']

export function AdminMessageSheet() {
  const [text, setText] = useState('')
  const send = (t: string) => {
    const msg = t.trim()
    if (!msg) return
    proctor.message(msg)
    nav.closeSheet()
    done('أُرسلت الرسالة إلى الطلاب', 'تظهر أعلى شاشة الاختبار لدى 38 طالباً')
  }
  return (
    <div className="ex-col ex-sheet" style={{ gap: 14 }}>
      <ListGroup header="رسائل جاهزة">
        {PRESETS.map((p) => (
          <ListRow key={p} icon={Broadcast} tone="indigo" title={<span className="t-subhead">{p}</span>} wrap onPress={() => setText(p)} chevron={false} accessory={text === p ? <CheckCircle size={20} weight="fill" className="c-tint" /> : undefined} />
        ))}
      </ListGroup>
      <label className="field">
        <span className="field-label">نص الرسالة</span>
        <textarea className="textarea" value={text} onChange={(e) => setText(e.target.value)} placeholder="اكتب رسالة قصيرة وواضحة…" maxLength={140} style={{ minHeight: 84 }} />
        <span className="field-hint">
          <span className="num">{text.length}</span>/140 · تصل فوراً إلى جميع الطلاب في الجلسة (محاكاة)
        </span>
      </label>
      <Button full size="lg" icon={Megaphone} disabled={!text.trim()} onPress={() => send(text)}>
        إرسال إلى الطلاب
      </Button>
      <div className="row" style={{ justifyContent: 'center' }}>
        <SimPill />
      </div>
    </div>
  )
}

