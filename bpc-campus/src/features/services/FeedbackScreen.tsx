import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Camera, ImageSquare, X, Star, EyeSlash, Tray, CheckCircle, Copy, Snowflake, Lightning, WifiSlash, ProjectorScreen, Desktop, Broom, Chair, Drop, MapPin, ArrowCounterClockwise } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { useParams } from '@/app/route'
import { nav, setFlag, store } from '@/app/store'
import { Button, Card, Chip, ConceptTag, DemoTag, Field, IconTile, Pressable, Screen, SegmentedControl, Toggle } from '@/ui'
import { FloorPlanSVG } from '@/components/FloorPlan'
import { BUILDINGS, buildingByNumber, levelName, roomByCode } from '@/data/campus'
import { SCHEDULE } from '@/data/student'
import { DEPARTMENTS, FLAG, deptById, makeRef, ticketStatus, type FbType, type Ticket } from './data'
import { copyText, useTickets } from './shared'
import { FB_META, ISSUE_CATS, Timeline, issueCatLabel, locationText, ticketSteps } from './Tickets'

const TYPES: FbType[] = ['complaint', 'suggestion', 'rating', 'issue']
const ISSUE_ICON: Record<string, Icon> = { ac: Snowflake, power: Lightning, net: WifiSlash, av: ProjectorScreen, lab: Desktop, clean: Broom, furniture: Chair, water: Drop }
const SUG_AREAS = ['الخدمات الأكاديمية', 'المرافق والمباني', 'الخدمات الإلكترونية', 'الأنشطة الطلابية', 'أخرى']
const RATE_TAGS = ['سرعة الإنجاز', 'تعامل الموظف', 'وضوح الإجراءات', 'وقت الانتظار', 'سهولة الوصول']
const RATE_WORD = ['', 'ضعيف', 'مقبول', 'جيد', 'جيد جداً', 'ممتاز']
const MY_ROOMS = [...new Set(SCHEDULE.map((s) => s.room))].slice(0, 5)

interface Photo {
  url?: string
  demo?: boolean
  name?: string
}

