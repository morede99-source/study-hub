import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { CaretDown, Info, ListChecks, Path, TreeStructure } from '@phosphor-icons/react'
import { nav, setFlag, useFlag } from '@/app/store'
import { Screen, Card, Ring, SegmentedControl, Chip, ListGroup, ListRow, SectionHeader, Badge, Pressable, OfficialTag, DemoTag, Notice } from '@/ui'
import { planSemesters, categoryProgress, yearLabel, splitReqs, statusOf, nameAr, attRate, attState, ELECTIVES, ELECTIVE_AR, PROGRAM, PROGRESS, SRC, type PlanSemester, type TrainingOption, type CourseStatus } from './data'
import { useAttendance } from './checkin'
import { plural } from '@/lib/arabic'
import { STATUS, Source, Code, Pct, fadeUp, showSource, hoursAr } from './parts'
import { PrereqMap } from './PrereqMap'

type Filter = 'all' | CourseStatus
type PlanCourseRow = PlanSemester['courses'][number]

export function StudyPlan() {
  const option = useFlag<TrainingOption>('academic.option', 'A')
  const [view, setView] = useState<'plan' | 'map'>('plan')
  const sems = useMemo(() => planSemesters(option), [option])

  return (
    <Screen title="الخطة الدراسية" subtitle={<span>{PROGRAM.nameAr} · <span className="num">{PROGRAM.totalCredits}</span> ساعة معتمدة</span>}>
      <motion.div {...fadeUp(0)}>
        <ProgressHero />
      </motion.div>

      <motion.div {...fadeUp(1)} className="col" style={{ gap: 10 }}>
        <SegmentedControl
          value={view}
          onChange={setView}
          options={[
            { value: 'plan', label: <span className="row" style={{ gap: 6, justifyContent: 'center' }}><ListChecks size={16} weight="bold" />الفصول الدراسية</span> },
            { value: 'map', label: <span className="row" style={{ gap: 6, justifyContent: 'center' }}><TreeStructure size={16} weight="bold" />خريطة المتطلبات</span> },
          ]}
        />
      </motion.div>

      {view === 'plan' ? <PlanTimeline sems={sems} option={option} /> : <PrereqMap sems={sems} option={option} />}

      <motion.div {...fadeUp(4)}>
        <Categories />
      </motion.div>
      <motion.div {...fadeUp(5)} id="ac-electives">
        <Electives />
      </motion.div>
      <SourceNotes />
    </Screen>
  )
}

/* ------------------------------- Progress hero ---------------------------- */
function ProgressHero() {
  const p = PROGRESS
  const pct = Math.round(p.percent * 100)
  const segs = [
    { v: p.completed, cls: 'is-done', label: 'مكتملة' },
    { v: p.inProgress, cls: 'is-now', label: 'هذا الفصل' },
    { v: p.remainingAfterCurrent, cls: 'is-left', label: 'متبقية' },
  ]
  return (
    <Card className="ac-hero">
      <div className="row" style={{ gap: 16, alignItems: 'center' }}>
        <Ring value={p.percent} size={112} stroke={11}>
          <div className="col" style={{ gap: 0, alignItems: 'center' }}>
            <span className="ac-hero-pct num">
              {pct}
              <small>%</small>
            </span>
            <span className="t-caption2 ink-3">نحو التخرج</span>
          </div>
        </Ring>
        <div className="grow col" style={{ gap: 4 }}>
          <div className="t-footnote ink-2 w6">تقدمك نحو التخرج</div>
          <div className="ac-hero-hours num">
            {p.completed}
            <span> / {p.total}</span>
          </div>
          <div className="t-footnote ink-3">ساعة معتمدة مكتملة</div>
          <div className="ac-hero-chips">
            <Badge tone="gold">الفصل السابع</Badge>
            <Badge tone="slate">متبقٍ 3 فصول</Badge>
          </div>
        </div>
      </div>
      <div className="ac-stackbar" role="img" aria-label={`مكتملة ${p.completed}، هذا الفصل ${p.inProgress}، متبقية ${p.remainingAfterCurrent} من ${p.total}`}>
        {segs.map((s, i) => (
          <motion.span key={s.cls} className={s.cls} initial={{ flexGrow: 0 }} animate={{ flexGrow: s.v }} transition={{ duration: 0.9, delay: 0.1 * i, ease: [0.22, 1, 0.36, 1] }} />
        ))}
      </div>
      <div className="ac-legend">
        {segs.map((s) => (
          <span key={s.cls} className={s.cls}>
            <i />
            {s.label} <b className="num">{s.v}</b>
          </span>
        ))}
      </div>
      <div className="ac-hero-foot">
        <OfficialTag compact />
        <span>{SRC.plan.short}</span>
        <DemoTag label="تقدمك تجريبي" />
      </div>
    </Card>
  )
}

