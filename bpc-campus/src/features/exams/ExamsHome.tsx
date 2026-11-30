import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Monitor, CalendarPlus, ChartLineUp, CaretLeft, ShieldCheck, Trophy, HourglassMedium, Broadcast } from '@phosphor-icons/react'
import { nav, useStore } from '@/app/store'
import { Screen, SegmentedControl, ListGroup, ListRow, SectionHeader, DemoTag, Ring, IconButton, Badge, Card, Pressable, ProgressBar, StatusDot, OfficialTag, useNow } from '@/ui'
import { STUDENT } from '@/data/student'
import { fmtDayMonth, fmtHijri, fmtTime, fmtWeekday } from '@/lib/time'
import { plural } from '@/lib/arabic'
import { examTimetable, examEnd, MIDTERM1, readinessItems, ruleById, SRC_BYLAWS, type TimetableExam } from './data'
import { NONE, ExamPass, DateTile, ModeBadge, dayLabel, isToday, fadeUp } from './parts'
import { useCohort, useExamWatchdog, answeredCount, Q_TOTAL } from './session'

type Seg = 'upcoming' | 'timetable' | 'results'

export function ExamsHome() {
  useExamWatchdog()
  const [seg, setSeg] = useState<Seg>('upcoming')
  const list = useMemo(() => examTimetable(), [])
  return (
    <Screen
      title="الاختبارات"
      subtitle={STUDENT.semester}
      trailing={<IconButton icon={Monitor} label="لوحة مراقبة الاختبارات — تصور إداري" onPress={() => nav.push('examAdmin')} />}
    >
      <SegmentedControl<Seg>
        options={[
          { value: 'upcoming', label: 'القادمة' },
          { value: 'timetable', label: 'الجدول' },
          { value: 'results', label: 'النتائج' },
        ]}
        value={seg}
        onChange={setSeg}
      />
      {seg === 'upcoming' && <Upcoming list={list} />}
      {seg === 'timetable' && <Timetable list={list} />}
      {seg === 'results' && <Results />}
    </Screen>
  )
}

/* -------------------------------- Upcoming -------------------------------- */
function Upcoming({ list }: { list: TimetableExam[] }) {
  const next = list[0]
  const rest = list.slice(1)
  const checked = useStore((s) => (s.flags[`exams.ready.${next.id}`] as string[] | undefined) ?? NONE)
  const items = readinessItems(next.mode)
  const doneCount = checked.filter((id) => items.some((i) => i.id === id)).length
  const ready = doneCount / items.length
  const now = useNow(30000)
  const finished = useStore((s) => next.id === 'net' && (s.exam.status === 'submitted' || s.exam.status === 'ended'))

  return (
    <>
      <motion.div {...fadeUp(0)}>
        <ExamPass exam={next} />
      </motion.div>

      {!finished && <motion.div {...fadeUp(1)}>
        <Card onPress={() => nav.push('examDetail', { id: next.id })} className="ex-ready-card">
          <Ring value={ready} size={58} stroke={7}>
            <span className="t-subhead w7 num">{Math.round(ready * 100)}%</span>
          </Ring>
          <div className="grow">
            <div className="t-headline">جاهزيتك لاختبار {next.title}</div>
            <div className="t-footnote ink-2">
              {ready >= 1 ? 'أكملت قائمة الاستعداد — بالتوفيق!' : `أكملت ${doneCount} من ${items.length} خطوات الاستعداد`}
            </div>
          </div>
          <CaretLeft size={16} weight="bold" className="ink-3" />
        </Card>
      </motion.div>}

      <section>
        <SectionHeader title="الاختبارات القادمة" sub={<span className="row" style={{ gap: 6 }}>الاختبارات الفصلية والعملية <DemoTag /></span>} />
        <ListGroup>
          {rest.map((e, i) => (
            <ListRow
              key={e.id}
              leading={<DateTile date={e.start} />}
              title={e.title}
              subtitle={`${dayLabel(e.start, now)} · ${fmtTime(e.start)} · القاعة ${e.room}`}
              accessory={<ModeBadge mode={e.mode} />}
              onPress={() => nav.push('examDetail', { id: e.id })}
            />
          ))}
        </ListGroup>
      </section>

      <AdminEntry />
    </>
  )
}