export function FeedbackScreen() {
  const params = useParams<{ type?: FbType; mine?: boolean }>()
  const [type, setType] = useState<FbType>(params.type && TYPES.includes(params.type) ? params.type : 'complaint')
  const tickets = useTickets()
  const active = tickets.filter((t) => ticketStatus(t) !== 'resolved').length
  const [done, setDone] = useState<Ticket | null>(null)

  useEffect(() => {
    if (params.mine) {
      const t = window.setTimeout(() => nav.openSheet('svcTickets', { title: 'بلاغاتي' }), 380)
      return () => window.clearTimeout(t)
    }
  }, [params.mine])

  // form state (kept per screen so switching segments keeps what was typed)
  const [dept, setDept] = useState<string>(params.type === 'rating' ? 'admissions' : '')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [anon, setAnon] = useState(false)
  const [contactPref, setContactPref] = useState<'app' | 'email' | 'call'>('app')
  const [area, setArea] = useState(SUG_AREAS[0])
  const [rating, setRating] = useState(0)
  const [tags, setTags] = useState<string[]>([])
  const [cat, setCat] = useState<string>('')
  const [bNum, setBNum] = useState(2)
  const [level, setLevel] = useState(1)
  const [room, setRoom] = useState<string>('')
  const [urgent, setUrgent] = useState<'normal' | 'urgent'>('normal')
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [sending, setSending] = useState(false)

  const meta = FB_META[type]
  const bodyOk = body.trim().length >= 10
  const valid =
    type === 'complaint' ? !!dept && subject.trim().length >= 3 && bodyOk : type === 'suggestion' ? subject.trim().length >= 3 && bodyOk : type === 'rating' ? !!dept && rating > 0 : !!cat && !!room && body.trim().length >= 5
  const missing =
    type === 'complaint'
      ? !dept
        ? 'اختر الجهة المعنية'
        : subject.trim().length < 3
          ? 'اكتب عنواناً للشكوى'
          : !bodyOk
            ? 'صف المشكلة (10 أحرف على الأقل)'
            : ''
      : type === 'suggestion'
        ? subject.trim().length < 3
          ? 'اكتب عنواناً للاقتراح'
          : !bodyOk
            ? 'اشرح فكرتك (10 أحرف على الأقل)'
            : ''
        : type === 'rating'
          ? !dept
            ? 'اختر الخدمة'
            : rating === 0
              ? 'اختر عدد النجوم'
              : ''
          : !cat
            ? 'اختر نوع العطل'
            : !room
              ? 'حدد مكان العطل'
              : body.trim().length < 5
                ? 'أضف وصفاً قصيراً'
                : ''

  const reset = () => {
    setSubject('')
    setBody('')
    setRating(0)
    setTags([])
    setCat('')
    setRoom('')
    setPhoto(null)
    setAnon(false)
    setDone(null)
  }

  const submit = () => {
    if (!valid) return
    setSending(true)
    window.setTimeout(() => {
      const d = deptById(dept)
      const title =
        type === 'rating'
          ? `تقييم ${d?.short ?? 'خدمة'} — ${RATE_WORD[rating]}`
          : type === 'issue'
            ? `${issueCatLabel(cat)} — ${room.startsWith('common-') ? `مبنى ${bNum} · ${levelName(level)}` : `القاعة ${room}`}`
            : subject.trim()
      const extra = [type === 'suggestion' ? `المجال: ${area}` : '', type === 'rating' && tags.length ? `${rating >= 4 ? 'أعجبني' : 'يحتاج تحسين'}: ${tags.join('، ')}` : '', type === 'issue' && urgent === 'urgent' ? 'الأولوية: عاجل' : '', body.trim()].filter(Boolean).join('\n')
      const t: Ticket = {
        id: makeRef(meta.prefix),
        type,
        title,
        body: extra || undefined,
        deptId: type === 'complaint' || type === 'rating' ? dept || undefined : undefined,
        room: type === 'issue' ? room : undefined,
        category: type === 'issue' ? cat : undefined,
        rating: type === 'rating' ? rating : undefined,
        anonymous: type !== 'issue' ? anon : false,
        photo: !!photo,
        createdAt: Date.now(),
      }
      const prev: Ticket[] = store.get().flags[FLAG.tickets] ?? []
      setFlag(FLAG.tickets, [t, ...prev])
      setSending(false)
      setDone(t)
      nav.toast({ title: meta.done, body: t.id, tone: 'success' })
    }, 900)
  }

  const trailing = (
    <Pressable feedback="dim" className="svc-mine-btn" onPress={() => nav.openSheet('svcTickets', { title: 'بلاغاتي' })} aria-label={`بلاغاتي، ${active} قيد المتابعة`}>
      <Tray size={20} weight="regular" />
      <span>بلاغاتي</span>
      {active > 0 && <span className="svc-mine-count num">{active}</span>}
    </Pressable>
  )

  if (done) return <SuccessView t={done} onAgain={reset} trailing={trailing} />

  return (
    <Screen
      title="الشكاوى والمقترحات"
      trailing={trailing}
      footer={
        <div className="svc-stack" style={{ gap: 6 }}>
          <Button full size="lg" disabled={!valid} loading={sending} onPress={submit} icon={meta.icon}>
            {meta.submit}
          </Button>
          <div className="t-caption ink-3" style={{ textAlign: 'center', minHeight: 17 }}>
            {missing || (anon && type !== 'issue' ? 'سيُرسل دون إظهار اسمك' : 'ستصلك التحديثات في «بلاغاتي»')}
          </div>
        </div>
      }
    >
      <SegmentedControl
        options={TYPES.map((t) => ({ value: t, label: FB_META[t].label }))}
        value={type}
        onChange={(v) => {
          setType(v)
          if (v === 'rating' && !dept) setDept('admissions')
        }}
      />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={type} className="svc-stack" style={{ gap: 18 }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18 }}>
          <div className="svc-fb-intro">
            <IconTile icon={meta.icon} tone={meta.tone} size={40} />
            <div className="t-footnote ink-2 grow">{meta.intro}</div>
          </div>

          {/* ----------------------------- complaint ---------------------------- */}
          {type === 'complaint' && (
            <Card className="svc-form svc-stack" style={{ gap: 14 }}>
              <DeptSelect value={dept} onChange={setDept} label="الجهة المعنية" />
              <Field label="عنوان الشكوى">
                <input className="input" value={subject} maxLength={80} onChange={(e) => setSubject(e.target.value)} placeholder="مثال: تأخر الرد على طلب تعديل الجدول" />
              </Field>
              <Field label="التفاصيل" hint={<Counter n={body.length} />}>
                <textarea className="textarea" value={body} maxLength={600} onChange={(e) => setBody(e.target.value)} placeholder="ماذا حدث؟ ومتى؟ وما الذي تتوقعه لحل المشكلة؟" />
              </Field>
              <PhotoPicker value={photo} onChange={setPhoto} />
            </Card>
          )}

          {/* ----------------------------- suggestion --------------------------- */}
          {type === 'suggestion' && (
            <Card className="svc-form svc-stack" style={{ gap: 14 }}>
              <div className="field">
                <span className="field-label">المجال</span>
                <div className="row wrap" style={{ gap: 8 }}>
                  {SUG_AREAS.map((a) => (
                    <Chip key={a} selected={a === area} onPress={() => setArea(a)}>
                      {a}
                    </Chip>
                  ))}
                </div>
              </div>
              <Field label="عنوان الاقتراح">
                <input className="input" value={subject} maxLength={80} onChange={(e) => setSubject(e.target.value)} placeholder="مثال: مواقف مظللة قرب مبنى الهندسة" />
              </Field>
              <Field label="فكرتك" hint={<Counter n={body.length} />}>
                <textarea className="textarea" value={body} maxLength={600} onChange={(e) => setBody(e.target.value)} placeholder="اشرح الفكرة وكيف ستفيد الطلاب." />
              </Field>
              <PhotoPicker value={photo} onChange={setPhoto} />
            </Card>
          )}

          {/* ------------------------------- rating ----------------------------- */}
          {type === 'rating' && (
            <Card className="svc-form svc-stack" style={{ gap: 16 }}>
              <DeptSelect value={dept} onChange={setDept} label="الخدمة التي تقيّمها" />
              <div className="svc-stars-wrap">
                <div className="svc-stars" role="radiogroup" aria-label="التقييم">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <motion.button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={rating === n}
                      aria-label={`${n} من 5`}
                      className={['svc-star', n <= rating ? 'is-on' : ''].join(' ')}
                      whileTap={{ scale: 0.85 }}
                      animate={n <= rating ? { scale: [1, 1.18, 1] } : { scale: 1 }}
                      transition={{ duration: 0.25, delay: n <= rating ? (n - 1) * 0.03 : 0 }}
                      onClick={() => {
                        setRating(n)
                        setTags([])
                      }}
                    >
                      <Star size={38} weight={n <= rating ? 'fill' : 'regular'} />
                    </motion.button>
                  ))}
                </div>
                <div className="t-subhead w6" style={{ minHeight: 22, color: rating ? 'var(--gold)' : 'var(--ink-3)' }}>
                  {rating ? RATE_WORD[rating] : 'اضغط على النجوم للتقييم'}
                </div>
              </div>
              {rating > 0 && (
                <motion.div className="field" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                  <span className="field-label">{rating >= 4 ? 'ما الذي أعجبك؟' : 'ما الذي يحتاج إلى تحسين؟'}</span>
                  <div className="row wrap" style={{ gap: 8 }}>
                    {RATE_TAGS.map((t) => (
                      <Chip key={t} selected={tags.includes(t)} onPress={() => setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]))}>
                        {t}
                      </Chip>
                    ))}
                  </div>
                </motion.div>
              )}
              <Field label="تعليق (اختياري)">
                <textarea className="textarea" style={{ minHeight: 84 }} value={body} maxLength={400} onChange={(e) => setBody(e.target.value)} placeholder="أخبرنا بالمزيد عن تجربتك" />
              </Field>
            </Card>
          )}

          {/* ------------------------------- issue ------------------------------ */}
          {type === 'issue' && (
            <>
              <Card className="svc-form svc-stack" style={{ gap: 12 }}>
                <span className="field-label">نوع العطل</span>
                <div className="svc-cats">
                  {ISSUE_CATS.map((c) => {
                    const I = ISSUE_ICON[c.id]
                    return (
                      <Pressable key={c.id} feedback="scale" className={['svc-cat', cat === c.id ? 'is-active' : ''].join(' ')} onPress={() => setCat(c.id)} aria-pressed={cat === c.id}>
                        <I size={22} weight={cat === c.id ? 'fill' : 'duotone'} />
                        <span>{c.label}</span>
                      </Pressable>
                    )
                  })}
                </div>
              </Card>
              <LocationPicker bNum={bNum} setBNum={setBNum} level={level} setLevel={setLevel} room={room} setRoom={setRoom} />
              <Card className="svc-form svc-stack" style={{ gap: 14 }}>
                <Field label="وصف العطل" hint={<Counter n={body.length} />}>
                  <textarea className="textarea" style={{ minHeight: 90 }} value={body} maxLength={400} onChange={(e) => setBody(e.target.value)} placeholder="مثال: التكييف لا يعمل والقاعة حارة جداً" />
                </Field>
                <div className="field">
                  <span className="field-label">الأولوية</span>
                  <SegmentedControl
                    size="sm"
                    options={[
                      { value: 'normal', label: 'عادي' },
                      { value: 'urgent', label: 'عاجل — يعطل الدراسة' },
                    ]}
                    value={urgent}
                    onChange={setUrgent}
                  />
                </div>
                <PhotoPicker value={photo} onChange={setPhoto} />
              </Card>
            </>
          )}

          {/* anonymity / contact */}
          {type !== 'issue' && (
            <div className="list-group">
              <div className="list-row">
                <IconTile icon={EyeSlash} tone="slate" size={30} />
                <div className="list-row-main">
                  <div className="list-row-text">
                    <div className="list-row-title">إرسال دون إظهار اسمي</div>
                    <div className="list-row-sub">{anon ? 'لن يظهر اسمك أو رقمك الجامعي للجهة المعنية' : 'يظهر اسمك للجهة المعنية لتسهيل المتابعة'}</div>
                  </div>
                  <Toggle checked={anon} onChange={setAnon} label="إرسال دون إظهار اسمي" />
                </div>
              </div>
              {type === 'complaint' && !anon && (
                <div className="list-row" style={{ display: 'block' }}>
                  <div className="list-row-title" style={{ marginBottom: 8 }}>
                    طريقة التواصل معك
                  </div>
                  <SegmentedControl
                    size="sm"
                    options={[
                      { value: 'app', label: 'التطبيق' },
                      { value: 'email', label: 'البريد الجامعي' },
                      { value: 'call', label: 'اتصال' },
                    ]}
                    value={contactPref}
                    onChange={setContactPref}
                  />
                </div>
              )}
            </div>
          )}

          <div className="svc-legend">
            <div className="row wrap" style={{ gap: 6 }}>
              <ConceptTag label="خدمة تصورية" />
              <span>لم تنشر الكليات قناة رسمية للشكاوى؛ هذه محاكاة لمسار مقترح يُحال إلى الجهة المختصة ومركز الجودة.</span>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </Screen>
  )
}

