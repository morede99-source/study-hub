import { useMemo, useState } from 'react'
import type { Icon } from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, PencilSimpleLine, PencilSimple, BatteryHigh, ArrowsClockwise, IdentificationCard, TestTube, MapPin, Path, BellSimple, BellRinging, LockKey, SignIn, Play, Receipt, CheckCircle, Circle, Sparkle, ArrowSquareOut, UserCheck, PersonSimpleWalk, CaretDown, Scales } from '@phosphor-icons/react'
import { nav, setFlag, useStore } from '@/app/store'
import { useParams } from '@/app/route'
import { Screen, IconTile, Card, KeyValue, ListGroup, ListRow, SectionHeader, Button, Ring, Toggle, Chip, DemoTag, ConceptTag, OfficialTag, ProgressBar, EmptyState, Pressable, Badge } from '@/ui'
import { FloorPlanSVG } from '@/components/FloorPlan'
import { fmtFull, fmtHijri, fmtTime, fmtDuration, fmtDayMonth } from '@/lib/time'
import { plural } from '@/lib/arabic'
import { directionsTo, levelName } from '@/data/campus'
import { BUILDING_PHOTOS, PHOTO_CREDIT } from '@/data/photos'
import { Exam as ExamIcon } from '@phosphor-icons/react'
import { examInfo, examEnd, ATTENDANCE, MIN_ATTENDANCE, ALL_EXAM_RULES, FINAL_EXAM_RULES, demoGuidance, readinessItems, ruleById, PROCTOR, SRC_BYLAWS, SRC_CONDUCT, type TimetableExam } from './data'
import { NONE, ExamPass, RuleBlock, roomLine, isToday, fadeUp, SimPill } from './parts'
import { NET_TOPICS, NET_QUESTIONS } from './questions'
import { useExamWatchdog } from './session'

export function ExamDetail() {
  useExamWatchdog()
  const { id = 'net' } = useParams<{ id?: string }>()
  const exam = useMemo(() => examInfo(id), [id])
  if (!exam)
    return (
      <Screen title="الاختبار" compact>
        <EmptyState icon={ExamIcon} title="الاختبار غير موجود" message="ربما تغيّر موعد الاختبار أو أُزيل من الجدول." />
      </Screen>
    )
  return (
    <Screen title={exam.title} compact footer={<EnterFooter exam={exam} />}>
      <motion.div {...fadeUp(0)}>
        <ExamPass exam={exam} variant="detail" eyebrow="بطاقة الاختبار" />
      </motion.div>
      <Facts exam={exam} />
      <Eligibility exam={exam} />
      <Location exam={exam} />
      <Preparation exam={exam} />
      <Instructions exam={exam} />
    </Screen>
  )
}

/* ---------------------------------- Facts --------------------------------- */
function Facts({ exam }: { exam: TimetableExam }) {
  const modeText = exam.mode === 'digital' ? 'رقمي عبر التطبيق' : exam.mode === 'practical' ? 'عملي في المعمل' : 'ورقي في القاعة'
  const rows = [
    { label: 'نوع الاختبار', value: exam.type },
    { label: 'التاريخ', value: fmtFull(exam.start), hint: fmtHijri(exam.start) },
    { label: 'الوقت', value: `${fmtTime(exam.start)} – ${fmtTime(examEnd(exam))}`, hint: `المدة ${fmtDuration(exam.durationMin * 60000)}` },
    { label: 'طريقة الاختبار', value: modeText, hint: exam.mode === 'digital' ? 'بالوضع الآمن (محاكاة)' : undefined },
    ...(exam.id === 'net' ? [{ label: 'الأسئلة', value: plural(NET_QUESTIONS.length, ['سؤال واحد', 'سؤالان', 'أسئلة', 'سؤالاً']), hint: 'اختيار من متعدد · صح أو خطأ' }] : []),
    { label: 'المسؤول عن الاختبار', value: exam.instructor },
    ...(isToday(exam.start) ? [{ label: 'المراقبة', value: PROCTOR.role, hint: exam.mode === 'digital' ? 'ومتابعة رقمية عبر لوحة المراقبة (تصور)' : undefined }] : []),
  ]
  return (
    <motion.section {...fadeUp(1)}>
      <SectionHeader title="معلومات الاختبار" sub={<DemoTag />} />
      <Card>
        <KeyValue rows={rows} />
      </Card>
    </motion.section>
  )
}