function AdminEntry() {
  const cohort = useCohort()
  const live = cohort.phase === 'open' || cohort.phase === 'paused'
  return (
    <motion.div {...fadeUp(3)}>
      <Pressable className="ex-admin-entry" onPress={() => nav.push('examAdmin')}>
        <span className="ex-admin-entry-icon">
          <ShieldCheck size={24} weight="duotone" />
        </span>
        <div className="grow">
          <div className="row" style={{ gap: 6 }}>
            <span className="t-headline">لوحة مراقبة الاختبارات</span>
          </div>
          <div className="t-footnote ink-2">تصور إداري: متابعة الجلسات الرقمية مباشرة — الحضور، حالة القفل، التنبيهات وإجراءات المراقب.</div>
          <div className="row" style={{ gap: 6, marginTop: 8 }}>
            <Badge tone="indigo">تصور إداري</Badge>
            {live ? (
              <Badge tone="green" icon={Broadcast}>
                جلسة نشطة الآن
              </Badge>
            ) : (
              <Badge tone="slate">جلسة واحدة اليوم</Badge>
            )}
          </div>
        </div>
        <CaretLeft size={16} weight="bold" className="ink-3" />
      </Pressable>
    </motion.div>
  )
}

/* -------------------------------- Timetable ------------------------------- */
function Timetable({ list }: { list: TimetableExam[] }) {
  const groups = useMemo(() => {
    const m = new Map<string, TimetableExam[]>()
    for (const e of list) {
      const k = e.start.toDateString()
      if (!m.has(k)) m.set(k, [])
      m.get(k)!.push(e)
    }
    return [...m.values()]
  }, [list])
  const digital = list.filter((e) => e.mode === 'digital').length
  const [added, setAdded] = useState(false)

  return (
    <>
      <motion.div className="ex-tt-summary" {...fadeUp(0)}>
        <div className="ex-tt-stat">
          <span className="ex-tt-stat-n num">{list.length}</span>
          <span className="ex-tt-stat-l">اختبارات</span>
        </div>
        <div className="ex-tt-stat">
          <span className="ex-tt-stat-n num">{digital}</span>
          <span className="ex-tt-stat-l">رقمية</span>
        </div>
        <div className="ex-tt-stat">
          <span className="ex-tt-stat-n num">{groups.length}</span>
          <span className="ex-tt-stat-l">أيام</span>
        </div>
        <Pressable
          feedback="scale"
          className={['ex-tt-cal', added ? 'is-on' : ''].join(' ')}
          onPress={() => {
            setAdded(!added)
            nav.toast(added ? { title: 'أُزيلت المواعيد من التقويم', tone: 'info' } : { title: `أُضيفت ${plural(list.length, ['موعد واحد', 'موعدان', 'مواعيد', 'موعداً'])} إلى تقويم iPhone`, body: 'مع تنبيه قبل كل اختبار بساعة (محاكاة)', tone: 'success' })
          }}
          aria-label="إضافة الجدول إلى التقويم"
        >
          <CalendarPlus size={20} weight={added ? 'fill' : 'regular'} />
          <span>{added ? 'في التقويم' : 'إلى التقويم'}</span>
        </Pressable>
      </motion.div>

      {groups.map((g, gi) => {
        const d = g[0].start
        return (
          <motion.div key={d.toDateString()} {...fadeUp(gi + 1)}>
            <ListGroup
              header={
                <span className="ex-tt-head">
                  <b>{isToday(d) ? 'اليوم' : fmtWeekday(d)}</b> · {fmtDayMonth(d)} <span className="ink-3">· {fmtHijri(d)}</span>
                </span>
              }
            >
              {g.map((e) => (
                <ListRow
                  key={e.id}
                  leading={
                    <span className="ex-tt-time">
                      <span className="num">{fmtTime(e.start).split(' ')[0]}</span>
                      <span>{fmtTime(e.start).split(' ')[1]}</span>
                    </span>
                  }
                  title={
                    <span className="row" style={{ gap: 6 }}>
                      <span className="ellipsis">{e.title}</span>
                    </span>
                  }
                  subtitle={
                    <>
                      <span className="en">{e.code}</span> · حتى {fmtTime(examEnd(e))}
                      <br />
                      القاعة <span className="num">{e.room}</span> · المقعد <span className="num">{e.seat}</span>
                    </>
                  }
                  wrap
                  accessory={<ModeBadge mode={e.mode} />}
                  onPress={() => nav.push('examDetail', { id: e.id })}
                />
              ))}
            </ListGroup>
          </motion.div>
        )
      })}
      <div className="ex-foot-note">
        <DemoTag /> مواعيد الاختبارات الفصلية والعملية توضيحية. أما النهائية: <OfficialTag compact source={`${SRC_BYLAWS.doc} — ${ruleById('calendar').ref}`} /> «{ruleById('calendar').text}»
      </div>
    </>
  )
}

