import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { BookOpen, CalendarCheck, ChalkboardTeacher, CheckCircle, Clock, Exam, Flask, GraduationCap, Lock, MapPin, Sparkle, UserCheck, UserCircle } from '@phosphor-icons/react'
import { nav } from '@/app/store'
import { useParams } from '@/app/route'
import { Screen, Card, KeyValue, ListGroup, ListRow, SectionHeader, Badge, EmptyState, IconTile, ProgressBar, ConceptTag, DemoTag, Pressable, useNow } from '@/ui'
import { courseByCode } from '@/data/studyplan'
import { roomByCode, buildingByNumber, levelName } from '@/data/campus'
import { fmtDayMonth, fmtTime, fmtWeekday, fmtRelative } from '@/lib/time'
import { examTimetable, MIDTERM1 } from '@/features/exams/data'
import { splitReqs, statusOf, planEntry, nameAr, hasOfficialAr, catById, categoryOf, isElective, sessionsOf, attRate, allowedAbsences, attState, GRADE_SCALE, WEEK_AR, SRC, yearLabel } from './data'
import { useAttendance, currentSlot, CheckInStrip } from './checkin'
import { STATUS, Source, Code, fadeUp, hoursAr } from './parts'
import { ChainView } from './CoursePeek'

export function CourseScreen() {
  const { code = '' } = useParams<{ code?: string }>()
  const c = useMemo(() => courseByCode(code), [code])
  if (!c)
    return (
      <Screen title="المقرر" compact>
        <EmptyState icon={BookOpen} title="المقرر غير موجود" message={`لم نجد المقرر ${code} في خطة هندسة الحاسب.`} />
      </Screen>
    )

  const entry = planEntry(c.code)
  const st = statusOf(c.code)
  const elective = isElective(c.code)
  const status = entry?.course.status
  const cat = catById(categoryOf(c))
  const reqs = splitReqs(c)
  const unmet = reqs.courses.filter((r) => statusOf(r) !== 'completed' && statusOf(r) !== 'in-progress')
  const title = nameAr(c)

  return (
    <Screen title={title} compact>
      {/* ------------------------------ Hero ------------------------------ */}
      <motion.div {...fadeUp(0)}>
        <Card className="ac-course-hero">
          <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
            <Code>{c.code}</Code>
            <span className="ac-peek-cat" style={{ ['--cat' as any]: cat.color }}>
              <i />
              {cat.short}
            </span>
            {elective && entry && <Badge tone="indigo" icon={Sparkle}>ضمن الساعات الاختيارية</Badge>}
          </div>
          <h1 className="t-title1" style={{ marginTop: 8 }}>{title}</h1>
          <div className="t-subhead ink-2 en">{c.name_en}</div>
          {!hasOfficialAr(c) && <div className="t-caption ink-3" style={{ marginTop: 2 }}>الاسم العربي ترجمة توضيحية — يرد المقرر في المصدر بالإنجليزية</div>}
          <div className="ac-credit-row">
            <div>
              <b className="num">{c.credits}</b>
              <span>ساعات معتمدة</span>
            </div>
            <div>
              <b className="num">{c.theory ?? 0}</b>
              <span>وحدات نظرية</span>
            </div>
            <div>
              <b className="num">{c.practical ?? 0}</b>
              <span>وحدات عملية</span>
            </div>
          </div>
          <StatusBanner code={c.code} status={status} elective={elective && !entry} unmet={unmet} grade={entry?.course.grade} semesterLabel={entry?.semester.label} />
        </Card>
      </motion.div>

      {/* --------------------------- Current course --------------------------- */}
      {status === 'in-progress' && <CurrentCourse code={c.code} />}

      {/* --------------------------- Prerequisites ---------------------------- */}
      <motion.section {...fadeUp(3)}>
        <SectionHeader title="المتطلبات وما يفتحه المقرر" sub="اضغط على أي مقرر للانتقال إليه" />
        <Card>
          <ChainView code={c.code} onOpen={(k) => nav.push('course', { code: k })} />
        </Card>
      </motion.section>

      {/* ----------------------------- In the plan ---------------------------- */}
      <motion.section {...fadeUp(4)}>
        <SectionHeader title="في الخطة الدراسية" />
        <Card>
          <KeyValue
            rows={[
              { label: 'موقعه في الخطة', value: entry ? entry.semester.label : 'ضمن الساعات الاختيارية', hint: entry ? `${yearLabel(entry.semester.year)}${entry.option === 'B' ? ' · مسار التدريب التعاوني' : ''}` : 'الفصول 7–10 بموافقة المرشد' },
              { label: 'نوع المقرر', value: cat.ar },
              { label: 'المتطلبات السابقة', value: reqs.courses.length || reqs.notes.length ? [...reqs.courses, ...reqs.notes].join('، ') : 'لا يوجد' },
              ...(reqs.coreqs.length ? [{ label: 'متطلب متزامن', value: reqs.coreqs.join('، ') }] : []),
              { label: 'زمن الاتصال الأسبوعي', value: contactTime(c.theory ?? 0, c.practical ?? 0), hint: 'الوحدة النظرية 50 دقيقة · العملية 100 دقيقة' },
            ]}
          />
        </Card>
        <div style={{ marginTop: 10 }}>
          <Source>{SRC.plan.short} — الاسم والساعات والمتطلبات ونوع المقرر</Source>
        </div>
      </motion.section>
    </Screen>
  )
}