/* ------------------------------- Eligibility ------------------------------ */
function Eligibility({ exam }: { exam: TimetableExam }) {
  const att = ATTENDANCE[exam.code] ?? 0.9
  const ok = att >= MIN_ATTENDANCE
  return (
    <motion.div {...fadeUp(2)}>
      <Card onPress={() => nav.push('attendance')} className="ex-elig">
        <div className="row between">
          <div className="row" style={{ gap: 10 }}>
            <span className={['ex-elig-icon', ok ? 'is-ok' : 'is-bad'].join(' ')}>
              <UserCheck size={20} weight="bold" />
            </span>
            <div>
              <div className="t-subhead w6">{ok ? 'مؤهل لدخول الاختبار النهائي' : 'نسبة الحضور أقل من الحد الأدنى'}</div>
              <div className="t-caption ink-3">نسبة حضورك في المقرر</div>
            </div>
          </div>
          <span className={['t-title3 num w7', ok ? 'c-green' : 'c-red'].join(' ')}>{Math.round(att * 100)}%</span>
        </div>
        <div className="ex-elig-bar">
          <ProgressBar value={att} tone={ok ? 'green' : 'red'} height={8} />
          <span className="ex-elig-min" style={{ insetInlineStart: `${MIN_ATTENDANCE * 100}%` }}>
            <i />
            <b className="num">75%</b>
          </span>
        </div>
        <div className="ex-elig-foot">
          <OfficialTag compact source={`${SRC_BYLAWS.doc} — ${ruleById('attendance').ref}`} />
          <span>«يحرم من دخول الاختبار النهائي إذا قلت نسبة حضوره عن (75%) من غير عذر…»</span>
        </div>
      </Card>
    </motion.div>
  )
}

/* -------------------------------- Location -------------------------------- */
function Location({ exam }: { exam: TimetableExam }) {
  const { room, building } = roomLine(exam.room)
  const dir = useMemo(() => directionsTo(exam.room), [exam.room])
  if (!room || !building) return null
  const photo = BUILDING_PHOTOS[building.id]
  return (
    <motion.section {...fadeUp(3)}>
      <SectionHeader title="مكان الاختبار" sub={<ConceptTag />} />
      <Card padded={false} className="ex-loc">
        <Pressable feedback="none" className="ex-loc-plan" onPress={() => nav.go('map', 'room', { code: exam.room })} aria-label={`عرض القاعة ${exam.room} على الخريطة`}>
          <FloorPlanSVG building={room.building} level={room.level} highlight={room.code} compact />
        </Pressable>
        <div className="ex-loc-body">
          <div className="row between" style={{ alignItems: 'flex-start' }}>
            <div className="grow">
              <div className="t-headline">
                {room.kind === 'lecture' ? 'القاعة' : room.name} <span className="num">{room.code}</span>
              </div>
              <div className="t-footnote ink-2">
                مبنى {building.number} · {levelName(room.level)}
              </div>
              <div className="t-caption ink-3">{building.name}</div>
            </div>
            <Badge tone="gold">المقعد {exam.seat}</Badge>
          </div>
          {dir && (
            <div className="ex-loc-walk">
              <PersonSimpleWalk size={16} weight="bold" />
              <span>
                <b className="num">{dir.totalMeters}</b> م · {plural(dir.minutes, ['دقيقة', 'دقيقتان', 'دقائق', 'دقيقة'])} مشياً من مواقف الطلاب (P1)
              </span>
            </div>
          )}
          {photo && (
            <div className="ex-loc-photo">
              <img src={photo} alt={`مبنى ${building.number} — ${building.name}`} loading="lazy" />
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="t-footnote w6">مبنى {building.number} من الخارج</div>
                <div className="t-caption ink-3">{PHOTO_CREDIT}</div>
              </div>
            </div>
          )}
          <div className="row" style={{ gap: 8 }}>
            <Button variant="tinted" size="sm" icon={MapPin} onPress={() => nav.go('map', 'room', { code: exam.room })}>
              عرض على الخريطة
            </Button>
            <Button variant="tinted" size="sm" icon={Path} onPress={() => nav.present('wayfinding', { code: exam.room })}>
              ابدأ المسار
            </Button>
          </div>
        </div>
      </Card>
    </motion.section>
  )
}

