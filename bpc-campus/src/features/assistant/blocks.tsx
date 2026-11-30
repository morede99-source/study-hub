import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import type { Icon } from '@phosphor-icons/react'
import {
  ArrowBendUpLeft,
  ArrowBendUpRight,
  ArrowUp,
  BookOpen,
  Briefcase,
  Buildings,
  CalendarBlank,
  Car,
  CaretDown,
  CaretLeft,
  ChartPieSlice,
  ChatCircleDots,
  Clock,
  Coffee,
  Compass,
  Desktop,
  Door,
  Elevator,
  EnvelopeSimple,
  Exam,
  FirstAid,
  Flag,
  Globe,
  GraduationCap,
  HandWaving,
  Headset,
  IdentificationCard,
  Info,
  Lifebuoy,
  ListBullets,
  MagnifyingGlass,
  MapPin,
  MapTrifold,
  Megaphone,
  Mosque,
  NavigationArrow,
  Package,
  Phone,
  PersonSimpleWalk,
  Question,
  Receipt,
  SealCheck,
  Sparkle,
  SquaresFour,
  Stairs,
  Student,
  Ticket,
  Toilet,
  UsersThree,
  Wallet,
  Warning,
  WhatsappLogo,
} from '@phosphor-icons/react'
import { nav } from '@/app/store'
import { ConceptTag, DemoTag, IconTile, Notice, OfficialTag, Pass, Pressable, Ring, useNow, Badge } from '@/ui'
import { CampusMapSVG } from '@/components/CampusMap'
import { FloorPlanSVG } from '@/components/FloorPlan'
import { classesOn, examById, sessionTimes, studyDay } from '@/data/student'
import { fmtClock, fmtDayMonth, fmtRelative, fmtSAR, fmtTime, startOfDay } from '@/lib/time'
import { chat } from './chat'
import type { Block, IconKey, Prov, Target, Tone } from './types'

/* --------------------------------- Icons ---------------------------------- */
export const ICONS: Record<IconKey, Icon> = {
  pin: MapPin,
  nav: NavigationArrow,
  map: MapTrifold,
  plan: SquaresFour,
  building: Buildings,
  door: Door,
  stairs: Stairs,
  elevator: Elevator,
  walk: PersonSimpleWalk,
  'turn-right': ArrowBendUpRight,
  'turn-left': ArrowBendUpLeft,
  straight: ArrowUp,
  phone: Phone,
  mail: EnvelopeSimple,
  whatsapp: WhatsappLogo,
  web: Globe,
  clock: Clock,
  calendar: CalendarBlank,
  exam: Exam,
  cap: GraduationCap,
  wallet: Wallet,
  receipt: Receipt,
  book: BookOpen,
  coffee: Coffee,
  aid: FirstAid,
  mosque: Mosque,
  car: Car,
  wc: Toilet,
  question: Question,
  info: Info,
  id: IdentificationCard,
  chat: ChatCircleDots,
  users: UsersThree,
  headset: Headset,
  laptop: Desktop,
  compass: Compass,
  list: ListBullets,
  ticket: Ticket,
  briefcase: Briefcase,
  megaphone: Megaphone,
  package: Package,
  student: Student,
  seal: SealCheck,
  chart: ChartPieSlice,
  sparkle: Sparkle,
  search: MagnifyingGlass,
  warning: Warning,
  hand: HandWaving,
  lifebuoy: Lifebuoy,
  flag: Flag,
}

/* ------------------------------ Target runner ----------------------------- */
export function run(to: Target) {
  switch (to.t) {
    case 'go':
      return nav.go(to.tab, to.screen, to.params)
    case 'push':
      return nav.push(to.screen, to.params)
    case 'present':
      return nav.present(to.screen, to.params)
    case 'ask':
      return chat.send(to.text)
    case 'sheet':
      return nav.openSheet(to.screen, to.params)
    case 'toast':
      return nav.toast({ title: to.title, body: to.body, tone: to.tone ?? 'info' })
  }
}

