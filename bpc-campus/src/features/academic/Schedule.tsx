import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BellRinging, Books, Coffee, Exam, MapPin, NavigationArrow, Sun, CalendarBlank } from '@phosphor-icons/react'
import { nav, setFlag, useFlag } from '@/app/store'
import { Screen, Card, SegmentedControl, Toggle, Pressable, Button, Notice, DemoTag, ConceptTag, StatusDot, useNow, EmptyState } from '@/ui'
import { classesOn, studyDay, SCHEDULE, STUDENT, type ClassSession } from '@/data/student'
import { roomByCode, buildingByNumber, levelName, directionsTo } from '@/data/campus'
import { addDays, fmtDayMonth, fmtDuration, fmtTime, startOfDay } from '@/lib/time'
import { examTimetable, type TimetableExam } from '@/features/exams/data'
import { WEEK_AR, WEEK_SHORT, minutesOf, semesterProgress } from './data'
import { fadeUp, nounFor, F_LECTURE, F_EXAM } from './parts'
import { CheckInStrip, slotFor } from './checkin'
import { plural } from '@/lib/arabic'

const PX = 1.32 // px per minute in the day timeline
/** Same rounding as the map feature (canonical room distance from P1). */
const fmtMeters = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)} كم` : `${m < 20 ? Math.max(1, Math.round(m)) : Math.round(m / 5) * 5} م`)

type Item =
  | { kind: 'class'; id: string; start: number; end: number; s: ClassSession }
  | { kind: 'exam'; id: string; start: number; end: number; e: TimetableExam }

const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
const toDate = (base: Date, min: number) => {
  const d = new Date(base)
  d.setHours(Math.floor(min / 60), min % 60, 0, 0)
  return d
}
const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'ص' : 'م'}`

function itemsFor(date: Date, weekday: number): Item[] {
  const cls: Item[] = classesOn(weekday).map((s) => ({ kind: 'class', id: s.id, start: minutesOf(s.start), end: minutesOf(s.end), s }))
  const ex: Item[] = examTimetable()
    .filter((e) => sameDay(e.start, date))
    .map((e) => {
      const st = e.start.getHours() * 60 + e.start.getMinutes()
      return { kind: 'exam', id: `x-${e.id}`, start: st, end: st + e.durationMin, e }
    })
  return [...cls, ...ex].sort((a, b) => a.start - b.start || (a.kind === 'exam' ? -1 : b.kind === 'exam' ? 1 : 0))
}

/** Assign side-by-side columns to overlapping items. */
function layout(items: Item[]) {
  const out: { it: Item; col: number; cols: number }[] = []
  let group: { it: Item; col: number }[] = []
  let groupEnd = -1
  const flush = () => {
    const cols = Math.max(1, ...group.map((g) => g.col + 1))
    group.forEach((g) => out.push({ ...g, cols }))
    group = []
  }
  for (const it of items) {
    if (it.start >= groupEnd && group.length) flush()
    const used = group.filter((g) => g.it.end > it.start).map((g) => g.col)
    let col = 0
    while (used.includes(col)) col++
    group.push({ it, col })
    groupEnd = Math.max(groupEnd, it.end)
  }
  if (group.length) flush()
  return out
}

