import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BookmarkSimple,
  Briefcase,
  CalendarCheck,
  ChalkboardTeacher,
  CheckCircle,
  Clock,
  DownloadSimple,
  FileText,
  GraduationCap,
  MapPin,
  PaperPlaneTilt,
  ShareNetwork,
  Sparkle,
  Student,
  Sun,
  Handshake,
  Target,
  CalendarStar,
  Buildings,
} from '@phosphor-icons/react'
import { nav, setFlag, useFlag } from '@/app/store'
import { useParams } from '@/app/route'
import { Badge, Button, Card, Chip, DemoTag, EmptyState, IconTile, ListGroup, ListRow, OfficialTag, Pass, Pressable, Ring, Screen, SectionHeader, SegmentedControl, Toggle, ConceptTag } from '@/ui'
import { OPTION_A, OPTION_B, PROGRAM } from '@/data/studyplan'
import { PROGRESS, STUDENT, CURRENT_COURSES } from '@/data/student'
import { fmtDayMonth, fmtTime, fmtWeekday } from '@/lib/time'
import { plural } from '@/lib/arabic'
import { levelName, placeById } from '@/data/campus'
import { GRAD_CHECKLIST, GRAD_DONE_DEFAULT, OPP_KIND_AR, SRC, daysFrom, daysWord, guidanceSessions, oppById, opportunities, type OppKind } from './data'
import { PassTag, SourceLine, fadeUp } from './parts'

/* ============================================================================
   CAREER — التدريب والتوظيف.
   Training options A/B: OFFICIAL (CE study plan PDF). Credit progress,
   opportunities, sessions, CV: DEMO / concept. Organisation names are generic.
   ========================================================================== */

const K_SAVED = 'xt.car.saved'
const K_APPLIED = 'xt.car.applied'
const K_SESS = 'xt.car.sessions'
const K_CHECK = 'xt.car.check'

const useSaved = () => useFlag<string[]>(K_SAVED, [])
const useApplied = () => useFlag<string[]>(K_APPLIED, [])
const useSessions = () => useFlag<Record<string, string>>(K_SESS, {})
const useChecks = () => useFlag<string[]>(K_CHECK, GRAD_DONE_DEFAULT)

const COOP_MIN = 85 // COE494 prerequisite «85 C.H.» (official)
const SUMMER_MIN = 65 // COE391 prerequisite «65 C.H.» (official)

const hours = (n: number) => (n === 1 ? 'ساعة واحدة' : plural(n, ['ساعة', 'ساعتان', 'ساعات', 'ساعة']))
/** Official name of the career unit (إدارة شئون الطلاب والخريجين — bpc.edu.sa). One name everywhere. */
const CAREER_UNIT = 'قسم التخطيط المهني والتوجيه'
const careerPlace = () => {
  const p = placeById('career')
  return p ? `مبنى ${p.building} — ${levelName(p.level)} · ${p.room}` : 'مركز الخدمات الطلابية'
}

/* ---------------------------- Official options ---------------------------- */
type Opt = 'A' | 'B'
interface Term {
  label: string
  credits: number
  key: { code: string; ar: string; credits: number; note?: string; pre?: string }[]
  extra?: string
}
function optionTerms(opt: Opt): Term[] {
  const src = opt === 'A' ? OPTION_A : OPTION_B
  return src.map((l) => {
    const keyCodes = opt === 'A' ? ['COE391', 'COE498', 'COE499'] : ['COE494', 'COE495', 'COE496']
    const key = l.courses
      .filter((c) => keyCodes.includes(c.code))
      .map((c) => ({
        code: c.code,
        ar: c.name_ar,
        credits: c.credits,
        note: (c as any).practical_note ? ((c as any).practical_note as string).replace('8 Weeks', '8 أسابيع').replace('16 Weeks', '16 أسبوعاً') : undefined,
        pre: c.prereqs[0]?.replace(' C.H.', ' ساعة معتمدة'),
      }))
    const others = l.courses.filter((c) => !keyCodes.includes(c.code))
    const label = l.term === 'summer' ? 'الفصل الصيفي' : l.level === 9 ? 'الفصل التاسع' : 'الفصل العاشر'
    return {
      label,
      credits: l.total_credits_stated ?? l.courses.reduce((s, c) => s + c.credits, 0),
      key,
      extra: others.length ? `+ ${plural(others.length, ['مقرر واحد', 'مقرران', 'مقررات', 'مقرراً'])} (${hours(others.reduce((s, c) => s + c.credits, 0))})` : undefined,
    }
  })
}

