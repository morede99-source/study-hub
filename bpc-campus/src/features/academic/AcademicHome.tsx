import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { ArrowsClockwise, CalendarBlank, CalendarCheck, ChalkboardTeacher, Exam, GraduationCap, Medal, Path, UserCheck, UserCircle } from '@phosphor-icons/react'
import { nav, onReset } from '@/app/store'
import { Screen, Card, ActivityRings, ListGroup, ListRow, SectionHeader, Badge, Avatar, DemoTag, OfficialTag, Skeleton, useNow, useFakeLoad } from '@/ui'
import { STUDENT, CURRENT_COURSES } from '@/data/student'
import { placeById, levelName } from '@/data/campus'
import { plural } from '@/lib/arabic'
import { PROGRESS, PROGRAM, PROGRAMS, COLLEGES, semesterProgress, standing, honours, nameAr, currentCalendar, attRate, attState, sessionsOf, SRC } from './data'
import { CollegeIcon, Stat, Code, Pct, fadeUp, hoursAr, daysAway } from './parts'
import { useAttendance } from './checkin'
import { fmtDayMonth } from '@/lib/time'

/* First open per session shows a short «syncing» skeleton (≤ 450 ms). Cleared by «إعادة ضبط العرض». */
let synced = false
onReset(() => {
  synced = false
})

export function AcademicHome() {
  const fake = useFakeLoad(450)
  const loading = !synced && fake
  useEffect(() => {
    if (!fake) synced = true
  }, [fake])
  return (
    <Screen title="السجل الأكاديمي" subtitle={STUDENT.semester}>
      {loading ? <SyncSkeleton /> : <Record />}
    </Screen>
  )
}