function contactTime(th: number, pr: number) {
  const mins = th * 50 + pr * 100
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (!mins) return '—'
  return [h ? `${h} س` : '', m ? `${m} د` : ''].filter(Boolean).join(' ')
}

/* ------------------------------ Status banner ----------------------------- */
function StatusBanner({ code, status, elective, unmet, grade, semesterLabel }: { code: string; status?: string; elective: boolean; unmet: string[]; grade?: string; semesterLabel?: string }) {
  if (status === 'completed' && grade) {
    const g = GRADE_SCALE[grade]
    return (
      <div className="ac-banner is-done">
        <CheckCircle size={22} weight="fill" />
        <div className="grow">
          <div className="t-subhead w6">مكتمل · {semesterLabel}</div>
          <div className="t-caption ink-2">التقدير {g?.ar} · {g?.points.toFixed(2)} من 5.00 نقاط</div>
        </div>
        <span className="ac-grade is-lg en">{grade}</span>
        <DemoTag label="تجريبي" />
      </div>
    )
  }
  if (status === 'in-progress')
    return (
      <div className="ac-banner is-now">
        <Clock size={22} weight="fill" />
        <div className="grow">
          <div className="t-subhead w6">تدرسه هذا الفصل</div>
          <div className="t-caption ink-2">الفصل الدراسي الأول 1448 هـ · {code === 'COE455' ? 'ضمن الساعات الاختيارية (1)' : semesterLabel}</div>
        </div>
        <DemoTag label="تجريبي" />
      </div>
    )
  if (elective)
    return (
      <div className="ac-banner is-elective">
        <Sparkle size={22} weight="fill" />
        <div className="grow">
          <div className="t-subhead w6">مقرر اختياري متاح</div>
          <div className="t-caption ink-2">يُسجَّل ضمن الساعات الاختيارية بموافقة المرشد الأكاديمي</div>
        </div>
      </div>
    )
  if (unmet.length)
    return (
      <div className="ac-banner is-locked">
        <Lock size={22} weight="fill" />
        <div className="grow">
          <div className="t-subhead w6">متبقٍ — يتطلب إكمال {unmet.join('، ')}</div>
          <div className="t-caption ink-2">لن يُتاح تسجيله قبل اجتياز المتطلبات السابقة</div>
        </div>
      </div>
    )
  return (
    <div className="ac-banner is-ready">
      <GraduationCap size={22} weight="fill" />
      <div className="grow">
        <div className="t-subhead w6">متبقٍ — مستوفٍ للمتطلبات</div>
        <div className="t-caption ink-2">{semesterLabel ? `مقرر في ${semesterLabel} من الخطة` : 'يمكن تسجيله مع المرشد الأكاديمي'}</div>
      </div>
      <DemoTag label="تجريبي" />
    </div>
  )
}