/* --------------------------------- Results -------------------------------- */
function Results() {
  const e = useStore((s) => s.exam)
  const theory = MIDTERM1
  const total = theory.reduce((s, r) => s + r.score, 0)
  const outOf = theory.reduce((s, r) => s + r.outOf, 0)
  const pct = total / outOf
  const aboveAvg = theory.filter((r) => r.score > r.avg).length
  const best = [...theory].sort((a, b) => b.score / b.outOf - a.score / a.outOf)[0]
  const submitted = e.status === 'submitted' || e.status === 'ended'
  const inProgress = e.status === 'live' || e.status === 'paused'

  return (
    <>
      <motion.div {...fadeUp(0)}>
        <Card className="ex-res-hero">
          <Ring value={pct} size={92} stroke={10}>
            <div className="col" style={{ gap: 0, alignItems: 'center' }}>
              <span className="t-title2 num">{Math.round(pct * 100)}%</span>
              <span className="t-caption ink-3">المجموع</span>
            </div>
          </Ring>
          <div className="grow">
            <div className="t-caption ink-3">الاختبار الفصلي الأول</div>
            <div className="t-headline">
              {total} من {outOf} درجة
            </div>
            <div className="ex-res-facts">
              <span>
                <ChartLineUp size={14} weight="bold" className="c-green" /> أعلى من متوسط الشعبة في {aboveAvg} من {theory.length}
              </span>
              <span>
                <Trophy size={14} weight="bold" className="c-gold" /> أفضل نتيجة: {best.title}
              </span>
            </div>
          </div>
        </Card>
      </motion.div>

      <ListGroup header="الاختبار الفصلي الثاني">
        <ListRow
          icon={submitted ? ShieldCheck : HourglassMedium}
          tone={submitted ? 'green' : inProgress ? 'orange' : 'slate'}
          title="شبكات الحاسب — اختبار رقمي"
          subtitle={submitted ? `تم التسليم · ${answeredCount(e)} من ${Q_TOTAL} إجابة · تُعلن النتيجة بعد التصحيح والاعتماد` : inProgress ? 'الاختبار جارٍ الآن' : 'لم يُعقد بعد — اليوم'}
          wrap
          onPress={() => (submitted || inProgress ? nav.present('examSession', { id: 'net' }) : nav.push('examDetail', { id: 'net' }))}
        />
      </ListGroup>

      <section>
        <SectionHeader title="نتائج الاختبار الفصلي الأول" sub={<span className="row" style={{ gap: 6 }}>مقارنة بمتوسط الشعبة <DemoTag /></span>} />
        <div className="ex-res-list">
          {theory.map((r, i) => (
            <motion.div key={r.code} {...fadeUp(i + 1)}>
              <ResultRow r={r} />
            </motion.div>
          ))}
        </div>
      </section>
      <div className="ex-foot-note">
        <OfficialTag compact source={`${SRC_BYLAWS.doc} — ${ruleById('grades').ref}`} /> «{ruleById('grades').text}»
      </div>
    </>
  )
}

function ResultRow({ r }: { r: (typeof MIDTERM1)[number] }) {
  const p = r.score / r.outOf
  const tone = p >= 0.85 ? 'green' : p >= 0.7 ? 'blue' : 'orange'
  return (
    <Pressable feedback="scale" className="ex-res-row" onPress={() => nav.push('course', { code: r.code })}>
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <div className="grow">
          <div className="t-subhead w6">{r.title}</div>
          <div className="t-caption ink-3">
            <span className="en">{r.code}</span> · {r.kind === 'lab' ? 'الاختبار العملي الأول' : 'الاختبار الفصلي الأول'} · نُشرت قبل {plural(r.posted, ['يوم', 'يومين', 'أيام', 'يوماً'])}
          </div>
        </div>
        <div className="ex-res-score">
          <span className="num">{r.score}</span>
          <span className="ex-res-of num">/{r.outOf}</span>
        </div>
      </div>
      <div className="ex-res-bar">
        <ProgressBar value={p} tone={tone} height={6} />
        <span className="ex-res-avg" style={{ insetInlineStart: `${(r.avg / r.outOf) * 100}%` }} title="متوسط الشعبة" />
      </div>
      <div className="row between t-caption ink-3">
        <span className="row" style={{ gap: 5 }}>
          <StatusDot tone="slate" /> متوسط الشعبة <span className="num">{r.avg}</span>
        </span>
        <span>
          أعلى درجة <span className="num">{r.max}</span>
        </span>
      </div>
    </Pressable>
  )
}