/* ------------------------------- Success view ------------------------------ */
function SuccessView({ t, onAgain, trailing }: { t: Ticket; onAgain: () => void; trailing: React.ReactNode }) {
  const meta = FB_META[t.type]
  return (
    <Screen
      title={meta.done}
      compact
      trailing={trailing}
      footer={
        <div className="row" style={{ gap: 10 }}>
          <Button variant="gray" size="lg" icon={ArrowCounterClockwise} onPress={onAgain} className="grow">
            إرسال آخر
          </Button>
          <Button size="lg" onPress={() => nav.pop()} className="grow">
            تم
          </Button>
        </div>
      }
    >
      <div className="svc-done" style={{ paddingTop: 12 }}>
        <motion.span className="svc-done-icon is-lg" initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 16 }}>
          <CheckCircle size={58} weight="fill" />
        </motion.span>
        <h1 className="t-title2" style={{ fontFamily: 'var(--font-display)' }}>
          {meta.done}
        </h1>
        <div className="t-subhead ink-2" style={{ maxWidth: 300 }}>
          {t.type === 'rating' ? 'يصل تقييمك إلى مركز الجودة والتطوير والجهة المقيَّمة.' : `احتفظ بالرقم المرجعي لمتابعة ${meta.noun}. ستصلك التحديثات في «بلاغاتي».`}
        </div>
        <button type="button" className="svc-ref svc-ref-lg" onClick={() => copyText(t.id, 'تم نسخ الرقم المرجعي')} aria-label="نسخ الرقم المرجعي">
          <span className="t-footnote ink-3">الرقم المرجعي</span>
          <span className="en num w7">{t.id}</span>
          <Copy size={18} weight="bold" />
        </button>
      </div>

      <section>
        <div className="list-header row between">
          <span>حالة {meta.noun}</span>
          <DemoTag label="مسار تجريبي" />
        </div>
        <div className="svc-panel">
          <Timeline steps={ticketSteps(t)} />
        </div>
      </section>

      <Card>
        <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
          <IconTile icon={meta.icon} tone={meta.tone} size={36} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="t-subhead w6">{t.title}</div>
            {t.room && (
              <div className="t-footnote ink-2 row" style={{ gap: 4, marginTop: 2 }}>
                <MapPin size={14} weight="fill" /> {locationText(t.room)}
              </div>
            )}
            {t.body && (
              <div className="t-footnote ink-2" style={{ marginTop: 4, whiteSpace: 'pre-wrap' }}>
                {t.body}
              </div>
            )}
            <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
              {t.anonymous && <span className="svc-unit">دون إظهار الاسم</span>}
              {t.photo && <span className="svc-unit">صورة مرفقة</span>}
              {t.deptId && <span className="svc-unit">{deptById(t.deptId)?.short}</span>}
            </div>
          </div>
        </div>
      </Card>

      <Button variant="tinted" full icon={Tray} onPress={() => nav.openSheet('svcTickets', { title: 'بلاغاتي', open: t.id })}>
        عرض في «بلاغاتي»
      </Button>
    </Screen>
  )
}