export function Schedule() {
  const now = useNow(30000)
  const sd = useMemo(() => studyDay(now), [now.toDateString()])
  const [mode, setMode] = useState<'day' | 'week'>('day')
  const [day, setDay] = useState<number>(sd.weekday)
  const reminder = useFlag<boolean>('academic.classReminder', false)
  const weekStart = addDays(sd.date, -sd.weekday)
  const date = addDays(weekStart, day)
  const isToday = sd.isToday && day === sd.weekday
  const items = useMemo(() => itemsFor(date, day), [date.toDateString(), day])
  const sem = semesterProgress(now)

  return (
    <Screen title="جدولي الدراسي" subtitle={<span>{STUDENT.semester} · الأسبوع <span className="num">{sem.week}</span></span>}>
      <motion.div {...fadeUp(0)}>
        <SegmentedControl
          value={mode}
          onChange={setMode}
          options={[
            { value: 'day', label: 'اليوم' },
            { value: 'week', label: 'الأسبوع' },
          ]}
        />
      </motion.div>

      {mode === 'day' ? (
        <>
          <motion.div {...fadeUp(1)} className="ac-days" role="tablist" aria-label="أيام الأسبوع">
            {WEEK_SHORT.map((d, i) => {
              const dd = addDays(weekStart, i)
              const today = sd.isToday && i === sd.weekday
              return (
                <Pressable key={d} feedback="scale" className={['ac-day', day === i ? 'is-active' : '', today ? 'is-today' : ''].join(' ')} onPress={() => setDay(i)} aria-selected={day === i} aria-label={`${WEEK_AR[i]} ${fmtDayMonth(dd)}`}>
                  <span className="ac-day-name">{d}</span>
                  <span className="ac-day-num num">{dd.getDate()}</span>
                  <span className="ac-day-dots">
                    {classesOn(i).length > 0 && <i />}
                    {examTimetable().some((e) => sameDay(e.start, dd)) && <i className="is-gold" />}
                  </span>
                </Pressable>
              )
            })}
          </motion.div>

          {!sd.isToday && (
            <Notice tone="blue" icon={Sun} title="عطلة نهاية الأسبوع">
              لا توجد محاضرات يومي الجمعة والسبت. نعرض لك جدول الأسبوع القادم بدءاً من يوم الأحد {fmtDayMonth(sd.date)}.
            </Notice>
          )}

          <AnimatePresence mode="wait">
            <motion.div key={day} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }} className="col" style={{ gap: 16 }}>
              <DaySummary items={items} date={date} isToday={isToday} now={now} />
              {items.length ? <DayTimeline items={items} date={date} isToday={isToday} now={now} /> : <FreeDay day={day} />}
            </motion.div>
          </AnimatePresence>
        </>
      ) : (
        <WeekGrid weekStart={weekStart} todayIdx={sd.isToday ? sd.weekday : -1} />
      )}

      <motion.div {...fadeUp(3)}>
        <Card className="ac-remind">
          <div className="row" style={{ gap: 12 }}>
            <span className="ac-remind-icon">
              <BellRinging size={20} weight="fill" />
            </span>
            <div className="grow">
              <div className="t-subhead w6">تنبيه قبل المحاضرة بـ 10 دقائق</div>
              <div className="t-caption ink-3">مع رقم القاعة ووقت المشي المتوقع إليها</div>
            </div>
            <Toggle
              checked={reminder}
              label="تنبيه قبل المحاضرة بـ 10 دقائق"
              onChange={(v) => {
                setFlag('academic.classReminder', v)
                nav.toast(v ? { title: 'تم تفعيل تنبيهات المحاضرات', body: 'سنذكّرك قبل كل محاضرة بـ 10 دقائق (محاكاة).', tone: 'success' } : { title: 'أُوقفت تنبيهات المحاضرات', tone: 'info' })
              }}
            />
          </div>
        </Card>
      </motion.div>

      <div className="ac-source">
        <DemoTag label="جدول تجريبي" />
        <ConceptTag label="أرقام القاعات تصورية" />
      </div>
    </Screen>
  )
}

/* -------------------------------- Day summary ----------------------------- */
function DaySummary({ items, date, isToday, now }: { items: Item[]; date: Date; isToday: boolean; now: Date }) {
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const classes = items.filter((i) => i.kind === 'class').length
  const exams = items.filter((i) => i.kind === 'exam').length
  const live = isToday ? items.find((i) => i.start <= nowMin && i.end > nowMin) : undefined
  const next = isToday ? items.find((i) => i.start > nowMin) : items[0]
  const target = live ?? next
  const room = target ? (target.kind === 'class' ? target.s.room : target.e.room) : undefined
  const dir = room ? directionsTo(room) : null
  const title = target ? (target.kind === 'class' ? target.s.title : `اختبار ${target.e.title}`) : ''

  const headline = !items.length
    ? 'لا محاضرات'
    : isToday && !target
      ? 'انتهى يومك الدراسي'
      : [classes ? plural(classes, ['محاضرة واحدة', 'محاضرتان', 'محاضرات', 'محاضرة']) : '', exams ? plural(exams, ['اختبار واحد', 'اختباران', 'اختبارات', 'اختباراً']) : ''].filter(Boolean).join(' و')
  const slot = isToday && target?.kind === 'class' ? slotFor(target.s, date, now) : null

  return (
    <Card className={['ac-next', target?.kind === 'exam' ? 'is-exam' : ''].join(' ')}>
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <div>
          <div className="t-caption ink-3">
            {isToday ? 'اليوم' : WEEK_AR[date.getDay()]} · {fmtDayMonth(date)}
          </div>
          <div className="t-headline">{headline}</div>
        </div>
        {items.length > 0 && (
          <div className="ac-next-span t-caption ink-2 num">
            {fmtTime(toDate(date, items[0].start))} – {fmtTime(toDate(date, items[items.length - 1].end))}
          </div>
        )}
      </div>
      {target && room && (
        <div className="ac-next-body">
          <div className="ac-next-label">
            {live ? (
              <>
                <StatusDot tone="green" pulse /> الآن · متبقٍ {fmtDuration((live.end - nowMin) * 60000)}
              </>
            ) : isToday ? (
              <>التالي بعد {fmtDuration((target.start - nowMin) * 60000)}</>
            ) : (
              <>أول موعد · {fmtTime(toDate(date, target.start))}</>
            )}
          </div>
          <div className="t-subhead w6">{title}</div>
          <div className="t-caption ink-2">
            القاعة <span className="num">{room}</span>
            {dir ? ` · مبنى ${dir.building.number}، ${dir.floor.name}` : ''}
          </div>
          {dir && (
            <div className="t-caption ink-3">
              <span className="num">{fmtMeters(dir.totalMeters)}</span> · {plural(dir.minutes, ['دقيقة', 'دقيقتان', 'دقائق', 'دقيقة'])} مشياً من مواقف الطلاب (P1)
            </div>
          )}
          <div className="row" style={{ gap: 8, marginTop: 8 }}>
            <Button size="sm" icon={NavigationArrow} onPress={() => nav.present('wayfinding', { code: room })}>
              الاتجاهات
            </Button>
            <Button size="sm" variant="gray" icon={MapPin} onPress={() => nav.go('map', 'room', { code: room })}>
              على الخريطة
            </Button>
          </div>
          {slot && <CheckInStrip slot={slot} />}
        </div>
      )}
    </Card>
  )
}

