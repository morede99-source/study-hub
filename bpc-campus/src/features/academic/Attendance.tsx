import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BellSimpleRinging, CaretDown, CheckCircle, FileArrowUp, Minus, Plus, Question, Scales, ShieldWarning, Warning, WarningOctagon } from '@phosphor-icons/react'
import { nav, setFlag, useFlag } from '@/app/store'
import { Screen, Card, Ring, Notice, ListGroup, ListRow, Toggle, SectionHeader, Badge, Pressable, Button, DemoTag } from '@/ui'
import { courseByCode } from '@/data/studyplan'
import { fmtDayMonth, fmtTime, fmtWeekday } from '@/lib/time'
import { plural } from '@/lib/arabic'
import { absenceDate, attRate, allowedAbsences, attState, nameAr, MIN_ATT, LIFT_ATT, CAUTION_ATT, ATT_RULE, ATT_LIFT_RULE, SRC, type CourseAttendance } from './data'
import { Source, Code, Pct, fadeUp } from './parts'
import { CheckInCard, useAttendance, type CheckInRec } from './checkin'

const STATE = {
  ok: { label: 'منتظم', tone: 'green' as const, icon: CheckCircle },
  caution: { label: 'قريب من الحد', tone: 'orange' as const, icon: Warning },
  barred: { label: 'محروم', tone: 'red' as const, icon: WarningOctagon },
}

export function Attendance() {
  const { list, overall: o, recs } = useAttendance()
  const risky = list.filter((a) => attState(a) !== 'ok')
  const okCount = list.length - risky.length
  // keep the card order stable while the student checks in (sort by the demo baseline)
  const order = useMemo(() => [...list].sort((a, b) => attRate(a) - attRate(b)).map((a) => a.code), [])
  const sorted = order.map((code) => list.find((a) => a.code === code)!)

  return (
    <Screen title="الحضور والغياب" subtitle="الفصل الدراسي الأول 1448 هـ">
      <motion.div {...fadeUp(0)}>
        <CheckInCard />
      </motion.div>

      <motion.div {...fadeUp(1)}>
        <Card className="ac-att-hero">
          <div className="row" style={{ gap: 18 }}>
            <Ring value={o.rate} size={116} stroke={12} color="var(--green)">
              <div className="col" style={{ gap: 0, alignItems: 'center' }}>
                <span className="ac-hero-pct num">
                  {Math.round(o.rate * 100)}
                  <small>%</small>
                </span>
                <span className="t-caption2 ink-3">نسبة الحضور</span>
              </div>
            </Ring>
            <div className="grow col" style={{ gap: 6 }}>
              <div className="t-headline">{risky.length ? `${plural(risky.length, ['مقرر واحد يحتاج', 'مقرران يحتاجان', 'مقررات تحتاج', 'مقرراً يحتاج'])} انتباهك` : 'حضورك ممتاز'}</div>
              <div className="t-footnote ink-2">
                حضرت <b className="num">{o.held - o.absent}</b> من <b className="num">{o.held}</b> محاضرة ومعملاً حتى الآن
                {list.some((a) => attState(a) === 'barred') ? '.' : '، ولا يوجد مقرر تحت حد الحرمان.'}
              </div>
              <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                <Badge tone="green">{plural(okCount, ['مقرر منتظم', 'مقرران منتظمان', 'مقررات منتظمة', 'مقرراً منتظماً'])}</Badge>
                {risky.length > 0 && <Badge tone="orange">{plural(risky.length, ['مقرر قريب من الحد', 'مقرران قريبان من الحد', 'مقررات قريبة من الحد', 'مقرراً قريباً من الحد'])}</Badge>}
              </div>
            </div>
          </div>
        </Card>
      </motion.div>

      <motion.section {...fadeUp(2)}>
        <SectionHeader title="الحضور حسب المقرر" sub={<>الخط الفاصل يمثل الحد الأدنى الرسمي <Pct v={75} /></>} />
        <div className="col" style={{ gap: 10 }}>
          {sorted.map((a, i) => (
            <CourseAtt key={a.code} a={a} i={i} today={recs.filter((r) => r.code === a.code)} />
          ))}
        </div>
      </motion.section>

      {risky[0] && (
        <motion.div {...fadeUp(3)}>
          <WhatIf a={risky[0]} />
        </motion.div>
      )}

      <motion.section {...fadeUp(4)}>
        <SectionHeader title="القاعدة الرسمية" />
        <Card className="ac-rule">
          <div className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
            <span className="ac-rule-icon">
              <Scales size={20} weight="duotone" />
            </span>
            <div className="grow col" style={{ gap: 8 }}>
              <div className="t-subhead w6">الحرمان من دخول الاختبار النهائي</div>
              <p className="t-footnote ink-2 ac-quote">«{ATT_RULE}»</p>
              <div className="t-subhead w6">رفع الحرمان</div>
              <p className="t-footnote ink-2 ac-quote">«{ATT_LIFT_RULE}»</p>
            </div>
          </div>
          <div className="ac-thresholds">
            <div className="is-red">
              <b className="num ltr">&lt; {Math.round(LIFT_ATT * 100)}%</b>
              <span>لا يُرفع الحرمان بقرار مجلس الكلية</span>
            </div>
            <div className="is-orange">
              <b className="num ltr">{Math.round(LIFT_ATT * 100)}–{Math.round(MIN_ATT * 100)}%</b>
              <span>حرمان، ويجوز رفعه بعذر مقبول</span>
            </div>
            <div className="is-green">
              <b className="num ltr">≥ {Math.round(MIN_ATT * 100)}%</b>
              <span>يحق لك دخول الاختبار النهائي</span>
            </div>
          </div>
          <Source>{SRC.bylaws.short} — القاعدة التنفيذية للمادتين 14 و15</Source>
        </Card>
      </motion.section>

      <motion.div {...fadeUp(5)}>
        <Reminders />
      </motion.div>

      <Notice tone="gold" icon={ShieldWarning} title="عرض توضيحي">
        هذه الشاشة نموذج لتجربة متابعة الحضور ولا ترتبط بنظام الحضور الفعلي في الكليات. الأرقام وتسجيل الحضور محاكاة، وقاعدة الحرمان رسمية.
      </Notice>

      <div className="ac-source">
        <DemoTag label="أرقام الحضور تجريبية" />
        <span className="t-caption ink-3">تنبيه «قريب من الحد» عند <Pct v={Math.round(CAUTION_ATT * 100)} /> أو غيابين متبقيين اقتراح من التطبيق وليس قاعدة رسمية.</span>
      </div>
    </Screen>
  )
}