/* --------------------------------- Pieces --------------------------------- */
function Counter({ n, max = 600 }: { n: number; max?: number }) {
  return (
    <span className="row between">
      <span />
      <span className="num">
        {n}/{max}
      </span>
    </span>
  )
}

function DeptSelect({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <Field label={label}>
      <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="" disabled>
          اختر الجهة
        </option>
        {DEPARTMENTS.filter((d) => d.id !== 'complaints').map((d) => (
          <option key={d.id} value={d.id}>
            {d.short}
          </option>
        ))}
        <option value="other">جهة أخرى</option>
      </select>
    </Field>
  )
}

function PhotoPicker({ value, onChange }: { value: Photo | null; onChange: (p: Photo | null) => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const urlRef = useRef<string | undefined>(undefined)
  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    },
    [],
  )
  const set = (p: Photo | null) => {
    if (urlRef.current && urlRef.current !== p?.url) URL.revokeObjectURL(urlRef.current)
    urlRef.current = p?.url
    onChange(p)
  }
  return (
    <div className="field">
      <span className="field-label">صورة (اختياري)</span>
      {value ? (
        <div className="svc-photo">
          {value.url ? <img src={value.url} alt="الصورة المرفقة" /> : <span className="svc-photo-demo"><ImageSquare size={28} weight="duotone" /></span>}
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="t-subhead w6 ellipsis">{value.demo ? 'صورة توضيحية' : value.name ?? 'صورة مرفقة'}</div>
            <div className="t-caption ink-3">{value.demo ? 'للعرض فقط — لا تُرفع' : 'تبقى على جهازك في هذا النموذج'}</div>
          </div>
          <button type="button" className="svc-round" aria-label="إزالة الصورة" onClick={() => set(null)}>
            <X size={16} weight="bold" />
          </button>
        </div>
      ) : (
        <div className="svc-photo-pick">
          <label className="svc-drop">
            <Camera size={24} weight="duotone" />
            <span className="t-subhead w6">التقاط أو إرفاق صورة</span>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) set({ url: URL.createObjectURL(f), name: f.name })
                e.target.value = ''
              }}
            />
          </label>
          <Pressable feedback="dim" className="link-btn t-footnote" onPress={() => set({ demo: true })}>
            استخدام صورة توضيحية
          </Pressable>
        </div>
      )}
    </div>
  )
}