/* ================================ Screen ================================== */
export function CareerScreen() {
  const params = useParams<{ opt?: Opt }>()
  const [opt, setOpt] = useState<Opt>(params.opt ?? 'B')
  const [kind, setKind] = useState<'all' | OppKind>('all')
  const saved = useSaved()
  const applied = useApplied()
  const sessions = useSessions()
  const checks = useChecks()
  const opps = useMemo(() => opportunities(), [])
  const list = opps.filter((o) => kind === 'all' || o.kind === kind)
  const done = PROGRESS.completed
  const terms = optionTerms(opt)
  const checkPct = checks.length / GRAD_CHECKLIST.length

  return (
    <Screen title="التدريب والتوظيف" subtitle={`${CAREER_UNIT} · إدارة شئون الطلاب والخريجين`}>
      {/* ----------------------------- readiness ----------------------------- */}
      <motion.div {...fadeUp(0)}>
        <Pass tone="night" className="xt-car-pass" arc={false}>
          <div className="row between" style={{ alignItems: 'flex-start' }}>
            <div>
              <div className="xt-car-eyebrow">جاهزيتك للتدريب</div>
              <div className="xt-car-big">
                <span className="num">{done}</span>
                <small>{done % 100 >= 3 && done % 100 <= 10 ? 'ساعات معتمدة مكتملة' : 'ساعة معتمدة مكتملة'}</small>
              </div>
              <div className="muted t-footnote">من أصل {PROGRAM.totalCredits} ساعة في خطتك الدراسية</div>
            </div>
            <span className="xt-car-ok">
              <CheckCircle size={15} weight="fill" /> مؤهل للمسارين
            </span>
          </div>
          <div className="xt-car-track" aria-hidden>
            <motion.span className="xt-car-track-fill" initial={{ width: 0 }} animate={{ width: `${(done / PROGRAM.totalCredits) * 100}%` }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} />
            {[SUMMER_MIN, COOP_MIN].map((m) => (
              <span key={m} className={['xt-car-mark', done >= m ? 'is-met' : ''].join(' ')} style={{ insetInlineStart: `${(m / PROGRAM.totalCredits) * 100}%` }}>
                <i />
                <b className="num">{m}</b>
              </span>
            ))}
          </div>
          <div className="xt-car-legend">
            <span>
              <Sun size={14} weight="fill" /> التدريب الصيفي COE391 يتطلب {SUMMER_MIN} ساعة
            </span>
            <span>
              <Handshake size={14} weight="fill" /> التدريب التعاوني COE494 يتطلب {COOP_MIN} ساعة
            </span>
          </div>
          <div className="row" style={{ gap: 6, marginTop: 12 }}>
            <PassTag kind="official">المتطلبات · رسمي</PassTag>
            <PassTag kind="demo">ساعاتك · تجريبي</PassTag>
          </div>
        </Pass>
      </motion.div>

      {/* -------------------------- official options ------------------------- */}
      <motion.section {...fadeUp(1)}>
        <SectionHeader title="مسارا التدريب في الخطة" sub="يكمل طالب هندسة الحاسب 15 ساعة في أحد الخيارين" />
        <SegmentedControl
          options={[
            { value: 'A', label: 'الخيار (أ): تدريب صيفي' },
            { value: 'B', label: 'الخيار (ب): تعاوني' },
          ]}
          value={opt}
          onChange={setOpt}
        />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={opt} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
            <Card className="xt-opt">
              <div className="row between" style={{ marginBottom: 6 }}>
                <div className="t-subhead ink-2">{opt === 'A' ? 'تدريب صيفي ثم مشروع تخرج على فصلين' : 'فصل صيفي وفصل كامل في جهة التدريب ثم مشروع تخرج'}</div>
              </div>
              <div className="xt-timeline">
                {terms.map((t, i) => (
                  <div key={i} className="xt-tl-item">
                    <span className={['xt-tl-dot', i === 0 ? 'is-first' : ''].join(' ')}>{i === 0 ? opt === 'A' ? <Sun size={13} weight="fill" /> : <Handshake size={13} weight="fill" /> : <GraduationCap size={13} weight="fill" />}</span>
                    <div className="grow">
                      <div className="row between">
                        <span className="t-footnote w7">{t.label}</span>
                        <span className="t-caption ink-3 num">{hours(t.credits)}</span>
                      </div>
                      {t.key.map((k) => (
                        <Pressable key={k.code} feedback="dim" className="xt-tl-course" onPress={() => nav.push('course', { code: k.code })}>
                          <span className="xt-tl-code num">{k.code}</span>
                          <span className="grow">
                            <b>{k.ar}</b>
                            <span>
                              {hours(k.credits)}
                              {k.note ? ` · ${k.note}` : ''}
                              {k.pre ? ` · المتطلب: ${k.pre}` : ''}
                            </span>
                          </span>
                        </Pressable>
                      ))}
                      {t.extra && <div className="t-caption ink-3" style={{ marginTop: 4 }}>{t.extra} اختيارية ومتطلبات عامة</div>}
                    </div>
                  </div>
                ))}
              </div>
              <div className="xt-opt-foot">
                <OfficialTag source="الخطة الدراسية الرسمية" />
                <span className="t-caption ink-3 num">مجموع السنة الخامسة 26 ساعة في الخيارين</span>
              </div>
              <SourceLine label={SRC.plan.label} url={SRC.plan.url} />
            </Card>
          </motion.div>
        </AnimatePresence>
      </motion.section>

      {/* --------------------------- opportunities --------------------------- */}
      <motion.section {...fadeUp(2)}>
        <SectionHeader title="فرص متاحة" sub="مطابقة لخطتك الدراسية ومهاراتك" />
        <div className="hscroll xt-chips" style={{ marginTop: 0 }}>
          <Chip selected={kind === 'all'} onPress={() => setKind('all')}>
            الكل
          </Chip>
          {(Object.keys(OPP_KIND_AR) as OppKind[]).map((k) => (
            <Chip key={k} selected={kind === k} onPress={() => setKind(k)}>
              {OPP_KIND_AR[k]}
            </Chip>
          ))}
        </div>
        <div className="col" style={{ gap: 10 }}>
          {list.map((o, i) => {
            const isSaved = saved.includes(o.id)
            const isApplied = applied.includes(o.id)
            const left = daysFrom(o.deadline)
            return (
              <motion.div key={o.id} {...fadeUp(i)}>
                <Card className="xt-opp" padded={false}>
                  <Pressable feedback="none" className="xt-opp-main" onPress={() => nav.openSheet('xOpp', { title: 'تفاصيل الفرصة', id: o.id })}>
                    <IconTile icon={Briefcase} tone={o.tone} size={42} />
                    <div className="grow">
                      <div className="t-subhead w6">{o.role}</div>
                      <div className="t-caption ink-2">{o.org}</div>
                      <div className="xt-opp-meta">
                        <span>{OPP_KIND_AR[o.kind]}</span>
                        <i />
                        <span>{o.city}</span>
                        <i />
                        <span>{o.duration}</span>
                      </div>
                    </div>
                    <span className="xt-opp-match num">{Math.round(o.match * 100)}%</span>
                  </Pressable>
                  <div className="xt-opp-foot">
                    {isApplied ? (
                      <Badge tone="green" icon={CheckCircle}>
                        تم التقديم
                      </Badge>
                    ) : (
                      <span className={['xt-due t-caption w6', left <= 14 ? 'c-orange' : 'ink-3'].join(' ')}>
                        <Clock size={13} weight="bold" />
                        يغلق التقديم {daysWord(left)}
                      </span>
                    )}
                    <Pressable
                      feedback="scale"
                      className={['xt-save', isSaved ? 'is-on' : ''].join(' ')}
                      aria-label={isSaved ? 'إزالة من المحفوظات' : 'حفظ الفرصة'}
                      aria-pressed={isSaved}
                      onPress={() => {
                        setFlag(K_SAVED, isSaved ? saved.filter((x) => x !== o.id) : [...saved, o.id])
                        nav.toast({ title: isSaved ? 'أُزيلت من المحفوظات' : 'حُفظت الفرصة', tone: isSaved ? 'info' : 'success' })
                      }}
                    >
                      <BookmarkSimple size={18} weight={isSaved ? 'fill' : 'regular'} />
                    </Pressable>
                  </div>
                </Card>
              </motion.div>
            )
          })}
        </div>
        <div className="row" style={{ marginTop: 8 }}>
          <DemoTag label="الفرص والجهات بأسماء عامة — بيانات توضيحية" />
        </div>
      </motion.section>

      {/* ---------------------------- guidance ------------------------------- */}
      <motion.section {...fadeUp(3)}>
        <ListGroup header="جلسات الإرشاد المهني" footer={`جلسات فردية يقدمها ${CAREER_UNIT}. المكان تصوري والمواعيد تجريبية.`}>
          {guidanceSessions().map((g) => {
            const slotId = sessions[g.id]
            const slot = g.slots.find((s) => s.id === slotId)
            return (
              <ListRow
                key={g.id}
                icon={g.id === 'cv' ? FileText : g.id === 'interview' ? ChalkboardTeacher : Target}
                tone={g.tone}
                title={g.title}
                subtitle={slot ? `محجوزة: ${fmtWeekday(slot.at)} ${fmtDayMonth(slot.at)} · ${fmtTime(slot.at)}` : `${g.minutes} دقيقة · ${g.sub}`}
                accessory={slot ? <Badge tone="green" icon={CalendarCheck}>محجوزة</Badge> : <span className="xt-pill">احجز</span>}
                chevron={false}
                onPress={() => nav.openSheet('xSession', { title: g.title, id: g.id })}
              />
            )
          })}
        </ListGroup>
      </motion.section>

      {/* ------------------------------- CV ---------------------------------- */}
      <motion.section {...fadeUp(4)}>
        <SectionHeader title="منشئ السيرة الذاتية" sub="تصور — يُملأ تلقائياً من بياناتك الأكاديمية" />
        <Card className="xt-cv-teaser" onPress={() => nav.openSheet('xCv', { title: 'سيرتك الذاتية' })}>
          <div className="xt-cv-paper" aria-hidden>
            <span className="xt-cv-l is-title" />
            <span className="xt-cv-l is-short" />
            <span className="xt-cv-l is-accent" />
            <span className="xt-cv-l" />
            <span className="xt-cv-l" />
            <span className="xt-cv-l is-short" />
            <span className="xt-cv-l is-accent" />
            <span className="xt-cv-l" />
            <span className="xt-cv-l is-short" />
          </div>
          <div className="grow">
            <div className="t-headline">سيرة جاهزة خلال دقيقة</div>
            <div className="t-footnote ink-2" style={{ marginTop: 2 }}>
              التعليم والمقررات ذات الصلة والمهارات من خطتك الدراسية — راجعها وأضف خبراتك.
            </div>
            <div className="row" style={{ gap: 6, marginTop: 10 }}>
              <span className="xt-pill is-filled">
                <Sparkle size={13} weight="fill" /> أنشئ سيرتي
              </span>
            </div>
          </div>
        </Card>
      </motion.section>

      {/* --------------------------- checklist ------------------------------- */}
      <motion.section {...fadeUp(5)}>
        <SectionHeader title="الاستعداد للتخرج" />
        <Card padded={false} className="xt-check">
          <div className="xt-check-head">
            <Ring value={checkPct} size={58} stroke={7}>
              <span className="t-footnote w7 num">
                {checks.length}/{GRAD_CHECKLIST.length}
              </span>
            </Ring>
            <div className="grow">
              <div className="t-headline">{checkPct === 1 ? 'أنت جاهز للانطلاق' : 'خطوات قبل التدريب والتخرج'}</div>
              <div className="t-footnote ink-2">قائمتك الشخصية للاستعداد — حدّثها أولاً بأول</div>
            </div>
          </div>
          {GRAD_CHECKLIST.map((c) => {
            const on = checks.includes(c.id)
            return (
              <div key={c.id} className={['xt-check-row', on ? 'is-on' : ''].join(' ')}>
                <div className="grow">
                  <div className="t-subhead w6">{c.label}</div>
                  <div className="t-caption ink-3">{c.sub}</div>
                </div>
                <Toggle checked={on} onChange={(v) => setFlag(K_CHECK, v ? [...checks, c.id] : checks.filter((x) => x !== c.id))} label={c.label} />
              </div>
            )
          })}
        </Card>
      </motion.section>

      {/* ------------------------------ office ------------------------------- */}
      <motion.section {...fadeUp(6)}>
        <ListGroup header={CAREER_UNIT}>
          <ListRow icon={MapPin} tone="teal" title={careerPlace()} subtitle="مكتب القسم في مبنى الخدمات الطلابية" accessory={<ConceptTag label="تصوري" />} onPress={() => nav.go('map', 'place', { id: 'career' })} />
          <ListRow icon={Buildings} tone="blue" title="صفحة الإدارة والتواصل" subtitle="الخدمات وحجز موعد" onPress={() => nav.push('department', { id: 'career' })} />
          <ListRow icon={CalendarStar} tone="gold" title="ملتقى التدريب التعاوني" subtitle="فعالية قادمة في قاعة الأنشطة" onPress={() => nav.push('event', { id: 'ev-career' })} />
        </ListGroup>
      </motion.section>
    </Screen>
  )
}