/* ------------------------------ Current course ---------------------------- */
function CurrentCourse({ code }: { code: string }) {
  const sessions = sessionsOf(code)
  const hasLab = sessions.some((s) => s.kind === 'lab')
  const now = useNow(30000)
  const slot = currentSlot(now)
  const todaySlot = slot && slot.s.code === code ? slot : null
  const exam = examTimetable()
    .filter((e) => e.code === code && e.start.getTime() + e.durationMin * 60000 > Date.now())
    .sort((a, b) => a.start.getTime() - b.start.getTime())[0]
  const mid = MIDTERM1.find((m) => m.code === code)
  const att = useAttendance().of(code)
  return (
    <>
      {todaySlot && (
        <motion.div {...fadeUp(1)}>
          <Card className="ac-ci-course">
            <div className="t-caption ink-3">
              {todaySlot.live ? 'المحاضرة جارية الآن' : 'محاضرتك التالية اليوم'} · القاعة <span className="num">{todaySlot.s.room}</span>
            </div>
            <CheckInStrip slot={todaySlot} />
          </Card>
        </motion.div>
      )}
      <motion.section {...fadeUp(1)}>
        <SectionHeader title="المحاضرات الأسبوعية" sub={<span className="row" style={{ gap: 6 }}><DemoTag /><ConceptTag label="القاعات تصورية" /></span>} />
        <ListGroup>
          {sessions.map((s) => {
            const r = roomByCode(s.room)
            const b = r ? buildingByNumber(r.building) : undefined
            return (
              <ListRow
                key={s.id}
                icon={s.kind === 'lab' ? Flask : ChalkboardTeacher}
                tone={s.kind === 'lab' ? 'teal' : 'blue'}
                title={
                  <span>
                    {WEEK_AR[s.day]} · <span className="num">{fmtTime(at(s.start))} – {fmtTime(at(s.end))}</span>
                  </span>
                }
                subtitle={
                  <span>
                    {s.kind === 'lab' ? 'معمل' : 'محاضرة'} · القاعة <span className="num">{s.room}</span>
                    {b && r ? ` · مبنى ${b.number}، ${levelName(r.level)}` : ''}
                  </span>
                }
                accessory={<MapPin size={18} weight="fill" className="c-tint" />}
                onPress={() => nav.go('map', 'room', { code: s.room })}
              />
            )
          })}
          <ListRow icon={UserCircle} tone="slate" title={hasLab ? 'مشرف المعمل' : 'أستاذ المقرر'} subtitle="يظهر اسم عضو هيئة التدريس عند الربط بالنظام الأكاديمي" chevron={false} />
        </ListGroup>
      </motion.section>

      <motion.div {...fadeUp(2)} className="grid-2">
        {exam ? (
          <Card className="ac-mini" onPress={() => nav.go('exams', 'examDetail', { id: exam.id })}>
            <IconTile icon={Exam} tone="gold" size={32} />
            <div className="t-caption ink-3" style={{ marginTop: 8 }}>{exam.type}</div>
            <div className="t-subhead w6">{fmtWeekday(exam.start)} {fmtDayMonth(exam.start)}</div>
            <div className="t-caption c-gold w6">{fmtTime(exam.start)} · {fmtRelative(exam.start)}</div>
          </Card>
        ) : (
          <Card className="ac-mini" onPress={() => nav.go('exams', 'exams')}>
            <IconTile icon={CalendarCheck} tone="slate" size={32} />
            <div className="t-caption ink-3" style={{ marginTop: 8 }}>الاختبارات</div>
            <div className="t-subhead w6">لا يوجد اختبار قريب</div>
            <div className="t-caption ink-3">جدول الاختبارات</div>
          </Card>
        )}
        {att ? (
          <Card className="ac-mini" onPress={() => nav.push('attendance')}>
            <IconTile icon={UserCheck} tone={attState(att) === 'ok' ? 'green' : 'orange'} size={32} />
            <div className="t-caption ink-3" style={{ marginTop: 8 }}>الحضور</div>
            <div className="t-subhead w6 num">{Math.round(attRate(att) * 100)}%</div>
            <div className="ac-mini-bar">
              <ProgressBar value={attRate(att)} tone={attState(att) === 'ok' ? 'green' : 'orange'} height={5} />
            </div>
            <div className="t-caption ink-3">
              الغياب <span className="num">{att.absent}</span> من <span className="num">{allowedAbsences(att)}</span> مسموحة
            </div>
          </Card>
        ) : (
          <div />
        )}
      </motion.div>

      {mid && (
        <motion.div {...fadeUp(2)}>
          <Pressable feedback="scale" className="card card-pad ac-midterm" onPress={() => nav.go('exams', 'exams')}>
            <div className="row between">
              <div>
                <div className="t-caption ink-3">{mid.kind === 'lab' ? 'الاختبار العملي الأول' : 'الاختبار الفصلي الأول'}</div>
                <div className="t-headline">
                  <span className="num">{mid.score}</span>
                  <span className="ink-3 num"> / {mid.outOf}</span>
                </div>
              </div>
              <div className="ac-midterm-cmp">
                <span>متوسط الشعبة <b className="num">{mid.avg}</b></span>
                <span>أعلى درجة <b className="num">{mid.max}</b></span>
              </div>
            </div>
            <ProgressBar value={mid.score / mid.outOf} tone="blue" height={6} />
            <div className="row between">
              <span className="t-caption ink-3">نتيجتك أعلى من متوسط الشعبة بـ <span className="num">{Math.round((mid.score - mid.avg) * 10) / 10}</span> درجة</span>
              <DemoTag label="درجات تجريبية" />
            </div>
          </Pressable>
        </motion.div>
      )}
    </>
  )
}

const at = (t: [number, number]) => {
  const d = new Date()
  d.setHours(t[0], t[1], 0, 0)
  return d
}
