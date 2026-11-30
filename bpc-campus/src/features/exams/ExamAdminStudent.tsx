import { motion } from 'framer-motion'
import {
  Warning, PlusCircle, StopCircle, Lock, LockOpen, Question, SignIn, Play, CheckCircle, WifiSlash, WifiHigh, Eye, SignOut, BatteryLow, ClockCountdown, Megaphone, Timer, Flag, Users,
  ListChecks, ArrowsClockwise,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { nav, useStore } from '@/app/store'
import { useParams } from '@/app/route'
import { Screen, Avatar, Badge, Card, KeyValue, ListGroup, ListRow, SectionHeader, EmptyState, DemoTag, ProgressBar } from '@/ui'
import { fmtClock, fmtTimeLong } from '@/lib/time'
import { useLiveRoster } from './ExamAdmin'
import { SimPill, fadeUp } from './parts'
import { NET_QUESTIONS } from './questions'
import { proctor, done, STATUS_META, Q_TOTAL, MURAD_ID, useExamWatchdog, type SimEvent, type LiveStudent } from './session'

const EV_ICON: Record<SimEvent['kind'], Icon> = {
  join: SignIn,
  lock: Lock,
  start: Play,
  progress: ListChecks,
  'leave-attempt': SignOut,
  'focus-lost': Eye,
  offline: WifiSlash,
  online: WifiHigh,
  unlocked: LockOpen,
  battery: BatteryLow,
  'proctor-warn': Megaphone,
  extend: PlusCircle,
  submit: CheckCircle,
  ended: StopCircle,
  late: ClockCountdown,
}

export function ExamAdminStudent() {
  useExamWatchdog()
  const { id = MURAD_ID } = useParams<{ id?: string }>()
  const { list, now } = useLiveRoster()
  const s = list.find((x) => x.id === id)
  if (!s)
    return (
      <Screen title="جلسة الطالب" compact>
        <EmptyState icon={Users} title="الطالب غير موجود في هذه الجلسة" />
      </Screen>
    )
  const meta = STATUS_META[s.status]
  const running = s.status === 'active' || s.status === 'paused' || s.status === 'offline'

  return (
    <Screen title={s.name} compact>
      <motion.div className="exst-head" {...fadeUp(0)}>
        <span className={['exad-av', s.isMurad ? 'is-me' : ''].join(' ')}>
          <Avatar name={s.name} size={64} ring={s.isMurad} />
        </span>
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="t-title3 w7">{s.name}</div>
          <div className="t-footnote ink-2">
            <span className="num">{s.sid}</span> · المقعد <span className="num">{s.seat}</span> · القاعة <span className="num">2111</span>
          </div>
          <div className="row" style={{ gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
            <Badge tone={meta.tone}>{meta.label}</Badge>
            {s.isMurad ? <Badge tone="gold">جلسة هذا الجهاز</Badge> : <DemoTag label="طالب افتراضي" />}
          </div>
        </div>
      </motion.div>

      <Mirror s={s} />

      <motion.div className="exst-stats" {...fadeUp(2)}>
        <div>
          <b className="num">
            {s.answered}/{Q_TOTAL}
          </b>
          <span>أجاب</span>
        </div>
        <div className={s.warnings.length ? 'is-red' : ''}>
          <b className="num">{s.warnings.length}</b>
          <span>تنبيهات</span>
        </div>
        <div>
          <b className="num" dir="ltr">
            {running ? fmtClock(s.remainingSec) : '—'}
          </b>
          <span>الوقت المتبقي</span>
        </div>
      </motion.div>

      <motion.section {...fadeUp(3)}>
        <SectionHeader title="الخط الزمني للجلسة" sub={s.isMurad ? 'أحداث حقيقية من هذا الجهاز' : 'أحداث محاكاة'} />
        {s.events.length === 0 ? (
          <div className="card">
            <EmptyState icon={Timer} title="لم تبدأ الجلسة بعد" message={s.status === 'absent' ? 'لم يحضر الطالب إلى القاعة.' : 'سيظهر هنا الاتصال وتفعيل القفل والإجابات والتنبيهات.'} />
          </div>
        ) : (
          <div className="card card-pad exst-tl">
            {s.events.map((ev, i) => {
              const I = EV_ICON[ev.kind] ?? Warning
              return (
                <motion.div key={`${ev.kind}-${ev.t}-${i}`} className={['exst-ev', ev.warn ? 'is-warn' : '', ev.kind === 'submit' || ev.kind === 'ended' ? 'is-done' : ''].join(' ')} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 8) * 0.04 }}>
                  <span className="exst-ev-dot">
                    <I size={14} weight="bold" />
                  </span>
                  <div className="grow">
                    <div className="t-subhead w5">{ev.text}</div>
                    <div className="t-caption ink-3">{ev.kind === 'progress' ? 'الآن' : fmtTimeLong(new Date(ev.t))}</div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        )}
      </motion.section>

      <motion.section {...fadeUp(4)}>
        <SectionHeader title="معلومات الجهاز" sub={<SimPill label="بيانات محاكاة" />} />
        <Card>
          <KeyValue
            rows={[
              { label: 'الجهاز', value: s.device },
              { label: 'الإدارة (MDM)', value: 'مُدار — مسجّل لدى الكليات', hint: 'متطلب للتطبيق الفعلي' },
              { label: 'وضع التطبيق الواحد', value: <span className={s.lock === 'locked' ? 'c-green' : s.lock === 'unlocked' ? 'c-red' : 'ink-3'}>{s.lock === 'locked' ? 'مُفعّل' : s.lock === 'unlocked' ? 'غير مُفعّل' : 'غير متاح'}</span> },
              { label: 'البطارية', value: <span className={s.battery < 20 ? 'c-red num' : 'num'}>{s.battery}%</span> },
              { label: 'الشبكة', value: s.status === 'offline' ? <span className="c-orange">منقطع — يعيد المحاولة</span> : s.status === 'notjoined' || s.status === 'absent' ? <span className="ink-3">غير متصل</span> : 'BPC-Exams · ممتازة' },
              { label: 'آخر مزامنة', value: s.status === 'offline' || s.status === 'notjoined' || s.status === 'absent' ? '—' : `قبل ${(now.getSeconds() % 4) + 1} ث` },
            ]}
          />
        </Card>
      </motion.section>

      <Actions s={s} />
    </Screen>
  )
}

/* --------------------------- Live device mirror --------------------------- */
function Mirror({ s }: { s: LiveStudent }) {
  const running = s.status === 'active' || s.status === 'paused'
  const q = NET_QUESTIONS[Math.min(Q_TOTAL - 1, s.current)]
  const warn = s.remainingSec <= 300 && running
  const answers = useStore((st) => st.exam.answers)
  const nOpts = q.kind === 'tf' ? 2 : 4
  const sel = s.isMurad ? q.options.findIndex((o) => o.id === answers[q.id]) : s.answered > s.current ? s.seat % nOpts : -1
  return (
    <motion.section {...fadeUp(1)}>
      <SectionHeader title="عرض مباشر لشاشة الطالب" sub={s.isMurad ? 'يعكس ما يراه مراد الآن' : 'محاكاة لحالة الجهاز'} />
      <div className="exst-mirror">
        <div className="exst-phone" aria-label="معاينة شاشة الطالب">
          <div className="exst-phone-island" />
          {running || s.status === 'offline' ? (
            <>
              <div className="exst-phone-bar">
                <span className={['exst-phone-timer', warn ? 'is-warn' : ''].join(' ')} dir="ltr">
                  {fmtClock(s.remainingSec)}
                </span>
                <span className="exst-phone-lock">
                  {s.lock === 'locked' ? <Lock size={9} weight="fill" /> : <LockOpen size={9} weight="fill" />}
                </span>
              </div>
              <div className="exst-phone-seg">
                {NET_QUESTIONS.map((qq, n) => (
                  <i key={qq.id} className={[n < s.answered ? 'is-ans' : '', n === s.current ? 'is-cur' : ''].join(' ')} />
                ))}
              </div>
              <div className="exst-phone-q">
                <span>
                  السؤال {s.current + 1} من {Q_TOTAL}
                </span>
                <div className="exst-phone-lines">
                  <i style={{ width: '92%' }} />
                  <i style={{ width: '70%' }} />
                </div>
                {Array.from({ length: nOpts }).map((_, n) => (
                  <i key={n} className={['exst-phone-opt', n === sel ? 'is-on' : ''].join(' ')} />
                ))}
              </div>
              {s.status === 'paused' && <div className="exst-phone-overlay is-gold">متوقف مؤقتاً</div>}
              {s.status === 'offline' && <div className="exst-phone-overlay is-orange">انقطع الاتصال</div>}
            </>
          ) : (
            <div className="exst-phone-idle">
              {s.status === 'submitted' || s.status === 'ended' ? <CheckCircle size={28} weight="fill" className="c-green" /> : s.status === 'absent' ? <Question size={26} weight="bold" /> : <Timer size={26} weight="bold" />}
              <span>{STATUS_META[s.status].label}</span>
            </div>
          )}
        </div>
        <div className="exst-mirror-side">
          <div className="exst-kv">
            <span>حالة القفل</span>
            <b className={s.lock === 'locked' ? 'c-green' : s.lock === 'unlocked' ? 'c-red' : 'ink-3'}>
              {s.lock === 'locked' ? <Lock size={14} weight="fill" /> : <LockOpen size={14} weight="fill" />} {s.lock === 'locked' ? 'مقفل (محاكاة)' : s.lock === 'unlocked' ? 'غير مقفل' : 'غير متاح'}
            </b>
          </div>
          <div className="exst-kv">
            <span>السؤال الحالي</span>
            <b>{running ? `${s.current + 1} — ${q.topic}` : '—'}</b>
          </div>
          <div className="exst-kv">
            <span>التقدم</span>
            <ProgressBar value={s.answered / Q_TOTAL} tone="green" height={6} />
          </div>
          <div className="exst-sync">
            <ArrowsClockwise size={12} weight="bold" /> مزامنة مباشرة
          </div>
        </div>
      </div>
    </motion.section>
  )
}

/* -------------------------------- Actions --------------------------------- */
function Actions({ s }: { s: LiveStudent }) {
  const running = s.status === 'active' || s.status === 'paused' || s.status === 'offline'
  const canMessage = s.status !== 'absent' && s.status !== 'submitted' && s.status !== 'ended'
  return (
    <motion.section {...fadeUp(5)}>
      <ListGroup header="إجراءات المراقب لهذا الطالب" footer={s.isMurad ? 'الإجراءات هنا تنعكس مباشرة على اختبار مراد في هذا الجهاز.' : 'إجراءات محاكاة على طالب افتراضي.'}>
        <ListRow
          icon={Warning}
          tone="gold"
          title="إرسال تنبيه للطالب"
          subtitle={canMessage ? 'يظهر أعلى شاشة الاختبار' : 'غير متاح — الطالب ليس في جلسة نشطة'}
          onPress={
            canMessage
              ? () =>
                  nav.alert({
                    title: `إرسال تنبيه إلى ${s.name}؟`,
                    message: '«يرجى الالتزام بتعليمات الاختبار وإبقاء نظرك على شاشتك.»',
                    actions: [{ label: 'إلغاء', style: 'cancel' }, { label: 'إرسال', style: 'primary', onPress: () => { proctor.warnStudent(s.id); done('أُرسل التنبيه', s.name) } }],
                  })
              : undefined
          }
          chevron={false}
        />
        <ListRow
          icon={PlusCircle}
          tone="green"
          title="تمديد الوقت لهذا الطالب"
          subtitle={running || s.status === 'waiting' ? '10 دقائق إضافية — لعذر يقدّره المراقب' : 'غير متاح لهذه الحالة'}
          onPress={
            running || s.status === 'waiting'
              ? () =>
                  nav.alert({
                    title: 'تمديد 10 دقائق؟',
                    message: `يُضاف الوقت إلى جلسة ${s.name} فقط ويُسجَّل في سجل الإجراءات.`,
                    actions: [{ label: 'إلغاء', style: 'cancel' }, { label: 'تمديد', style: 'primary', onPress: () => { proctor.extendStudent(s.id, 10); done('مُدّد وقت الطالب 10 دقائق', s.name) } }],
                  })
              : undefined
          }
          chevron={false}
        />
        <ListRow
          icon={StopCircle}
          tone="red"
          destructive={running}
          title="إنهاء جلسة هذا الطالب"
          subtitle={running ? 'تُسلَّم إجاباته الحالية تلقائياً ويُلغى القفل' : 'غير متاح — لا توجد جلسة جارية'}
          onPress={
            running
              ? () =>
                  nav.alert({
                    title: `إنهاء جلسة ${s.name}؟`,
                    message: 'تُسلَّم الإجابات الحالية تلقائياً ولا يمكن للطالب العودة إلى الاختبار.',
                    actions: [{ label: 'إلغاء', style: 'cancel' }, { label: 'إنهاء الجلسة', style: 'destructive', onPress: () => { proctor.endStudent(s.id); done('أُنهيت جلسة الطالب', s.name) } }],
                  })
              : undefined
          }
          chevron={false}
        />
      </ListGroup>
      {s.isMurad && (
        <ListGroup>
          <ListRow icon={Flag} tone="blue" title="فتح اختبار مراد" subtitle="العودة إلى شاشة الطالب لرؤية أثر الإجراءات" onPress={() => nav.present('examSession', { id: 'net' })} />
        </ListGroup>
      )}
    </motion.section>
  )
}