export function ProvTag({ kind, compact }: { kind: Prov['kind']; compact?: boolean }) {
  if (kind === 'official') return <OfficialTag source="bpc.edu.sa" compact={compact} />
  if (kind === 'demo') return <DemoTag label={compact ? 'تجريبي' : 'بيانات تجريبية'} />
  return <ConceptTag label={compact ? 'تصوري' : 'مخطط تصوري'} />
}

/* --------------------------------- Visuals -------------------------------- */
function PlanVisual({ b }: { b: Extract<Block, { k: 'plan' }> }) {
  return (
    <Pressable feedback="none" className="as-visual as-visual-plan" onPress={() => nav.go('map', 'floorPlan', { building: b.building, level: b.level, highlight: b.highlight })} aria-label={`فتح ${b.caption}`}>
      <FloorPlanSVG building={b.building} level={b.level} highlight={b.highlight} selected={b.selected} route={b.route} compact />
      <div className="as-visual-cap">
        <ConceptTag />
        <span className="ellipsis">{b.caption}</span>
      </div>
    </Pressable>
  )
}

const MAP_W = 560 // CampusMapSVG viewBox width  (-20 … 540)
const MAP_H = 830 // CampusMapSVG viewBox height (-30 … 800)

function MapVisual({ b }: { b: Extract<Block, { k: 'map' }> }) {
  const ref = useRef<HTMLButtonElement>(null)
  const [w, setW] = useState(330)
  const H = 188
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth || 330))
    ro.observe(el)
    setW(el.clientWidth || 330)
    return () => ro.disconnect()
  }, [])
  const f = b.focus
  const s = Math.max(0.42, Math.min(1.35, Math.min(w / f.w, H / f.h)))
  const mw = s * MAP_W
  const mh = s * MAP_H
  let left = w / 2 - s * (f.x + f.w / 2 + 20)
  let top = H / 2 - s * (f.y + f.h / 2 + 30)
  left = Math.min(0, Math.max(w - mw, left))
  top = Math.min(0, Math.max(H - mh, top))
  const target = () => (b.selected ? nav.go('map', 'building', { id: b.selected }) : nav.go('map', 'map'))
  return (
    <Pressable ref={ref} feedback="none" className="as-visual as-visual-map" style={{ height: H }} onPress={target} aria-label={`فتح الخريطة — ${b.caption}`}>
      <div className="as-map-canvas" style={{ width: mw, height: mh, left, top }}>
        <CampusMapSVG selected={b.selected} dim={!!b.selected} route={b.route} youAreHere={b.youAreHere} pins={b.pins} labels="full" />
      </div>
      <div className="as-visual-cap">
        <ConceptTag />
        <span className="ellipsis">{b.caption}</span>
      </div>
    </Pressable>
  )
}

/* ---------------------------------- Facts --------------------------------- */
function Facts({ b }: { b: Extract<Block, { k: 'facts' }> }) {
  return (
    <div className="as-facts" style={{ gridTemplateColumns: `repeat(${b.items.length}, minmax(0, 1fr))` }}>
      {b.items.map((it, i) => (
        <div className="as-fact" key={i}>
          <div className="as-fact-label">{it.label}</div>
          <div className="as-fact-value num">{it.value}</div>
          {it.sub && <div className="as-fact-sub">{it.sub}</div>}
        </div>
      ))}
    </div>
  )
}