/* -------------------------------- Day timeline ---------------------------- */
function DayTimeline({ items, date, isToday, now }: { items: Item[]; date: Date; isToday: boolean; now: Date }) {
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const start = Math.min(8 * 60, Math.floor(items[0].start / 60) * 60)
  const end = Math.max(start + 4 * 60, Math.ceil(Math.max(...items.map((i) => i.end)) / 60) * 60)
  const height = (end - start) * PX
  const hours = Array.from({ length: (end - start) / 60 + 1 }, (_, i) => start / 60 + i)
  const placed = layout(items)
  const gaps: { from: number; to: number }[] = []
  for (let i = 1; i < items.length; i++) {
    const prevEnd = Math.max(...items.slice(0, i).map((x) => x.end))
    if (items[i].start - prevEnd >= 55) gaps.push({ from: prevEnd, to: items[i].start })
  }
  const showNow = isToday && nowMin >= start && nowMin <= end

  return (
    <Card padded={false} className="ac-tl-card">
      <div className="ac-tl" style={{ height: height + 26 }}>
        {hours.map((h) => (
          <div key={h} className="ac-tl-hour" style={{ top: (h * 60 - start) * PX + 8 }}>
            <span className="num">{hourLabel(h)}</span>
            <i />
          </div>
        ))}
        <div className="ac-tl-lane" style={{ top: 8, height }}>
          {gaps.map((g) => {
            const mins = g.to - g.from
            const lib = mins >= 90
            return (
              <Pressable
                key={g.from}
                feedback="scale"
                className="ac-gap"
                style={{ top: (g.from - start) * PX + ((g.to - g.from) * PX) / 2 - 17 }}
                onPress={() => nav.go('map', 'place', { id: lib ? 'library' : 'cafeteria' })}
                aria-label={`وقت فراغ ${fmtDuration(mins * 60000)}`}
              >
                {lib ? <Books size={15} weight="bold" /> : <Coffee size={15} weight="bold" />}
                <span>
                  فراغ {fmtDuration(mins * 60000)} · {lib ? 'المكتبة المركزية قريبة' : 'استراحة في الكافتيريا'}
                </span>
              </Pressable>
            )
          })}
          {placed.map(({ it, col, cols }, i) => {
            const top = (it.start - start) * PX
            const h = (it.end - it.start) * PX - 4
            const past = isToday && it.end <= nowMin
            const live = isToday && it.start <= nowMin && it.end > nowMin
            const w = 100 / cols
            const style = { top, height: h, insetInlineStart: `calc(${w * col}% + ${col ? 3 : 0}px)`, width: `calc(${w}% - ${cols > 1 ? 3 : 0}px)` }
            return (
              <motion.div key={it.id} className="ac-ev-wrap" style={style} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i, duration: 0.25 }}>
                {it.kind === 'class' ? <ClassCard s={it.s} date={date} past={past} live={live} progress={live ? (nowMin - it.start) / (it.end - it.start) : 0} compact={h < 90 || cols > 1} /> : <ExamCard e={it.e} past={past} live={live} compact={h < 90 || cols > 1} />}
              </motion.div>
            )
          })}
          {showNow && (
            <div className="ac-now" style={{ top: (nowMin - start) * PX }} aria-label="الآن">
              <span className="ac-now-tag num">الآن {fmtTime(now).replace(/ [صم]$/, '')}</span>
              <i />
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}

function ClassCard({ s, date, past, live, progress, compact }: { s: ClassSession; date: Date; past: boolean; live: boolean; progress: number; compact: boolean }) {
  const r = roomByCode(s.room)
  const b = r ? buildingByNumber(r.building) : undefined
  return (
    <Pressable feedback="scale" className={['ac-ev', s.kind === 'lab' ? 'is-lab' : 'is-lecture', past ? 'is-past' : '', live ? 'is-live' : '', compact ? 'is-compact' : ''].join(' ')} onPress={() => nav.go('map', 'room', { code: s.room })} aria-label={`${s.title} — القاعة ${s.room}`}>
      <div className="ac-ev-top">
        <span className="num">
          {fmtTime(toDate(date, minutesOf(s.start)))} – {fmtTime(toDate(date, minutesOf(s.end)))}
        </span>
        {!compact && <span className="ac-ev-kind">{s.kind === 'lab' ? 'معمل' : 'محاضرة'}</span>}
        {!compact && <span className="ac-ev-room num">{s.room}</span>}
      </div>
      <div className="ac-ev-title">{s.title}</div>
      <div className="ac-ev-sub">
        {compact ? (
          <>
            القاعة <span className="num">{s.room}</span> · <span className="en">{s.code}</span>
          </>
        ) : (
          <>
            <span className="en">{s.code}</span> · {s.kind === 'lab' ? 'مشرف المعمل' : 'أستاذ المقرر'}
          </>
        )}
      </div>
      {!compact && b && r && (
        <div className="ac-ev-sub">
          <MapPin size={12} weight="fill" /> مبنى {b.number} · {levelName(r.level)}
        </div>
      )}
      {live && (
        <div className="ac-ev-progress">
          <span style={{ width: `${progress * 100}%` }} />
        </div>
      )}
    </Pressable>
  )
}

function ExamCard({ e, past, live, compact }: { e: TimetableExam; past: boolean; live: boolean; compact: boolean }) {
  const end = new Date(e.start.getTime() + e.durationMin * 60000)
  return (
    <Pressable feedback="scale" className={['ac-ev is-exam', past ? 'is-past' : '', live ? 'is-live' : '', compact ? 'is-compact' : ''].join(' ')} onPress={() => nav.go('exams', 'examDetail', { id: e.id })} aria-label={`اختبار ${e.title}`}>
      <div className="ac-ev-top">
        <span className="ac-ev-kind">
          <Exam size={12} weight="fill" /> اختبار
        </span>
        <span className="num">
          {fmtTime(e.start)} – {fmtTime(end)}
        </span>
        {!compact && <span className="ac-ev-room num">{e.room}</span>}
      </div>
      <div className="ac-ev-title">{e.title}</div>
      <div className="ac-ev-sub">
        {compact ? (
          <>
            القاعة <span className="num">{e.room}</span> · المقعد <span className="num">{e.seat}</span>
          </>
        ) : (
          <>
            {e.type} · المقعد <span className="num">{e.seat}</span>
          </>
        )}
      </div>
    </Pressable>
  )
}

function FreeDay({ day }: { day: number }) {
  return (
    <Card>
      <EmptyState
        icon={CalendarBlank}
        title={`لا محاضرات يوم ${WEEK_AR[day]}`}
        message="يوم خفيف — مناسب للمذاكرة أو حجز غرفة في المكتبة المركزية."
        action={
          <Button size="sm" variant="tinted" icon={Books} onPress={() => nav.go('map', 'place', { id: 'library' })}>
            المكتبة المركزية
          </Button>
        }
      />
    </Card>
  )
}

/* --------------------------------- Week grid ------------------------------ */
function WeekGrid({ weekStart, todayIdx }: { weekStart: Date; todayIdx: number }) {
  const start = 8 * 60
  const end = 16 * 60
  const PXW = 0.92
  const hours = Array.from({ length: (end - start) / 60 + 1 }, (_, i) => 8 + i)
  const exams = examTimetable()
  const weekEnd = addDays(weekStart, 5)
  const weekExams = exams.filter((e) => e.start >= startOfDay(weekStart) && e.start < weekEnd)
  const totalHours = SCHEDULE.reduce((s, x) => s + (minutesOf(x.end) - minutesOf(x.start)), 0) / 60
  return (
    <motion.div {...fadeUp(1)} className="col" style={{ gap: 14 }}>
      <div className="ac-week-stats">
        <div>
          <b className="num">{SCHEDULE.length}</b>
          <span>{nounFor(SCHEDULE.length, F_LECTURE)} أسبوعياً</span>
        </div>
        <div>
          <b className="num">{Math.round(totalHours * 10) / 10}</b>
          <span>ساعة تدريس</span>
        </div>
        <div>
          <b className="num">{weekExams.length}</b>
          <span>{weekExams.length === 0 ? 'اختبارات' : nounFor(weekExams.length, F_EXAM)} هذا الأسبوع</span>
        </div>
      </div>
      <Card padded={false} className="ac-week">
        <div className="ac-week-head">
          <span />
          {WEEK_SHORT.map((d, i) => (
            <span key={d} className={i === todayIdx ? 'is-today' : ''}>
              {d}
              <b className="num">{addDays(weekStart, i).getDate()}</b>
            </span>
          ))}
        </div>
        <div className="ac-week-body" style={{ height: (end - start) * PXW + 12 }}>
          {hours.map((h) => (
            <div key={h} className="ac-week-hour" style={{ top: (h * 60 - start) * PXW + 6 }}>
              <span className="num">{h % 12 === 0 ? 12 : h % 12}</span>
              <i />
            </div>
          ))}
          {WEEK_SHORT.map((_, d) => (
            <div key={d} className={['ac-week-col', d === todayIdx ? 'is-today' : ''].join(' ')} style={{ insetInlineStart: `calc(28px + ${d} * ((100% - 28px) / 5))` }}>
              {classesOn(d).map((s) => {
                const clash = weekExams.some((e) => {
                  const st = e.start.getHours() * 60 + e.start.getMinutes()
                  return e.start.getDay() === d && st < minutesOf(s.end) && st + e.durationMin > minutesOf(s.start)
                })
                return (
                  <Pressable key={s.id} feedback="scale" className={['ac-wk-ev', s.kind === 'lab' ? 'is-lab' : '', clash ? 'is-half-start' : ''].join(' ')} style={{ top: (minutesOf(s.start) - start) * PXW + 6, height: (minutesOf(s.end) - minutesOf(s.start)) * PXW - 3 }} onPress={() => nav.push('course', { code: s.code })} aria-label={`${s.title} ${WEEK_AR[d]}`}>
                    {clash ? (
                      <>
                        <span className="num">{s.code.replace(/^\D+/, '')}</span>
                        <small className="en">{s.code.replace(/\d+$/, '')}</small>
                      </>
                    ) : (
                      <>
                        <span className="en">{s.code}</span>
                        <small className="num">{s.room}</small>
                      </>
                    )}
                  </Pressable>
                )
              })}
              {weekExams
                .filter((e) => e.start.getDay() === d)
                .map((e) => {
                  const st = e.start.getHours() * 60 + e.start.getMinutes()
                  if (st < start || st > end) return null
                  const clash = classesOn(d).some((s) => minutesOf(s.start) < st + e.durationMin && minutesOf(s.end) > st)
                  return (
                    <Pressable key={e.id} feedback="scale" className={['ac-wk-ev is-exam', clash ? 'is-half' : ''].join(' ')} style={{ top: (st - start) * PXW + 6, height: e.durationMin * PXW - 3 }} onPress={() => nav.go('exams', 'examDetail', { id: e.id })} aria-label={`اختبار ${e.title}`}>
                      {clash ? <Exam size={13} weight="fill" /> : <span>اختبار</span>}
                      <small className={clash ? 'num' : 'en'}>{clash ? e.code.replace(/^\D+/, '') : e.code}</small>
                    </Pressable>
                  )
                })}
            </div>
          ))}
        </div>
      </Card>
      <div className="ac-week-legend">
        <span className="is-lecture"><i />محاضرة</span>
        <span className="is-lab"><i />معمل</span>
        <span className="is-exam"><i />اختبار</span>
        <span className="t-caption ink-3">اضغط على المقرر لعرض تفاصيله</span>
      </div>
    </motion.div>
  )
}