function LocationPicker({ bNum, setBNum, level, setLevel, room, setRoom }: { bNum: number; setBNum: (n: number) => void; level: number; setLevel: (n: number) => void; room: string; setRoom: (r: string) => void }) {
  const b = buildingByNumber(bNum)!
  const floor = b.floors.find((f) => f.level === level) ?? b.floors[0]
  const pick = (code: string) => {
    const r = roomByCode(code)
    if (!r) return
    setBNum(r.building)
    setLevel(r.level)
    setRoom(r.code)
  }
  const common = `common-${bNum}-${level}`
  const highlight = room && !room.startsWith('common-') ? room : undefined
  const loc = useMemo(() => locationText(room), [room])
  return (
    <Card className="svc-form svc-stack" style={{ gap: 12 }}>
      <div className="row between">
        <span className="field-label">مكان العطل</span>
        <ConceptTag label="مخطط تصوري" />
      </div>
      <div className="svc-myrooms">
        <span className="t-caption ink-3 nowrap">قاعاتي:</span>
        {MY_ROOMS.map((c) => (
          <Chip key={c} selected={room === c} onPress={() => pick(c)}>
            <span className="num">{c}</span>
          </Chip>
        ))}
      </div>
      <div className="grid-2">
        <select
          className="select"
          aria-label="المبنى"
          value={bNum}
          onChange={(e) => {
            setBNum(Number(e.target.value))
            setLevel(0)
            setRoom('')
          }}
        >
          {BUILDINGS.map((x) => (
            <option key={x.id} value={x.number}>
              مبنى {x.number} · {x.short.replace(/^مبنى\s+/, '')}
            </option>
          ))}
        </select>
        <select
          className="select"
          aria-label="الدور"
          value={floor.level}
          onChange={(e) => {
            setLevel(Number(e.target.value))
            setRoom('')
          }}
        >
          {b.floors.map((f) => (
            <option key={f.level} value={f.level}>
              {f.name}
            </option>
          ))}
        </select>
      </div>
      <div className="svc-plan-pick">
        <FloorPlanSVG building={bNum} level={floor.level} highlight={highlight} compact onRoomPress={(r) => setRoom(r.code)} />
      </div>
      <div className="row between" style={{ gap: 8 }}>
        <div className={['t-footnote', room ? 'w6' : 'ink-3'].join(' ')} style={{ minWidth: 0 }}>
          {room ? (
            <span className="row" style={{ gap: 4 }}>
              <MapPin size={15} weight="fill" className="c-gold" />
              <span>{loc}</span>
            </span>
          ) : (
            'اضغط على القاعة في المخطط أو اختر من قاعاتك'
          )}
        </div>
        <Chip selected={room === common} onPress={() => setRoom(common)}>
          ممر / منطقة عامة
        </Chip>
      </div>
    </Card>
  )
}