/* ============================ Opportunity sheet =========================== */
export function OpportunitySheet() {
  const { id } = useParams<{ id: string }>()
  const o = oppById(id)
  const applied = useApplied()
  const saved = useSaved()
  const [sending, setSending] = useState(false)
  if (!o) return <EmptyState icon={Briefcase} title="الفرصة غير متاحة" />
  const isApplied = applied.includes(o.id)
  const isSaved = saved.includes(o.id)
  const need = o.kind === 'coop' ? COOP_MIN : o.kind === 'summer' ? SUMMER_MIN : null
  const eligible = need === null ? PROGRESS.completed + PROGRESS.inProgress >= PROGRAM.totalCredits - 30 : PROGRESS.completed >= need
  return (
    <div className="col" style={{ gap: 16 }}>
      <div className="row" style={{ gap: 12 }}>
        <IconTile icon={Briefcase} tone={o.tone} size={52} />
        <div className="grow">
          <div className="t-headline">{o.role}</div>
          <div className="t-footnote ink-2">
            {o.org} · {o.sector}
          </div>
        </div>
      </div>
      <div className="grid-3 xt-opp-facts">
        <div>
          <span>النوع</span>
          <b>{OPP_KIND_AR[o.kind]}</b>
        </div>
        <div>
          <span>المدة</span>
          <b>{o.duration}</b>
        </div>
        <div>
          <span>المقاعد</span>
          <b className="num">{o.seats}</b>
        </div>
      </div>
      <p className="t-subhead ink-2">{o.about}</p>
      <div>
        <div className="t-footnote w6" style={{ marginBottom: 8 }}>
          المهارات المطلوبة
        </div>
        <div className="row wrap" style={{ gap: 6 }}>
          {o.skills.map((s) => (
            <span key={s} className="xt-skill">
              {s}
            </span>
          ))}
        </div>
      </div>
      <div className={['xt-elig', eligible ? 'is-ok' : ''].join(' ')}>
        {eligible ? <CheckCircle size={20} weight="fill" /> : <Clock size={20} weight="fill" />}
        <div className="grow">
          <b>{need ? (eligible ? `مؤهل — أكملت ${hours(PROGRESS.completed)} معتمدة` : `تحتاج ${hours(need)} معتمدة`) : 'متاحة للخريجين والمتوقع تخرجهم'}</b>
          <span>{o.kind === 'coop' ? 'متطلب COE494 حسب الخطة الرسمية: 85 ساعة معتمدة' : o.kind === 'summer' ? 'متطلب COE391 حسب الخطة الرسمية: 65 ساعة معتمدة' : 'تُراجع المؤهلات مع الجهة مباشرة'}</span>
        </div>
      </div>
      <div className="col" style={{ gap: 8 }}>
        <Button
          full
          size="lg"
          icon={isApplied ? CheckCircle : PaperPlaneTilt}
          variant={isApplied ? 'tinted' : 'filled'}
          loading={sending}
          onPress={() => {
            if (isApplied) return nav.toast({ title: 'تم التقديم مسبقاً', body: `سيتواصل معك ${CAREER_UNIT} عند تحديث الطلب.`, tone: 'info' })
            setSending(true)
            window.setTimeout(() => {
              setSending(false)
              setFlag(K_APPLIED, [...applied, o.id])
              nav.toast({ title: 'أُرسل طلبك (تصور)', body: `${o.role} — يراجعه ${CAREER_UNIT} قبل إرساله للجهة.`, tone: 'success' })
            }, 800)
          }}
        >
          {isApplied ? 'تم التقديم' : 'قدّم عبر التخطيط المهني والتوجيه'}
        </Button>
        <Button full variant="gray" icon={BookmarkSimple} onPress={() => setFlag(K_SAVED, isSaved ? saved.filter((x) => x !== o.id) : [...saved, o.id])}>
          {isSaved ? 'محفوظة — إزالة' : 'حفظ لوقت لاحق'}
        </Button>
      </div>
      <div className="t-caption ink-3" style={{ textAlign: 'center' }}>
        آخر موعد للتقديم: {fmtWeekday(o.deadline)} {fmtDayMonth(o.deadline)}
      </div>
      <div className="row" style={{ justifyContent: 'center' }}>
        <DemoTag label="فرصة توضيحية — اسم الجهة عام" />
      </div>
    </div>
  )
}