/* ---------------------------------- Steps --------------------------------- */
function Steps({ b }: { b: Extract<Block, { k: 'steps' }> }) {
  return (
    <div className="as-sec">
      <div className="as-sec-head">
        <span>خطوات الوصول</span>
        {b.meta && <span className="as-meta num">{b.meta}</span>}
      </div>
      <ol className="as-steps">
        {b.items.map((s, i) => {
          const I = ICONS[s.icon] ?? MapPin
          const last = i === b.items.length - 1
          return (
            <li key={i} className={last ? 'is-last' : ''}>
              <span className="as-step-dot">
                <I size={15} weight={last ? 'fill' : 'bold'} />
              </span>
              <span className="as-step-text">{s.text}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/* ---------------------------------- Rows ---------------------------------- */
function SecHead({ title, prov }: { title?: string; prov?: Prov['kind'] }) {
  if (!title && !prov) return null
  return (
    <div className="as-sec-head">
      <span className="grow">{title}</span>
      {prov && <ProvTag kind={prov} compact />}
    </div>
  )
}

function Rows({ b }: { b: Extract<Block, { k: 'rows' }> }) {
  return (
    <div className="as-sec as-sec-flush">
      <div className="as-sec-pad">
        <SecHead title={b.title} prov={b.prov} />
      </div>
      <div className="as-rows">
        {b.items.map((r, i) => {
          const I = ICONS[r.icon] ?? MapPin
          const body = (
            <>
              <IconTile icon={I} tone={(r.tone ?? 'blue') as Tone} size={30} />
              <div className="as-row-main">
                <div className="as-row-title">
                  <span>{r.title}</span>
                  {r.en && <span className="as-row-en en">{r.en}</span>}
                </div>
                {r.sub && <div className="as-row-sub">{r.sub}</div>}
              </div>
              {r.badge && <Badge tone={r.badge.tone}>{r.badge.text}</Badge>}
              {r.value && <span className="as-row-value num">{r.value}</span>}
              {r.to && <CaretLeft size={14} weight="bold" className="as-row-chev" />}
            </>
          )
          return r.to ? (
            <Pressable key={i} feedback="none" className="as-row is-pressable" onPress={() => run(r.to!)}>
              {body}
            </Pressable>
          ) : (
            <div key={i} className="as-row">
              {body}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* -------------------------------- Contacts -------------------------------- */
const CONTACT_META = {
  phone: { icon: Phone, tone: 'green' as Tone, verb: 'اتصال' },
  whatsapp: { icon: WhatsappLogo, tone: 'green' as Tone, verb: 'محادثة واتساب' },
  email: { icon: EnvelopeSimple, tone: 'blue' as Tone, verb: 'رسالة بريد' },
  web: { icon: Globe, tone: 'indigo' as Tone, verb: 'فتح الرابط' },
}
function Contacts({ b }: { b: Extract<Block, { k: 'contacts' }> }) {
  return (
    <div className="as-sec as-sec-flush">
      <div className="as-sec-pad">
        <SecHead title={b.title ?? 'قنوات التواصل'} prov="official" />
      </div>
      <div className="as-rows">
        {b.items.map((c, i) => {
          const m = CONTACT_META[c.kind]
          return (
            <Pressable
              key={i}
              feedback="none"
              className="as-row is-pressable"
              onPress={() => nav.toast({ title: `${m.verb} — محاكاة`, body: `في التطبيق الفعلي: ${c.value}`, tone: 'info' })}
              aria-label={`${c.label}: ${c.value}`}
            >
              <IconTile icon={m.icon} tone={m.tone} size={30} solid />
              <div className="as-row-main">
                <div className="as-row-sub">{c.label}</div>
                <div className="as-row-title as-contact-value">
                  <span className="en">{c.value}</span>
                </div>
              </div>
            </Pressable>
          )
        })}
      </div>
    </div>
  )
}

/* -------------------------------- Progress -------------------------------- */
function Progress({ b }: { b: Extract<Block, { k: 'progress' }> }) {
  const pc = (n: number) => `${(n / b.total) * 100}%`
  return (
    <div className="as-sec">
      <div className="row" style={{ gap: 16, alignItems: 'center' }}>
        <Ring value={b.percent} size={84} stroke={9}>
          <div>
            <div className="t-headline w7 num" style={{ lineHeight: 1 }}>{Math.round(b.percent * 100)}%</div>
            <div className="t-caption2 ink-3">منجز</div>
          </div>
        </Ring>
        <div className="grow col" style={{ gap: 10 }}>
          <div className="as-stack-bar" aria-hidden>
            <span style={{ width: pc(b.completed), background: 'var(--gold-bright)' }} />
            <span style={{ width: pc(b.inProgress), background: 'var(--tint)' }} />
          </div>
          <div className="as-legend">
            <span><i style={{ background: 'var(--gold-bright)' }} />مكتملة <b className="num">{b.completed}</b></span>
            <span><i style={{ background: 'var(--tint)' }} />هذا الفصل <b className="num">{b.inProgress}</b></span>
            <span><i style={{ background: 'var(--fill-3)' }} />متبقية <b className="num">{b.remaining - b.inProgress}</b></span>
          </div>
        </div>
      </div>
      <div className="as-plan-total">
        <span className="ink-3">إجمالي الخطة الرسمية</span>
        <span className="row" style={{ gap: 6 }}>
          <b className="num">{b.total} ساعة</b>
          <OfficialTag compact />
        </span>
      </div>
    </div>
  )
}

/* ---------------------------------- Fees ---------------------------------- */
function Fees({ b }: { b: Extract<Block, { k: 'fees' }> }) {
  return (
    <div className="as-sec">
      <SecHead title={`رسوم ${b.program} — للفصل الدراسي`} prov="official" />
      <div className="as-fee-row">
        <span>الرسوم الفصلية</span>
        <span className="num">{fmtSAR(b.semester)}</span>
      </div>
      <div className="as-fee-row c-green">
        <span>
          المنحة الجزئية <span className="as-fee-pct num">{b.pct}</span>
        </span>
        <span className="num">−{fmtSAR(b.grant)}</span>
      </div>
      <div className="as-fee-total">
        <span>المستحق بعد المنحة</span>
        <span className="num">{fmtSAR(b.after)}</span>
      </div>
      <div className="t-caption ink-3">منها {fmtSAR(b.atRegistration)} تُدفع عند التسجيل وتُحتسب من الرسوم.</div>
    </div>
  )
}

/* ---------------------------------- Rules --------------------------------- */
function Rules({ b }: { b: Extract<Block, { k: 'rules' }> }) {
  const [open, setOpen] = useState(!b.fold && b.items.length <= 4)
  const items = open ? b.items : b.fold ? [] : b.items.slice(0, 3)
  return (
    <div className={['as-sec', b.fold && !open ? 'as-sec-folded' : ''].join(' ')}>
      <SecHead title={b.title} prov={b.prov} />
      {b.items.length === 1 ? (
        <p className="as-rule-single">{b.items[0]}</p>
      ) : (
        items.length > 0 && <ol className="as-rules">
          {items.map((t, i) => (
            <li key={i}>
              <span className="as-rule-n num">{i + 1}</span>
              <span>{t}</span>
            </li>
          ))}
        </ol>
      )}
      {!open && (
        <Pressable feedback="dim" className="as-more" onPress={() => setOpen(true)} aria-expanded={false}>
          {b.fold ? `عرض البنود (${b.items.length})` : `عرض كل البنود (${b.items.length})`}
          <CaretDown size={13} weight="bold" />
        </Pressable>
      )}
    </div>
  )
}

/* ------------------------- Official citation / quote ---------------------- */
function Quote({ b }: { b: Extract<Block, { k: 'quote' }> }) {
  return (
    <div className="as-sec">
      <SecHead title={b.text ? 'من المصدر الرسمي' : 'المرجع'} prov="official" />
      {b.text && <blockquote className="as-quote">{b.text}</blockquote>}
      <div className="as-cite">
        <SealCheck size={15} weight="fill" />
        <span>
          {b.ref && <b>{b.ref}</b>}
          {b.ref && ' · '}
          {b.doc}
        </span>
      </div>
    </div>
  )
}

/* ---------------------------------- Table --------------------------------- */
function Table({ b }: { b: Extract<Block, { k: 'table' }> }) {
  const cols = b.cols ?? `1.4fr repeat(${b.head.length - 1}, minmax(0, 1fr))`
  return (
    <div className="as-sec">
      <SecHead prov={b.prov} title={b.title ?? 'الجدول'} />
      <div className="as-table" role="table">
        <div className="as-tr as-th" role="row" style={{ gridTemplateColumns: cols }}>
          {b.head.map((h) => (
            <span key={h} role="columnheader">
              {h}
            </span>
          ))}
        </div>
        {b.rows.map((r, i) => (
          <div className="as-tr" role="row" key={i} style={{ gridTemplateColumns: cols }}>
            {r.map((c, j) => (
              <span key={j} role="cell" className={j > 0 ? 'num' : undefined}>
                {/* «أ+ · A+» — isolate each part so mixed Arabic/Latin symbols keep their order */}
                {c.split(' · ').map((part, k, all) => (
                  <span key={k}>
                    <bdi>{part}</bdi>
                    {k < all.length - 1 && ' · '}
                  </span>
                ))}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------- Exam ticket ------------------------------ */
function ExamTicket({ b }: { b: Extract<Block, { k: 'exam' }> }) {
  const e = examById(b.id)
  const now = useNow(1000)
  if (!e) return null
  const secs = Math.max(0, Math.round((e.start.getTime() - now.getTime()) / 1000))
  const today = startOfDay(e.start).getTime() === startOfDay(now).getTime()
  return (
    <div className="as-sec">
      <Pass tone="night" arc={false} className="as-ticket" onPress={() => nav.go('exams', 'examDetail', { id: e.id })}>
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <div className="grow">
            <div className="t-caption2 muted">{e.type}</div>
            <div className="t-headline w7" style={{ marginTop: 2 }}>{e.title}</div>
            <div className="t-caption muted">
              <span className="en">{e.code} · {e.titleEn}</span>
            </div>
          </div>
          <span className="as-ticket-mode">{e.mode === 'digital' ? 'رقمي' : 'ورقي'}</span>
        </div>
        <div className="as-ticket-grid">
          <div>
            <span className="muted">الموعد</span>
            <b className="num">{today ? 'اليوم' : fmtDayMonth(e.start)} · {fmtTime(e.start)}</b>
          </div>
          <div>
            <span className="muted">القاعة</span>
            <b className="num">{e.room}</b>
          </div>
          <div>
            <span className="muted">المقعد</span>
            <b className="num">{e.seat}</b>
          </div>
        </div>
        {b.countdown && secs > 0 && (
          <div className="as-ticket-count">
            <span className="muted">يبدأ بعد</span>
            <b className="num ltr">{fmtClock(secs)}</b>
          </div>
        )}
        {!b.countdown && <div className="as-ticket-count"><span className="muted">{fmtRelative(e.start, now)}</span><b className="num">{e.durationMin} دقيقة</b></div>}
      </Pass>
    </div>
  )
}

/* -------------------------------- Schedule -------------------------------- */
function Schedule({ b }: { b: Extract<Block, { k: 'schedule' }> }) {
  const now = useNow(30000)
  const date = b.isToday ? studyDay(now).date : startOfDay(now)
  const classes = classesOn(b.weekday)
  const nextIdx = b.isToday ? classes.findIndex((c) => sessionTimes(c, date).end > now) : -1
  return (
    <div className="as-sec as-sec-flush">
      <div className="as-sec-pad">
        <SecHead title={b.dateLabel} prov="demo" />
      </div>
      <div className="as-rows">
        {classes.map((c, i) => {
          const t = sessionTimes(c, date)
          const live = b.isToday && t.start <= now && t.end > now
          const past = b.isToday && t.end <= now
          const isNext = i === nextIdx && !live
          return (
            <Pressable key={c.id} feedback="none" className={['as-row as-class is-pressable', past ? 'is-past' : ''].join(' ')} onPress={() => nav.go('map', 'room', { code: c.room })}>
              <div className="as-class-time num">
                <b>{fmtTime(t.start).replace(/ (ص|م)$/, '')}</b>
                <span>{fmtTime(t.end)}</span>
              </div>
              <span className={['as-class-bar', live ? 'is-live' : isNext ? 'is-next' : ''].join(' ')} />
              <div className="as-row-main">
                <div className="as-row-title">
                  <span>{c.title}</span>
                </div>
                <div className="as-row-sub">
                  <span className="en">{c.code}</span> · القاعة {c.room} · {c.kind === 'lab' ? 'معمل' : 'محاضرة'}
                </div>
              </div>
              {live && <Badge tone="green">الآن</Badge>}
              {isNext && <Badge tone="blue">التالية</Badge>}
            </Pressable>
          )
        })}
      </div>
    </div>
  )
}

/* --------------------------------- Others --------------------------------- */
function Timeline({ b }: { b: Extract<Block, { k: 'timeline' }> }) {
  return (
    <div className="as-sec">
      <SecHead title={b.title} prov="official" />
      <ol className="as-timeline">
        {b.items.map((it, i) => (
          <li key={i}>
            <span className="as-tl-dot" />
            <div className="grow">
              <div className="t-subhead w5">{it.label}</div>
              <div className="t-caption ink-3 num">
                {it.greg} م · {it.hijri} هـ
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

function Hours({ b }: { b: Extract<Block, { k: 'hours' }> }) {
  return (
    <div className="as-sec as-hours-sec">
      <IconTile icon={Clock} tone="blue" size={30} />
      <div className="grow col" style={{ gap: 6 }}>
        {b.rows.map((r, i) => (
          <div className="as-hours" key={i}>
            <span className="ink-3">{r.label}</span>
            <span className="w6 num">{r.value}</span>
          </div>
        ))}
      </div>
      <ProvTag kind={b.prov} compact />
    </div>
  )
}

function Placeholder({ b }: { b: Extract<Block, { k: 'placeholder' }> }) {
  return (
    <div className="as-sec">
      <div className="as-placeholder">
        <span className="ink-2">{b.label}</span>
        <span className="as-placeholder-val">{b.value}</span>
      </div>
    </div>
  )
}

function Tags({ b }: { b: Extract<Block, { k: 'tags' }> }) {
  return (
    <div className="as-sec">
      <div className="as-sec-head">
        <span>{b.title}</span>
      </div>
      <div className="row wrap" style={{ gap: 6 }}>
        {b.items.map((t) => (
          <span className="as-tag" key={t}>
            {t}
          </span>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------ Capabilities ------------------------------ */
const CAPS: { icon: Icon; label: string; ask: string; tone: Tone }[] = [
  { icon: NavigationArrow, label: 'الملاحة داخل الحرم', ask: 'كيف أوصل للمكتبة؟', tone: 'blue' },
  { icon: Buildings, label: 'الإدارات والخدمات', ask: 'أبي مكتب المالية', tone: 'slate' },
  { icon: Exam, label: 'اختباراتي وجدولي', ask: 'متى اختباري الجاي؟', tone: 'orange' },
  { icon: ChartPieSlice, label: 'خطتي الدراسية', ask: 'كم باقي لي ساعة في خطتي؟', tone: 'green' },
  { icon: Wallet, label: 'الرسوم والسداد', ask: 'كيف أسدد الرسوم؟', tone: 'gold' },
  { icon: Phone, label: 'التواصل الرسمي', ask: 'وش أرقام التواصل؟', tone: 'teal' },
]
export function Capabilities() {
  return (
    <div className="as-caps">
      {CAPS.map((c) => (
        <Pressable key={c.label} className="as-cap" onPress={() => chat.send(c.ask)}>
          <IconTile icon={c.icon} tone={c.tone} size={28} />
          <span>{c.label}</span>
        </Pressable>
      ))}
    </div>
  )
}

/* -------------------------------- Dispatcher ------------------------------ */
export function isVisual(b: Block) {
  return b.k === 'plan' || b.k === 'map'
}

export function BlockView({ b }: { b: Block }): ReactNode {
  switch (b.k) {
    case 'plan':
      return <PlanVisual b={b} />
    case 'map':
      return <MapVisual b={b} />
    case 'facts':
      return <Facts b={b} />
    case 'steps':
      return <Steps b={b} />
    case 'rows':
      return <Rows b={b} />
    case 'contacts':
      return <Contacts b={b} />
    case 'progress':
      return <Progress b={b} />
    case 'fees':
      return <Fees b={b} />
    case 'rules':
      return <Rules b={b} />
    case 'exam':
      return <ExamTicket b={b} />
    case 'schedule':
      return <Schedule b={b} />
    case 'timeline':
      return <Timeline b={b} />
    case 'hours':
      return <Hours b={b} />
    case 'placeholder':
      return <Placeholder b={b} />
    case 'tags':
      return <Tags b={b} />
    case 'quote':
      return <Quote b={b} />
    case 'table':
      return <Table b={b} />
    case 'notice':
      return (
        <div className="as-sec">
          <Notice tone={b.tone} icon={b.icon ? ICONS[b.icon] : Info} title={b.title}>
            {b.text}
          </Notice>
        </div>
      )
    case 'capabilities':
      return <Capabilities />
  }
}

export const enter = (i: number) => ({
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.32, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] as const },
})
export const MotionDiv = motion.div
