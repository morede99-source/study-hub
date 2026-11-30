import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { CalendarCheck, Clock, User, VideoCamera, Buildings, FilePdf, HandArrowDown, SealCheck, FileText } from '@phosphor-icons/react'
import { useParams } from '@/app/route'
import { nav, setFlag, store, uid, useFlag } from '@/app/store'
import { Badge, Button, Chip, ConceptTag, DemoTag, IconTile, Pressable, SegmentedControl, Toggle } from '@/ui'
import { addDays, fmtDayMonth, fmtTime, fmtWeekday, startOfDay } from '@/lib/time'
import { STUDENT } from '@/data/student'
import { FLAG, deptById, makeRef, type Booking, type LetterRequest } from './data'

const WD_SHORT = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت']

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return Math.abs(h)
}

/** The next n working days (Sun–Thu), starting today. */
function workDays(n = 6): Date[] {
  const out: Date[] = []
  let d = startOfDay(new Date())
  while (out.length < n) {
    if (d.getDay() <= 4) out.push(new Date(d))
    d = addDays(d, 1)
  }
  return out
}

export const fmtBooking = (at: number) => {
  const d = new Date(at)
  return `${fmtWeekday(d)} ${fmtDayMonth(d)} · ${fmtTime(d)}`
}

/* ============================== Booking sheet ============================= */
export function BookingSheet() {
  const { deptId } = useParams<{ deptId: string }>()
  const dept = deptById(deptId)
  const days = useMemo(() => workDays(6), [])
  const [reason, setReason] = useState<string>(dept?.bookingReasons?.[0] ?? 'استفسار عام')
  const [mode, setMode] = useState<'inperson' | 'remote'>('inperson')
  const [dayIdx, setDayIdx] = useState(0)
  const [slot, setSlot] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  if (!dept) return null

  const open = dept.hours.slots[0][0]
  const close = dept.hours.slots[0][1]
  const day = days[dayIdx]
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes()
  const isToday = day.getTime() === startOfDay(new Date()).getTime()
  const slots: { min: number; disabled: boolean }[] = []
  for (let m = open + 30; m <= close - 60; m += 30) {
    const taken = hash(`${dept.id}|${day.toDateString()}|${m}`) % 10 < 3
    slots.push({ min: m, disabled: taken || (isToday && m < nowMin + 45) })
  }
  const free = slots.filter((s) => !s.disabled).length
  const at = slot != null ? new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(slot / 60), slot % 60).getTime() : null

  const confirm = () => {
    if (at == null) return
    setSaving(true)
    window.setTimeout(() => {
      const b: Booking = { id: uid('bk'), deptId: dept.id, at, reason, mode, createdAt: Date.now() }
      const prev: Booking[] = store.get().flags[FLAG.bookings] ?? []
      setFlag(FLAG.bookings, [...prev, b])
      nav.closeSheet()
      nav.toast({ title: 'تم تأكيد موعدك', body: `${dept.short} · ${fmtBooking(at)}`, tone: 'success' })
    }, 650)
  }

  return (
    <div className="svc-sheet">
      <div className="row" style={{ gap: 12 }}>
        <IconTile icon={dept.icon} tone={dept.tone} size={40} />
        <div className="grow">
          <div className="t-headline">{dept.short}</div>
          <div className="t-footnote ink-2">
            {dept.withAdvisor ? (
              <>
                مع مرشدك الأكاديمي: <span className="w6">{STUDENT.advisor}</span>
              </>
            ) : (
              'موعد مع أحد موظفي الإدارة'
            )}
          </div>
        </div>
        <DemoTag label="مواعيد تجريبية" />
      </div>

      <section className="svc-sheet-sec">
        <div className="svc-sheet-label">سبب الموعد</div>
        <div className="row wrap" style={{ gap: 8 }}>
          {(dept.bookingReasons ?? ['استفسار عام']).map((r) => (
            <Chip key={r} selected={r === reason} onPress={() => setReason(r)}>
              {r}
            </Chip>
          ))}
        </div>
      </section>

      <section className="svc-sheet-sec">
        <div className="svc-sheet-label">طريقة اللقاء</div>
        <SegmentedControl
          options={[
            { value: 'inperson', label: <span className="row" style={{ gap: 6, justifyContent: 'center' }}><Buildings size={16} />حضوري</span> },
            { value: 'remote', label: <span className="row" style={{ gap: 6, justifyContent: 'center' }}><VideoCamera size={16} />اتصال مرئي</span> },
          ]}
          value={mode}
          onChange={setMode}
        />
      </section>

      <section className="svc-sheet-sec">
        <div className="svc-sheet-label">اليوم</div>
        <div className="svc-days">
          {days.map((d, i) => {
            const label = i === 0 && d.getTime() === startOfDay(new Date()).getTime() ? 'اليوم' : WD_SHORT[d.getDay()]
            return (
              <Pressable
                key={d.toISOString()}
                feedback="scale"
                className={['svc-day', i === dayIdx ? 'is-active' : ''].join(' ')}
                onPress={() => {
                  setDayIdx(i)
                  setSlot(null)
                }}
                aria-pressed={i === dayIdx}
                aria-label={`${fmtWeekday(d)} ${fmtDayMonth(d)}`}
              >
                <span className="svc-day-wd">{label}</span>
                <span className="svc-day-n num">{d.getDate()}</span>
                <span className="svc-day-m">{fmtDayMonth(d).split(' ').slice(1).join(' ')}</span>
              </Pressable>
            )
          })}
        </div>
      </section>

      <section className="svc-sheet-sec">
        <div className="row between">
          <div className="svc-sheet-label">الوقت</div>
          <span className="t-caption ink-3">{free ? `${free} مواعيد متاحة` : 'لا توجد مواعيد متاحة'}</span>
        </div>
        <motion.div key={dayIdx} className="svc-slots" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
          {slots.map((s) => (
            <Pressable
              key={s.min}
              feedback="scale"
              disabled={s.disabled}
              className={['svc-slot', slot === s.min ? 'is-active' : '', s.disabled ? 'is-off' : ''].join(' ')}
              onPress={() => setSlot(s.min)}
              aria-pressed={slot === s.min}
            >
              <span className="num">{fmtTime(new Date(2000, 0, 1, Math.floor(s.min / 60), s.min % 60))}</span>
            </Pressable>
          ))}
        </motion.div>
      </section>

      <div className="svc-sheet-foot">
        <div className="svc-summary">
          {at ? (
            <>
              <CalendarCheck size={18} weight="duotone" className="c-tint" />
              <span className="t-footnote">
                <span className="w6">{fmtBooking(at)}</span> · {mode === 'remote' ? 'اتصال مرئي' : 'حضوري'}
              </span>
            </>
          ) : (
            <>
              <Clock size={18} className="ink-3" />
              <span className="t-footnote ink-3">اختر الوقت المناسب لإكمال الحجز</span>
            </>
          )}
        </div>
        <Button full size="lg" disabled={at == null} loading={saving} onPress={confirm}>
          تأكيد الحجز
        </Button>
      </div>
    </div>
  )
}