/* ------------------------------ Course card ------------------------------- */
function CourseAtt({ a, i, today }: { a: CourseAttendance; i: number; today: CheckInRec[] }) {
  const [open, setOpen] = useState(false)
  const c = courseByCode(a.code)
  const r = attRate(a)
  const st = STATE[attState(a)]
  const allowed = allowedAbsences(a)
  const left = Math.max(0, allowed - a.absent)
  const excuse = useFlag<string[]>('academic.excuses', [])
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i }}>
      <Card padded={false} className={['ac-attc', `is-${attState(a)}`].join(' ')}>
        <Pressable feedback="none" className="ac-attc-main" onPress={() => setOpen((v) => !v)} aria-expanded={open}>
          <div className="row between" style={{ alignItems: 'flex-start', gap: 10 }}>
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="t-subhead w6 ellipsis">{c ? nameAr(c) : a.code}</div>
              <div className="row" style={{ gap: 6, marginTop: 2, flexWrap: 'wrap' }}>
                <Code>{a.code}</Code>
                <span className="t-caption ink-3">
                  الغياب <b className="num">{a.absent}</b> من <b className="num">{allowed}</b> مسموحة
                </span>
                {today.length > 0 && (
                  <span className="ac-att-today">
                    <CheckCircle size={12} weight="fill" /> حضرت اليوم
                  </span>
                )}
              </div>
            </div>
            <div className="ac-attc-rate">
              <b className={['num', `c-${st.tone}`].join(' ')}>{Math.round(r * 100)}%</b>
              <Badge tone={st.tone}>{st.label}</Badge>
            </div>
          </div>
          <div className="ac-attbar">
            <motion.span className={`is-${st.tone}`} initial={{ width: 0 }} animate={{ width: `${r * 100}%` }} transition={{ duration: 0.8, delay: 0.05 * i, ease: [0.22, 1, 0.36, 1] }} />
            <i style={{ insetInlineStart: `${MIN_ATT * 100}%` }} />
          </div>
          <div className="row between t-caption ink-3">
            <span>
              {left === 0 ? 'لا يتبقى غياب مسموح' : left <= 2 ? <span className="c-orange w6">تبقّى {left === 1 ? 'غياب واحد' : 'غيابان'} قبل الحرمان</span> : <>يتبقى {plural(left, ['غياب واحد', 'غيابان', 'غيابات', 'غياباً'])} قبل الحرمان</>}
            </span>
            <span className="row" style={{ gap: 4 }}>
              السجل <CaretDown size={12} weight="bold" style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }} />
            </span>
          </div>
        </Pressable>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} style={{ overflow: 'hidden' }}>
              <div className="ac-attlog">
                {today.map((r) => (
                  <div key={r.id} className="ac-attlog-row">
                    <span className="ac-attlog-dot is-ok" />
                    <div className="grow">
                      <div className="t-footnote w6">اليوم · <span className="num">{fmtTime(new Date(r.at))}</span></div>
                      <div className="t-caption ink-3">حضور مسجّل بالتحقق الذكي في القاعة <span className="num">{r.room}</span> · محاكاة</div>
                    </div>
                    <Badge tone="green">حاضر</Badge>
                  </div>
                ))}
                {a.log.length === 0 && <div className="t-footnote ink-3">لا يوجد غياب مسجل في هذا المقرر.</div>}
                {a.log.map((l, k) => {
                  const id = `${a.code}-${k}`
                  const sent = excuse.includes(id)
                  const when = absenceDate(a.code, l)
                  const dateLabel = `${fmtWeekday(when.date)} ${fmtDayMonth(when.date)}`
                  return (
                    <div key={k} className="ac-attlog-row">
                      <span className={['ac-attlog-dot', l.excused ? 'is-ok' : ''].join(' ')} />
                      <div className="grow">
                        <div className="t-footnote w6">{dateLabel}</div>
                        <div className="t-caption ink-3">{when.kind === 'lab' ? 'معمل' : 'محاضرة'} · {l.excused ? l.note ?? 'غياب بعذر' : sent ? 'العذر قيد المراجعة' : 'غياب بدون عذر'}</div>
                      </div>
                      {!l.excused && !sent && (
                        <Button
                          size="sm"
                          variant="tinted"
                          icon={FileArrowUp}
                          onPress={() =>
                            nav.alert({
                              title: 'تقديم عذر غياب',
                              message: `سيُرسل عذر غياب ${dateLabel} لأستاذ المقرر والمرشد الأكاديمي مع المرفقات (محاكاة).`,
                              actions: [
                                { label: 'إلغاء', style: 'cancel' },
                                {
                                  label: 'إرسال',
                                  style: 'primary',
                                  onPress: () => {
                                    setFlag('academic.excuses', [...excuse, id])
                                    nav.toast({ title: 'أُرسل العذر للمراجعة', body: 'ستصلك النتيجة خلال 3 أيام عمل (محاكاة).', tone: 'success' })
                                  },
                                },
                              ],
                            })
                          }
                        >
                          تقديم عذر
                        </Button>
                      )}
                      {sent && <Badge tone="blue">قيد المراجعة</Badge>}
                    </div>
                  )
                })}
                <Button size="sm" variant="plain" onPress={() => nav.push('course', { code: a.code })}>
                  صفحة المقرر
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  )
}