/* ============================== Session sheet ============================= */
export function SessionSheet() {
  const { id } = useParams<{ id: string }>()
  const g = guidanceSessions().find((x) => x.id === id)
  const sessions = useSessions()
  const [pick, setPick] = useState<string | null>(sessions[id] ?? null)
  if (!g) return <EmptyState icon={CalendarCheck} title="الجلسة غير متاحة" />
  const booked = sessions[g.id]
  return (
    <div className="col" style={{ gap: 16 }}>
      <div className="t-subhead ink-2">{g.sub}</div>
      <div className="row" style={{ gap: 6 }}>
        <Badge tone="slate" icon={Clock}>
          {g.minutes} دقيقة
        </Badge>
        <Badge tone="teal" icon={MapPin}>
          {careerPlace()}
        </Badge>
      </div>
      <div className="field">
        <span className="field-label">اختر موعداً</span>
        <div className="xt-slots" style={{ gridTemplateColumns: '1fr 1fr' }}>
          {g.slots.map((s) => (
            <button key={s.id} className={['xt-slot', pick === s.id ? 'is-on' : ''].join(' ')} onClick={() => setPick(s.id)} aria-pressed={pick === s.id}>
              <span>
                {fmtWeekday(s.at)} {fmtDayMonth(s.at)}
              </span>
              <small className="num">{fmtTime(s.at)}</small>
            </button>
          ))}
        </div>
      </div>
      <Button
        full
        size="lg"
        icon={CalendarCheck}
        disabled={!pick || pick === booked}
        onPress={() => {
          const s = g.slots.find((x) => x.id === pick)!
          setFlag(K_SESS, { ...sessions, [g.id]: pick })
          nav.closeSheet()
          nav.toast({ title: booked ? 'تم تعديل الموعد (تصور)' : 'تم حجز الجلسة (تصور)', body: `${g.title} — ${fmtWeekday(s.at)} ${fmtTime(s.at)}`, tone: 'success' })
        }}
      >
        {booked ? (pick === booked ? 'هذا موعدك الحالي' : 'تعديل الموعد') : 'تأكيد الحجز'}
      </Button>
      {booked && (
        <Button
          full
          variant="destructive"
          onPress={() => {
            const next = { ...sessions }
            delete next[g.id]
            setFlag(K_SESS, next)
            nav.closeSheet()
            nav.toast({ title: 'أُلغي حجز الجلسة', tone: 'info' })
          }}
        >
          إلغاء الحجز
        </Button>
      )}
      <div className="row" style={{ justifyContent: 'center' }}>
        <DemoTag label="المواعيد تجريبية" />
      </div>
    </div>
  )
}