/* ------------------------------ Semester timeline ------------------------- */
function PlanTimeline({ sems, option }: { sems: PlanSemester[]; option: TrainingOption }) {
  const [filter, setFilter] = useState<Filter>('all')
  const [active, setActive] = useState('s7')
  const wrapRef = useRef<HTMLDivElement>(null)
  const navRef = useRef<HTMLDivElement>(null)
  const pillsRef = useRef<HTMLDivElement>(null)
  const scrolling = useRef(false)

  const counts = useMemo(() => {
    const all = sems.flatMap((s) => s.courses)
    return { all: all.length, completed: all.filter((c) => c.status === 'completed').length, 'in-progress': all.filter((c) => c.status === 'in-progress').length, remaining: all.filter((c) => c.status === 'remaining').length }
  }, [sems])

  const visible = (s: PlanSemester) => (filter === 'all' ? s.courses : s.courses.filter((c) => c.status === filter))
  const years = useMemo(() => {
    const m = new Map<number, PlanSemester[]>()
    sems.forEach((s) => m.set(s.year, [...(m.get(s.year) ?? []), s]))
    return [...m.entries()]
  }, [sems])

  const container = () => wrapRef.current?.closest('.screen-scroll') as HTMLDivElement | null
  const offset = () => {
    const c = container()
    if (!c) return 0
    return parseFloat(getComputedStyle(c).paddingTop) + (navRef.current?.offsetHeight ?? 0) + 6
  }

  // scroll-spy: highlight the semester under the sticky navigator
  useEffect(() => {
    const c = container()
    if (!c) return
    const onScroll = () => {
      if (scrolling.current) return
      const top = c.getBoundingClientRect().top + offset() + 24
      let cur: string | null = null
      c.querySelectorAll<HTMLElement>('[data-sem]').forEach((el) => {
        if (el.getBoundingClientRect().top <= top) cur = el.dataset.sem!
      })
      if (cur) setActive(cur)
    }
    c.addEventListener('scroll', onScroll, { passive: true })
    return () => c.removeEventListener('scroll', onScroll)
  }, [filter, option])

  // keep the active pill visible in the horizontal navigator
  useEffect(() => {
    const pill = pillsRef.current?.querySelector<HTMLElement>(`[data-pill="${active}"]`)
    const row = pillsRef.current
    if (!pill || !row) return
    const pr = pill.getBoundingClientRect()
    const rr = row.getBoundingClientRect()
    if (pr.left < rr.left + 12 || pr.right > rr.right - 12) row.scrollBy({ left: pr.left - rr.left - rr.width / 2 + pr.width / 2, behavior: 'smooth' })
  }, [active])

  const jump = (key: string) => {
    const c = container()
    const el = wrapRef.current?.querySelector<HTMLElement>(`[data-sem="${key}"]`)
    if (!c || !el) return
    setActive(key)
    scrolling.current = true
    const y = el.getBoundingClientRect().top - c.getBoundingClientRect().top + c.scrollTop - offset()
    c.scrollTo({ top: y, behavior: 'smooth' })
    window.setTimeout(() => (scrolling.current = false), 650)
  }

  return (
    <div ref={wrapRef} className="ac-plan">
      {/* sticky semester navigator + filters */}
      <div ref={navRef} className="ac-semnav">
        <div ref={pillsRef} className="ac-sempills" data-hscroll role="tablist" aria-label="الفصول الدراسية">
          {years.map(([y, ss]) => (
            <div key={y} className="ac-pillgroup">
              <span className="ac-pillgroup-label">{yearLabel(y)}</span>
              <div className="row" style={{ gap: 6 }}>
                {ss.map((s) => {
                  const empty = visible(s).length === 0
                  return (
                    <Pressable
                      key={s.key}
                      data-pill={s.key}
                      feedback="scale"
                      disabled={empty}
                      onPress={() => jump(s.key)}
                      className={['ac-sempill', STATUS[s.status].css, active === s.key ? 'is-active' : '', s.term === 'summer' ? 'is-summer' : ''].join(' ')}
                      aria-label={`${s.label} — ${STATUS[s.status].label}`}
                      aria-selected={active === s.key}
                    >
                      <span className="num">{s.short}</span>
                      {s.status === 'completed' && <i className="ac-sempill-dot" />}
                    </Pressable>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="ac-filters hscroll">
          {(
            [
              ['all', 'الكل'],
              ['completed', 'المكتملة'],
              ['in-progress', 'الحالية'],
              ['remaining', 'المتبقية'],
            ] as [Filter, string][]
          ).map(([k, label]) => (
            <Chip key={k} selected={filter === k} onPress={() => setFilter(k)}>
              {label} <span className="num ac-chip-count">{counts[k]}</span>
            </Chip>
          ))}
        </div>
      </div>

      {/* years → semesters → courses */}
      <div className="ac-years">
        {years.map(([y, ss]) => {
          const shown = ss.filter((s) => visible(s).length > 0)
          if (!shown.length && !(y === 5 && filter === 'all')) return null
          return (
            <section key={y} className="ac-year">
              <div className="ac-year-head">
                <h3 className="t-title3 w7">{yearLabel(y)}</h3>
                <span className="t-footnote ink-3 num">{plural(ss.reduce((s, x) => s + x.credits, 0), ['ساعة واحدة', 'ساعتان', 'ساعات', 'ساعة'])}</span>
              </div>
              {y === 5 && <OptionSwitch option={option} />}
              {shown.map((s) => (
                <SemesterBlock key={s.key + option} s={s} courses={visible(s)} />
              ))}
            </section>
          )
        })}
      </div>
    </div>
  )
}

function OptionSwitch({ option }: { option: TrainingOption }) {
  return (
    <div className="ac-option">
      <SegmentedControl
        size="sm"
        value={option}
        onChange={(v) => setFlag('academic.option', v)}
        options={[
          { value: 'A', label: '(أ) التدريب الصيفي' },
          { value: 'B', label: '(ب) التدريب التعاوني CO-OP' },
        ]}
      />
      <div className="ac-option-note">
        <Path size={15} weight="bold" />
        <span>
          {option === 'A'
            ? 'تدريب صيفي (ساعة واحدة) ثم مشروع تخرج على فصلين مع مقررات اختيارية.'
            : 'تدريب تعاوني لمدة 8 أسابيع صيفاً ثم 16 أسبوعاً في الفصل التاسع، ومشروع تخرج التدريب التعاوني.'}{' '}
          يُكمل الطالب 15 ساعة في أحد المسارين.
        </span>
        <OfficialTag compact />
      </div>
    </div>
  )
}

function SemesterBlock({ s, courses }: { s: PlanSemester; courses: PlanCourseRow[] }) {
  const done = s.courses.filter((c) => c.status === 'completed').length
  return (
    <div className={['ac-sem', STATUS[s.status].css].join(' ')} data-sem={s.key}>
      <span className="ac-sem-dot" aria-hidden />
      <div className="ac-sem-head">
        <div className="grow">
          <div className="row" style={{ gap: 8 }}>
            <span className="t-headline">{s.label}</span>
          </div>
          <div className="t-caption ink-3">
            {plural(s.credits, ['ساعة معتمدة واحدة', 'ساعتان معتمدتان', 'ساعات معتمدة', 'ساعة معتمدة'])} · {plural(s.courses.length, ['مقرر واحد', 'مقرران', 'مقررات', 'مقرراً'])}
            {s.status === 'completed' && <> · أُنجز بالكامل</>}
            {s.status === 'remaining' && done === 0 && <> · لم يبدأ بعد</>}
          </div>
        </div>
        <span className={['ac-sem-state', STATUS[s.status].css].join(' ')}>{s.status === 'in-progress' ? 'الفصل الحالي' : STATUS[s.status].label}</span>
      </div>
      <div className="ac-courses">
        {courses.map((c, i) => (
          <CourseLine key={c.key} c={c} i={i} />
        ))}
      </div>
    </div>
  )
}

function CourseLine({ c, i }: { c: PlanCourseRow; i: number }) {
  const slot = /xxx$/i.test(c.code)
  const reqs = splitReqs(c)
  const unmet = c.status === 'remaining' && reqs.courses.some((r) => statusOf(r) !== 'completed' && statusOf(r) !== 'in-progress')
  const st = slot ? STATUS.elective : unmet ? STATUS.locked : STATUS[c.status]
  const att = useAttendance().of(c.code)
  const I = st.icon
  const open = () => nav.openSheet('academicCoursePeek', slot ? { title: 'ساعات اختيارية', slot: c.name_en, credits: c.credits } : { title: nameAr(c), code: c.code })
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: Math.min(i, 8) * 0.03 }}>
      <Pressable feedback="none" className={['ac-course', st.css, slot ? 'is-slot' : ''].join(' ')} onPress={open}>
        <span className="ac-course-icon">
          <I size={20} weight={c.status === 'completed' && !slot ? 'fill' : 'bold'} />
        </span>
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="ac-course-name">{slot ? c.name_ar || c.name_en : nameAr(c)}</div>
          <div className="ac-course-meta">
            {slot ? <span>اختياري{c.slotEn ? <> · <span className="en">{c.slotEn}</span></> : null}</span> : <Code>{c.code}</Code>}
            <span className="num">{hoursAr(c.credits)}</span>
            {c.slotName && <span className="c-gold">بديل اختياري</span>}
          </div>
        </div>
        {c.status === 'completed' && c.grade ? (
          <span className="ac-grade en">{c.grade}</span>
        ) : c.status === 'in-progress' && att ? (
          <span className={['ac-row-att', attState(att) === 'ok' ? '' : 'is-warn'].join(' ')}>
            حضور <Pct v={Math.round(attRate(att) * 100)} />
          </span>
        ) : unmet ? (
          <span className="t-caption ink-3">متطلب سابق</span>
        ) : null}
      </Pressable>
    </motion.div>
  )
}

/* ------------------------------ Category breakdown ------------------------ */
function Categories() {
  const cats = useMemo(() => categoryProgress(), [])
  return (
    <section>
      <SectionHeader title="توزيع الساعات حسب نوع المقرر" sub={<span className="row" style={{ gap: 6 }}><OfficialTag compact /> الجدول (1) في منهج البرنامج</span>} />
      <Card>
        <div className="ac-catbar" role="img" aria-label="توزيع الساعات المعتمدة">
          {cats.map((c) => (
            <span key={c.id} style={{ flexGrow: c.total, background: c.color }} />
          ))}
        </div>
        <div className="ac-cats">
          {cats.map((c) => (
            <div key={c.id} className="ac-cat">
              <span className="ac-cat-dot" style={{ background: c.color }} />
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="row between" style={{ alignItems: 'baseline' }}>
                  <span className="t-subhead w6 ac-cat-name">{c.ar}</span>
                  <span className="t-subhead w7 num nowrap">{c.total} س</span>
                </div>
                <div className="ac-cat-track">
                  <motion.span style={{ background: c.color }} initial={{ width: 0 }} animate={{ width: `${(c.done / c.total) * 100}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} />
                  <motion.span className="is-now" style={{ background: c.color }} initial={{ width: 0 }} animate={{ width: `${(c.now / c.total) * 100}%` }} transition={{ duration: 0.8, delay: 0.2 }} />
                </div>
                <div className="t-caption ink-3">
                  <span className="num">{c.pct}</span> من الخطة · أنجزت <span className="num">{c.done}</span>
                  {c.now > 0 && (
                    <>
                      {' '}
                      + <span className="num">{c.now}</span> هذا الفصل
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="ac-card-foot">
          <DemoTag label="الإنجاز تجريبي" />
          <span>الساعات والنسب رسمية؛ نسبة الإنجاز للطالب التجريبي.</span>
        </div>
      </Card>
    </section>
  )
}

/* ---------------------------------- Electives ----------------------------- */
function Electives() {
  const [all, setAll] = useState(false)
  const list = all ? ELECTIVES : ELECTIVES.slice(0, 6)
  return (
    <ListGroup
      header={
        <span className="row" style={{ gap: 6 }}>
          المقررات الاختيارية <OfficialTag compact />
        </span>
      }
      footer="يختار الطالب 15 ساعة من 63 ساعة (21 مقرراً، 3 ساعات لكل منها) بموافقة المرشد الأكاديمي. الأسماء العربية ترجمة توضيحية؛ ينشر المصدر أسماء هذه المقررات بالإنجليزية فقط."
    >
      {list.map((e) => (
        <ListRow
          key={e.code}
          leading={<span className="ac-elec-code en">{e.code.replace('COE', '')}</span>}
          title={ELECTIVE_AR[e.code] ?? e.name_en}
          subtitle={<span className="en">{e.code} · {e.name_en}</span>}
          accessory={e.code === 'COE455' ? <Badge tone="gold">تدرسه الآن</Badge> : undefined}
          onPress={() => nav.push('course', { code: e.code })}
        />
      ))}
      <ListRow
        leading={<span className="ac-elec-more"><CaretDown size={16} weight="bold" style={{ transform: all ? 'rotate(180deg)' : undefined }} /></span>}
        title={<span className="c-tint">{all ? 'عرض أقل' : `عرض جميع المقررات (${ELECTIVES.length})`}</span>}
        chevron={false}
        onPress={() => setAll((v) => !v)}
      />
    </ListGroup>
  )
}

/* -------------------------------- Source notes ---------------------------- */
function SourceNotes() {
  const [open, setOpen] = useState(false)
  return (
    <section className="col" style={{ gap: 10 }}>
      <Pressable feedback="dim" className="ac-disclosure" onPress={() => setOpen((v) => !v)} aria-expanded={open}>
        <Info size={18} weight="bold" />
        <span className="grow">ملاحظات على المصدر الرسمي</span>
        <CaretDown size={15} weight="bold" style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }} />
      </Pressable>
      {open && (
        <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
          <Notice tone="slate" icon={Info} title="نُقلت الخطة كما نُشرت">
            <ul className="ac-notes">
              <li>يرد المتطلب السابق لمقرر COE231 في المصدر «CS111»، والمقرر الموجود في الخطة هو CSC111.</li>
              <li>متطلب CS211 هو CS181 في الجدول (5) وCS182 في جدول الفصل الخامس.</li>
              <li>تذكر الصفحة الإنجليزية أن السنة التحضيرية 31 ساعة، بينما مجموع السنة الأولى في الخطة 34 ساعة.</li>
              <li>لم يُعثر على نسخة أحدث من الخطة؛ ملف المنهج مؤرخ في أكتوبر 2021.</li>
            </ul>
          </Notice>
        </motion.div>
      )}
      <Source>
        {SRC.plan.short} — bpc.edu.sa ·{' '}
        <Pressable feedback="dim" className="ac-inline-link" onPress={() => showSource('منهج برنامج هندسة الحاسب', SRC.plan.url)}>
          عرض الرابط
        </Pressable>
      </Source>
    </section>
  )
}