/* ------------------------------- What-if card ----------------------------- */
function WhatIf({ a }: { a: CourseAttendance }) {
  const [extra, setExtra] = useState(1)
  const c = courseByCode(a.code)
  const absent = a.absent + extra
  const total = a.planned
  const rateEnd = (total - absent) / total
  const allowed = allowedAbsences(a)
  const barred = absent > allowed
  return (
    <Card className="ac-whatif">
      <div className="row" style={{ gap: 8 }}>
        <span className="ac-whatif-icon">
          <Warning size={18} weight="fill" />
        </span>
        <div className="grow">
          <div className="t-subhead w6">ماذا لو غبت مرة أخرى؟</div>
          <div className="t-caption ink-3">{c ? nameAr(c) : a.code} · محاكاة على كامل الفصل</div>
        </div>
      </div>
      <div className="ac-whatif-row">
        <div className="ac-stepper">
          <button aria-label="أقل" onClick={() => setExtra((v) => Math.max(0, v - 1))} disabled={extra === 0}>
            <Minus size={16} weight="bold" />
          </button>
          <span className="num">{extra}</span>
          <button aria-label="أكثر" onClick={() => setExtra((v) => Math.min(6, v + 1))} disabled={extra === 6}>
            <Plus size={16} weight="bold" />
          </button>
        </div>
        <div className="grow t-footnote ink-2">غياب إضافي</div>
        <div className={['ac-whatif-out num', barred ? 'c-red' : rateEnd < CAUTION_ATT ? 'c-orange' : 'c-green'].join(' ')}>{Math.round(rateEnd * 100)}%</div>
      </div>
      <div className={['ac-whatif-msg', barred ? 'is-bad' : ''].join(' ')}>
        {barred ? (
          <>
            مع {plural(absent, ['غياب واحد', 'غيابين', 'غيابات', 'غياباً'])} من <span className="num">{total}</span> تنخفض نسبتك عن <Pct v={75} /> وتُحرم من دخول الاختبار النهائي، ويُرصد لك تقدير «ح».
          </>
        ) : (
          <>
            مع {plural(absent, ['غياب واحد', 'غيابين', 'غيابات', 'غياباً'])} من <span className="num">{total}</span> محاضرة في الفصل تبقى نسبتك <Pct v={Math.round(rateEnd * 100)} />،{' '}
            {allowed - absent === 0 ? 'وهذا آخر غياب مسموح قبل الحرمان.' : `ويتبقى ${plural(allowed - absent, ['غياب واحد', 'غيابان', 'غيابات', 'غياباً'])} قبل الحرمان.`}
          </>
        )}
      </div>
    </Card>
  )
}