/* ================================ CV sheet ================================ */
export function CvSheet() {
  const courses = CURRENT_COURSES.filter((c) => c.code.startsWith('COE') || c.code.startsWith('CS')).slice(0, 4)
  const skills = ['شبكات الحاسب', 'الأنظمة المدمجة', 'لغة C', 'Python', 'Linux', 'العمل ضمن فريق']
  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="xt-cv-doc">
        <div className="xt-cv-doc-head">
          <div>
            <div className="xt-cv-name">{STUDENT.fullName}</div>
            <div className="xt-cv-role">طالب هندسة حاسب · {STUDENT.levelName}</div>
          </div>
          <span className="xt-cv-avatar">
            <Student size={26} weight="duotone" />
          </span>
        </div>
        <div className="xt-cv-contact">
          <span className="ltr num">{STUDENT.email}</span>
          <span>بريدة، القصيم</span>
        </div>

        <div className="xt-cv-sec">التعليم</div>
        <div className="xt-cv-item">
          <b>{PROGRAM.degreeAr}</b>
          <span>كليات بريدة الأهلية — {STUDENT.college}</span>
          <span className="num">
            {hours(PROGRESS.completed)} مكتملة من {PROGRAM.totalCredits} · المعدل {PROGRESS.gpa.toFixed(2)} من 5.00
          </span>
        </div>

        <div className="xt-cv-sec">مقررات ذات صلة</div>
        <div className="xt-cv-courses">
          {courses.map((c) => (
            <span key={c.code}>
              <b className="num">{c.code}</b> {c.name_ar}
            </span>
          ))}
        </div>

        <div className="xt-cv-sec">المهارات</div>
        <div className="row wrap" style={{ gap: 5 }}>
          {skills.map((s) => (
            <span key={s} className="xt-skill is-sm">
              {s}
            </span>
          ))}
        </div>

        <div className="xt-cv-sec">التدريب والخبرات</div>
        <div className="xt-cv-empty">يُضاف التدريب الصيفي أو التعاوني بعد إكماله.</div>
      </div>
      <div className="grid-2">
        <Button variant="tinted" icon={DownloadSimple} onPress={() => nav.toast({ title: 'تصدير PDF — تصور', body: 'لم يُنشأ ملف. في التطبيق الفعلي تُصدَّر السيرة بقالب الكليات.', tone: 'info' })}>
          تصدير PDF
        </Button>
        <Button variant="gray" icon={ShareNetwork} onPress={() => nav.toast({ title: 'أُرسلت للمراجعة (تصور)', body: 'سيراجعها مرشد مهني ويرسل ملاحظاته.', tone: 'success' })}>
          إرسال للمراجعة
        </Button>
      </div>
      <div className="row wrap" style={{ justifyContent: 'center', gap: 6 }}>
        <DemoTag label="بيانات الطالب والمعدل تجريبية" />
        <OfficialTag source="اسم البرنامج والمقررات من الخطة الرسمية" compact />
      </div>
    </div>
  )
}