function SyncSkeleton() {
  return (
    <div className="col ac-sync" style={{ gap: 16 }} aria-busy="true" aria-label="جارٍ المزامنة">
      <div className="ac-sync-pill">
        <ArrowsClockwise size={14} weight="bold" className="ac-spin" />
        جارٍ المزامنة مع السجل الأكاديمي…
      </div>
      <Card>
        <div className="row" style={{ gap: 12 }}>
          <Skeleton w={52} h={52} r={26} />
          <div className="grow col" style={{ gap: 8 }}>
            <Skeleton w="55%" h={16} />
            <Skeleton w="35%" h={12} />
          </div>
        </div>
        <Skeleton h={54} r={12} style={{ marginTop: 14 }} />
      </Card>
      <Card>
        <div className="row" style={{ gap: 18 }}>
          <Skeleton w={128} h={128} r={64} />
          <div className="grow col" style={{ gap: 14 }}>
            <Skeleton w="70%" h={14} />
            <Skeleton w="60%" h={14} />
            <Skeleton w="65%" h={14} />
          </div>
        </div>
      </Card>
      <div className="ac-stats">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} h={68} r={14} />
        ))}
      </div>
      <Card>
        <div className="col" style={{ gap: 14 }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="row" style={{ gap: 12 }}>
              <Skeleton w={30} h={30} r={8} />
              <div className="grow col" style={{ gap: 6 }}>
                <Skeleton w={`${60 - i * 6}%`} h={13} />
                <Skeleton w="30%" h={11} />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

function Record() {
  const now = useNow(60000)
  const p = PROGRESS
  const { overall: att, of: attendanceOf } = useAttendance()
  const sem = semesterProgress(now)
  const next = currentCalendar().find((e) => e.date > now)
  const hon = honours(p.gpa)
  const advising = placeById(STUDENT.advisorPlaceId)

  return (
    <>
      {/* --------------------------- Identity card --------------------------- */}
      <motion.div {...fadeUp(0)}>
        <Card className="ac-id">
          <div className="row" style={{ gap: 12 }}>
            <Avatar name={STUDENT.fullName} size={52} ring />
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="t-headline">{STUDENT.fullName}</div>
              <div className="t-caption ink-3 num">الرقم الجامعي {STUDENT.id}</div>
            </div>
            <Badge tone="green">{STUDENT.status}</Badge>
          </div>
          <div className="ac-id-prog">
            <CollegeIcon id="eit" size={36} />
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="t-subhead w6">{PROGRAM.nameAr}</div>
              <div className="t-caption ink-3">{STUDENT.college}</div>
            </div>
          </div>
          <div className="ac-id-grid">
            <div>
              <span>المستوى</span>
              <b>{STUDENT.levelName}</b>
            </div>
            <div>
              <span>السنة</span>
              <b>{STUDENT.year}</b>
            </div>
            <div>
              <span>القبول</span>
              <b className="num">{STUDENT.admitted}</b>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* ------------------------------- Rings ------------------------------- */}
      <motion.div {...fadeUp(1)}>
        <Card className="ac-rings" onPress={() => nav.push('studyPlan')}>
          <div className="row" style={{ gap: 18 }}>
            <ActivityRings values={[p.percent, sem.value, att.rate]} size={128} stroke={13} colors={['var(--gold-bright)', 'var(--tint)', 'var(--green)']} />
            <div className="grow col" style={{ gap: 10 }}>
              <RingLegend color="var(--gold-bright)" label="التقدم نحو التخرج" value={`${Math.round(p.percent * 100)}%`} sub={`${p.completed} / ${p.total} ساعة`} />
              <RingLegend color="var(--tint)" label="الفصل الحالي" value={`${Math.round(sem.value * 100)}%`} sub={`الأسبوع ${sem.week}`} />
              <RingLegend color="var(--green)" label="نسبة الحضور" value={`${Math.round(att.rate * 100)}%`} sub="جميع المقررات" />
            </div>
          </div>
        </Card>
      </motion.div>

      {/* ------------------------------- Stats ------------------------------- */}
      <motion.div {...fadeUp(2)} className="col" style={{ gap: 10 }}>
        <div className="ac-stats">
          <Stat value={p.completed} label="ساعة مكتملة" tone="gold" />
          <Stat value={p.inProgress} label="هذا الفصل" tone="tint" />
          <Stat value={p.remainingAfterCurrent} label="متبقية" />
          <Stat
            value={
              <span className="ltr">
                {p.gpa.toFixed(2)}
                <small>/5</small>
              </span>
            }
            label="المعدل التراكمي"
            tone="green"
          />
        </div>
        <Card className="ac-standing">
          <div className="row" style={{ gap: 10 }}>
            <span className="ac-standing-icon">
              <Medal size={20} weight="fill" />
            </span>
            <div className="grow">
              <div className="t-subhead w6">
                التقدير العام: {standing(p.gpa)}
                {hon && <span className="c-gold"> · ضمن نطاق {hon}</span>}
              </div>
              <div className="t-caption ink-3">وفق سلّم التقديرات ومراتب الشرف في لائحة الدراسة والاختبارات</div>
            </div>
          </div>
          <div className="ac-source" style={{ marginTop: 10 }}>
            <DemoTag label="المعدل تجريبي" />
            <OfficialTag compact />
            <span>{SRC.bylaws.short}</span>
          </div>
        </Card>
      </motion.div>

      {/* --------------------------- Current courses ------------------------- */}
      <motion.section {...fadeUp(3)}>
        <SectionHeader title="مقررات الفصل الحالي" sub={`${plural(CURRENT_COURSES.length, ['مقرر واحد', 'مقرران', 'مقررات', 'مقرراً'])} · ${hoursAr(p.inProgress)}`} action="الجدول" onAction={() => nav.push('schedule')} />
        <ListGroup>
          {CURRENT_COURSES.map((c) => {
            const a = attendanceOf(c.code)
            const st = a ? attState(a) : 'ok'
            return (
              <ListRow
                key={c.code}
                leading={<span className={['ac-cc-tile', sessionsOf(c.code)[0]?.kind === 'lab' ? 'is-lab' : ''].join(' ')}>{c.credits}</span>}
                title={nameAr(c)}
                subtitle={
                  <span className="row" style={{ gap: 6 }}>
                    <Code>{c.code}</Code>
                    {a && (
                      <span className={st === 'ok' ? 'ink-3' : 'c-orange w6'}>
                        حضور <Pct v={Math.round(attRate(a) * 100)} />
                      </span>
                    )}
                  </span>
                }
                onPress={() => nav.push('course', { code: c.code })}
              />
            )
          })}
        </ListGroup>
      </motion.section>

      {/* ------------------------------- Advisor ------------------------------ */}
      <motion.div {...fadeUp(4)}>
        <ListGroup header="الإرشاد الأكاديمي">
          <ListRow
            icon={UserCircle}
            tone="indigo"
            title={STUDENT.advisor}
            subtitle={advising ? `مكتب الإرشاد — مبنى ${advising.building}، ${levelName(advising.level)} · عرض الموقع` : 'عرض الموقع على الخريطة'}
            onPress={() => nav.go('map', 'place', { id: STUDENT.advisorPlaceId })}
          />
          {next && (
            <ListRow
              icon={CalendarCheck}
              tone="gold"
              title={next.title}
              subtitle={
                <span className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                  <span>
                    {fmtDayMonth(next.date)} · {daysAway(next.date, now)}
                  </span>
                  {next.official ? <OfficialTag compact /> : <DemoTag label="موعد توضيحي" />}
                </span>
              }
              onPress={() => nav.push('calendar')}
            />
          )}
        </ListGroup>
      </motion.div>

      {/* -------------------------------- Links ------------------------------ */}
      <motion.div {...fadeUp(5)}>
        <ListGroup header="الخدمات الأكاديمية">
          <ListRow icon={Path} tone="gold" title="الخطة الدراسية" subtitle="الفصول · خريطة المتطلبات · المقررات الاختيارية" onPress={() => nav.push('studyPlan')} />
          <ListRow icon={ChalkboardTeacher} tone="blue" title="جدولي الدراسي" subtitle="اليوم والأسبوع مع القاعات" onPress={() => nav.push('schedule')} />
          <ListRow icon={UserCheck} tone="green" title="الحضور والغياب" subtitle="نسبة الحضور وحد الحرمان" onPress={() => nav.push('attendance')} />
          <ListRow icon={CalendarBlank} tone="teal" title="التقويم الأكاديمي" subtitle="المواعيد والإجازات والاختبارات" onPress={() => nav.push('calendar')} />
          <ListRow icon={Exam} tone="orange" title="الاختبارات" subtitle="الجدول والنتائج" onPress={() => nav.go('exams', 'exams')} />
          <ListRow icon={GraduationCap} tone="indigo" title="الكليات والبرامج" subtitle={`${plural(PROGRAMS.length, ['برنامج', 'برنامجان', 'برامج', 'برنامجاً'])} للبكالوريوس في ${plural(COLLEGES.length, ['كلية', 'كليتين', 'كليات', 'كلية'])} · الخطط الرسمية`} onPress={() => nav.push('programs')} />
        </ListGroup>
      </motion.div>

      <div className="ac-source">
        <OfficialTag compact />
        <span>الخطة: {SRC.plan.short}</span>
        <DemoTag label="بيانات الطالب تجريبية" />
      </div>
    </>
  )
}

function RingLegend({ color, label, value, sub }: { color: string; label: string; value: string; sub: string }) {
  return (
    <div className="ac-ringleg" style={{ ['--c' as any]: color }}>
      <i />
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="t-caption ink-3">{label}</div>
        <div className="row" style={{ gap: 6, alignItems: 'baseline' }}>
          <b className="num">{value}</b>
          <span className="t-caption ink-3 num">{sub}</span>
        </div>
      </div>
    </div>
  )
}