/* -------------------------------- Reminders ------------------------------- */
function Reminders() {
  const warn = useFlag<boolean>('academic.attWarn', true)
  const daily = useFlag<boolean>('academic.attDaily', false)
  return (
    <ListGroup header="التذكيرات" footer="تُرسل التذكيرات كإشعارات على الجهاز (محاكاة).">
      <ListRow
        icon={BellSimpleRinging}
        tone="orange"
        title="تنبيه عند الاقتراب من حد الحرمان"
        subtitle="عندما يتبقى غيابان أو أقل في أي مقرر"
        accessory={
          <Toggle
            checked={warn}
            label="تنبيه عند الاقتراب من حد الحرمان"
            onChange={(v) => {
              setFlag('academic.attWarn', v)
              nav.toast({ title: v ? 'سننبّهك قبل الوصول إلى حد الحرمان' : 'أُوقف تنبيه حد الحرمان', tone: v ? 'success' : 'info' })
            }}
          />
        }
      />
      <ListRow
        icon={CheckCircle}
        tone="green"
        title="ملخص الحضور اليومي"
        subtitle="ملخص في نهاية كل يوم دراسي"
        accessory={
          <Toggle
            checked={daily}
            label="ملخص الحضور اليومي"
            onChange={(v) => {
              setFlag('academic.attDaily', v)
              nav.toast({ title: v ? 'سيصلك ملخص الحضور يومياً' : 'أُوقف الملخص اليومي', tone: v ? 'success' : 'info' })
            }}
          />
        }
      />
      <ListRow icon={Question} tone="blue" title="الأسئلة الشائعة عن الحضور والغياب" onPress={() => nav.push('faq')} />
    </ListGroup>
  )
}