/* ------------------------------- Preparation ------------------------------ */
const READY_ICON: Record<string, Icon> = { review: BookOpen, practice: PencilSimpleLine, battery: BatteryHigh, update: ArrowsClockwise, id: IdentificationCard, route: MapPin, lab: TestTube, tools: PencilSimple }
function Preparation({ exam }: { exam: TimetableExam }) {
  const key = `exams.ready.${exam.id}`
  const remKey = `exams.reminder.${exam.id}`
  const checked = useStore((s) => (s.flags[key] as string[] | undefined) ?? NONE)
  const reminder = useStore((s) => !!s.flags[remKey])
  const items = readinessItems(exam.mode)
  const done = items.filter((i) => checked.includes(i.id)).length
  const value = done / items.length
  const toggle = (id: string, on: boolean) => setFlag(key, on ? [...checked.filter((x) => x !== id), id] : checked.filter((x) => x !== id))
  const remindAt = new Date(exam.start.getTime() - 3600000)

  return (
    <motion.section {...fadeUp(4)}>
      <SectionHeader title="الاستعداد الذكي" sub="قائمة تحقق شخصية تُحفظ في حسابك" />
      <div className="ex-col" style={{ gap: 12 }}>
        <Card className="ex-prep">
          <Ring value={value} size={78} stroke={9}>
            <div className="col" style={{ gap: 0, alignItems: 'center' }}>
              <span className="t-headline num">{Math.round(value * 100)}%</span>
              <span className="t-caption2 ink-3">جاهزية</span>
            </div>
          </Ring>
          <div className="grow">
            <div className="t-headline">{value >= 1 ? 'أنت جاهز تماماً' : value >= 0.5 ? 'تقدّم جيد' : 'لنبدأ الاستعداد'}</div>
            <div className="t-footnote ink-2">
              {value >= 1
                ? 'راجع التعليمات واحضر قبل الموعد بربع ساعة.'
                : `${items.length - done === 1 ? 'بقيت خطوة واحدة' : `بقيت ${items.length - done} من ${items.length} خطوات`} قبل الاختبار ${isToday(exam.start) ? 'اليوم' : `يوم ${fmtDayMonth(exam.start)}`}.`}
            </div>
            <div style={{ marginTop: 10 }}>
              <Button
                variant={reminder ? 'gray' : 'tinted'}
                size="sm"
                icon={reminder ? BellRinging : BellSimple}
                onPress={() => {
                  setFlag(remKey, !reminder)
                  nav.toast(
                    reminder
                      ? { title: 'أُلغي التذكير', tone: 'info' }
                      : { title: 'تم ضبط التذكير', body: `سننبهك ${isToday(remindAt) ? 'اليوم' : fmtDayMonth(remindAt)} الساعة ${fmtTime(remindAt)} — قبل الاختبار بساعة`, tone: 'success' },
                  )
                }}
              >
                {reminder ? 'التذكير مفعّل' : 'أضف تذكيراً'}
              </Button>
            </div>
          </div>
        </Card>

        <ListGroup>
          {items.map((it) => {
            const on = checked.includes(it.id)
            return (
              <ListRow
                key={it.id}
                leading={<span className={['ex-check', on ? 'is-on' : ''].join(' ')}><IconTile icon={on ? CheckCircle : READY_ICON[it.id] ?? Circle} tone={on ? 'green' : 'slate'} size={30} weight={on ? 'fill' : 'duotone'} /></span>}
                title={<span className={on ? 'ex-done' : ''}>{it.title}</span>}
                subtitle={it.sub}
                accessory={<Toggle checked={on} onChange={(v) => toggle(it.id, v)} label={it.title} />}
                chevron={false}
              />
            )
          })}
        </ListGroup>

        {exam.id === 'net' && (
          <div className="ex-topics">
            <div className="row between">
              <span className="t-subhead w6">موضوعات الاختبار</span>
              <span className="t-caption ink-3 row" style={{ gap: 4 }}>
                <Sparkle size={13} weight="fill" className="c-gold" /> راجعها مع المساعد
              </span>
            </div>
            <div className="ex-topics-chips">
              {NET_TOPICS.map((t) => (
                <Chip key={t} onPress={() => nav.go('assistant', 'assistant', { ask: `لخّص لي موضوع «${t}» في مقرر شبكات الحاسب مع مثال قصير`, _n: Date.now() })}>
                  {t}
                </Chip>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.section>
  )
}

/* ------------------------------- Instructions ----------------------------- */
function Instructions({ exam }: { exam: TimetableExam }) {
  const kind = exam.mode === 'practical' ? 'العملي' : 'الفصلي'
  return (
    <motion.section {...fadeUp(5)} className="ex-col" style={{ gap: 12 }}>
      <SectionHeader title="تعليمات الاختبار" sub="إرشادات هذا الاختبار، والقواعد الرسمية العامة" />

      <ListGroup header={<span className="row" style={{ gap: 6 }}>إرشادات الاختبار {kind} <DemoTag label="مقترحة" /></span>} footer="لم تُنشر وثيقة مستقلة لتعليمات الاختبارات الفصلية؛ هذه إرشادات مقترحة في التصور، ويعتمد ما يوجّه به أستاذ المقرر والمراقب.">
        {demoGuidance(exam.mode).map((g, i) => (
          <ListRow key={i} leading={<span className="ex-num-dot num">{i + 1}</span>} title={<span className="t-subhead">{g}</span>} wrap />
        ))}
      </ListGroup>

      <Card className="ex-rules">
        <div className="ex-rules-head">
          <span className="t-subhead w7">قواعد تنطبق على جميع الاختبارات</span>
          <OfficialTag compact source={SRC_CONDUCT.doc} />
        </div>
        {ALL_EXAM_RULES.map((r, i) => (
          <RuleBlock key={r.id} rule={r} n={i + 1} />
        ))}
      </Card>

      <FinalRules />

      <div className="ex-foot-note" style={{ marginTop: -2 }}>
        النصوص الرسمية منقولة حرفياً من لوائح الكليات المنشورة على bpc.edu.sa.
        <Pressable feedback="dim" className="ex-link" onPress={() => nav.openSheet('examSources', { title: 'المصادر الرسمية' })}>
          <ArrowSquareOut size={14} weight="bold" /> المصادر
        </Pressable>
      </div>

      {exam.mode === 'digital' && (
        <ListGroup>
          <ListRow icon={LockKey} tone="indigo" title="كيف يعمل الوضع الآمن؟" subtitle="ما الذي تحاكيه هذه التجربة، وما المطلوب لتطبيقه فعلياً" onPress={() => nav.openSheet('examSecureInfo', { title: 'كيف يعمل الوضع الآمن؟' })} />
        </ListGroup>
      )}
    </motion.section>
  )
}

/** Final-exam clauses: official, but NOT the rules of this midterm — collapsed, «للاطلاع». */
function FinalRules() {
  const [open, setOpen] = useState(false)
  return (
    <Card padded={false} className="ex-final">
      <Pressable feedback="dim" className="ex-final-head" onPress={() => setOpen(!open)} aria-expanded={open}>
        <span className="ex-final-icon">
          <Scales size={18} weight="duotone" />
        </span>
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
            <span className="t-subhead w7">تعليمات الاختبارات النهائية</span>
            <OfficialTag compact source={SRC_BYLAWS.doc} />
          </div>
          <div className="t-caption ink-3">للاطلاع — الدخول والخروج والغياب في الاختبار النهائي، ولا تخص هذا الاختبار</div>
        </div>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }} className="ink-3" style={{ display: 'grid' }}>
          <CaretDown size={16} weight="bold" />
        </motion.span>
      </Pressable>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div key="body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }} style={{ overflow: 'hidden' }}>
            <div className="ex-final-body">
              {FINAL_EXAM_RULES.map((r, i) => (
                <RuleBlock key={r.id} rule={r} n={i + 1} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  )
}

/* --------------------------------- Footer --------------------------------- */
function EnterFooter({ exam }: { exam: TimetableExam }) {
  const status = useStore((s) => s.exam.status)
  if (exam.id === 'net') {
    const live = status === 'live' || status === 'paused'
    const finished = status === 'submitted' || status === 'ended'
    return (
      <div className="ex-footer">
        {live ? (
          <Button full size="lg" variant="gold" icon={Play} onPress={() => nav.present('examSession', { id: exam.id })}>
            متابعة الاختبار
          </Button>
        ) : finished ? (
          <Button full size="lg" variant="gray" icon={Receipt} onPress={() => nav.present('examSession', { id: exam.id })}>
            عرض إيصال التسليم
          </Button>
        ) : (
          <Button full size="lg" icon={SignIn} onPress={() => nav.present('examSession', { id: exam.id })}>
            الدخول إلى الاختبار
          </Button>
        )}
        <div className="ex-footer-note">
          <SimPill /> متاح للعرض التجريبي في أي وقت
        </div>
      </div>
    )
  }
  const msg =
    exam.mode === 'paper'
      ? { btn: 'اختبار ورقي — يُعقد في القاعة', note: `لا يتطلب الدخول عبر التطبيق. احضر إلى القاعة ${exam.room} قبل الموعد.` }
      : exam.mode === 'practical'
        ? { btn: 'اختبار عملي — يُعقد في المعمل', note: `يُعقد حضورياً في المعمل ${exam.room} بإشراف أستاذ المقرر.` }
        : { btn: `يُفتح الاختبار ${fmtDayMonth(exam.start)} · ${fmtTime(exam.start)}`, note: 'يُتاح الدخول عند سماح المراقب في موعد الاختبار.' }
  return (
    <div className="ex-footer">
      <Button full size="lg" variant="gray" disabled icon={LockKey}>
        {msg.btn}
      </Button>
      <div className="ex-footer-note">{msg.note}</div>
    </div>
  )
}