/* ========================= Introduction letter sheet ====================== */
const LETTER_TO = ['لمن يهمه الأمر', 'جهة حكومية', 'جهة عمل أو تدريب', 'سفارة أو جهة خارجية']

export function LetterSheet() {
  const [to, setTo] = useState(LETTER_TO[0])
  const [lang, setLang] = useState<'ar' | 'en'>('ar')
  const [gpa, setGpa] = useState(false)
  const [level, setLevel] = useState(true)
  const [delivery, setDelivery] = useState<'pdf' | 'pickup'>('pdf')
  const [saving, setSaving] = useState(false)
  const previous = useFlag<LetterRequest[]>(FLAG.letters, [])

  const submit = () => {
    setSaving(true)
    window.setTimeout(() => {
      const r: LetterRequest = { id: makeRef('LTR'), to, lang, delivery, createdAt: Date.now() }
      const prev: LetterRequest[] = store.get().flags[FLAG.letters] ?? []
      setFlag(FLAG.letters, [r, ...prev])
      nav.closeSheet()
      nav.toast({ title: 'تم رفع طلب الخطاب', body: `${r.id} · ${delivery === 'pdf' ? 'يصلك ملف PDF عند الاعتماد' : 'تُشعَر عند جاهزيته للاستلام'}`, tone: 'success' })
    }, 700)
  }

  return (
    <div className="svc-sheet">
      <div className="row between">
        <span className="t-footnote ink-2">خطاب يثبت أنك طالب منتظم في الكليات</span>
        <ConceptTag label="خدمة تصورية" />
      </div>

      {previous.length > 0 && (
        <div className="list-group svc-flat">
          {previous.slice(0, 3).map((r) => (
            <div className="list-row" key={r.id}>
              <IconTile icon={FileText} tone="gold" size={30} />
              <div className="list-row-main">
                <div className="list-row-text">
                  <div className="list-row-title">
                    خطاب إلى {r.to} · {r.lang === 'en' ? 'English' : 'العربية'}
                  </div>
                  <div className="list-row-sub">
                    <span className="en num">{r.id}</span> · {r.delivery === 'pdf' ? 'نسخة رقمية' : 'استلام من المكتب'}
                  </div>
                </div>
                <Badge tone="orange">قيد الاعتماد</Badge>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* paper preview */}
      <div className={['svc-letter', lang === 'en' ? 'is-en' : ''].join(' ')} aria-label="معاينة الخطاب">
        <div className="svc-letter-head">
          <SealCheck size={18} weight="duotone" />
          <span>{lang === 'en' ? 'Buraydah Private Colleges' : 'كليات بريدة الأهلية'}</span>
        </div>
        {lang === 'en' ? (
          <div className="svc-letter-body en">
            <div>To: {to === LETTER_TO[0] ? 'To whom it may concern' : to === LETTER_TO[1] ? 'Government entity' : to === LETTER_TO[2] ? 'Employer / training provider' : 'Embassy / external entity'}</div>
            <p>
              This is to certify that <b>{STUDENT.nameEn}</b> (ID {STUDENT.id}) is a regular student in the Computer Engineering program
              {level ? ', level 7' : ''}
              {gpa ? ', with a cumulative GPA shown in the record' : ''}.
            </p>
          </div>
        ) : (
          <div className="svc-letter-body">
            <div>إلى: {to}</div>
            <p>
              تشهد كليات بريدة الأهلية بأن الطالب/ <b>{STUDENT.fullName}</b> ذو الرقم الجامعي <span className="num">{STUDENT.id}</span> طالب منتظم في برنامج هندسة الحاسب
              {level ? ` — ${STUDENT.levelName}` : ''}
              {gpa ? '، مع بيان المعدل التراكمي' : ''}.
            </p>
          </div>
        )}
        <div className="svc-letter-mark">نموذج تصوري</div>
      </div>

      <section className="svc-sheet-sec">
        <div className="svc-sheet-label">موجّه إلى</div>
        <div className="row wrap" style={{ gap: 8 }}>
          {LETTER_TO.map((t) => (
            <Chip key={t} selected={t === to} onPress={() => setTo(t)}>
              {t}
            </Chip>
          ))}
        </div>
      </section>

      <section className="svc-sheet-sec">
        <div className="svc-sheet-label">لغة الخطاب</div>
        <SegmentedControl options={[{ value: 'ar', label: 'العربية' }, { value: 'en', label: 'English' }]} value={lang} onChange={setLang} />
      </section>

      <div className="list-group svc-flat">
        <div className="list-row">
          <IconTile icon={User} tone="blue" size={30} />
          <div className="list-row-main">
            <div className="list-row-text">
              <div className="list-row-title">إظهار المستوى الدراسي</div>
            </div>
            <Toggle checked={level} onChange={setLevel} label="إظهار المستوى الدراسي" />
          </div>
        </div>
        <div className="list-row">
          <IconTile icon={SealCheck} tone="gold" size={30} />
          <div className="list-row-main">
            <div className="list-row-text">
              <div className="list-row-title">إظهار المعدل التراكمي</div>
            </div>
            <Toggle checked={gpa} onChange={setGpa} label="إظهار المعدل التراكمي" />
          </div>
        </div>
      </div>

      <section className="svc-sheet-sec">
        <div className="svc-sheet-label">طريقة الاستلام</div>
        <SegmentedControl
          options={[
            { value: 'pdf', label: <span className="row" style={{ gap: 6, justifyContent: 'center' }}><FilePdf size={16} />نسخة رقمية</span> },
            { value: 'pickup', label: <span className="row" style={{ gap: 6, justifyContent: 'center' }}><HandArrowDown size={16} />استلام من المكتب</span> },
          ]}
          value={delivery}
          onChange={setDelivery}
        />
      </section>

      <div className="svc-sheet-foot">
        <Button full size="lg" loading={saving} onPress={submit}>
          إرسال الطلب
        </Button>
      </div>
    </div>
  )
}
