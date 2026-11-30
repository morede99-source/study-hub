import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { Icon } from '@phosphor-icons/react'
import {
  DoorOpen,
  Briefcase,
  Buildings,
  MapPin,
  BookOpenText,
  Lifebuoy,
  GraduationCap,
  Megaphone,
  CalendarStar,
  Question,
  SquaresFour,
  ClockCounterClockwise,
  X,
  MagnifyingGlass,
  Sparkle,
  NavigationArrow,
  MapTrifold,
  Stack,
  Exam,
  ChalkboardTeacher,
  Users,
  PersonSimpleWalk,
  CaretLeft,
  Coffee,
  AddressBook,
  Path,
  Clock,
  Flask,
} from '@phosphor-icons/react'
import { nav } from '@/app/store'
import { useParams } from '@/app/route'
import { Screen, SearchField, Pressable, IconTile, Button, Chip, ConceptTag, OfficialTag, EmptyState, Badge, type ToneName } from '@/ui'
import { FloorPlanSVG } from '@/components/FloorPlan'
import { search, groupResults, KIND_META, type SearchKind, type SearchResult } from '@/lib/search'
import { normalize, extractRoomCodes, plural } from '@/lib/arabic'
import { CAMPUS, buildingById, buildingByNumber, directionsTo, explainCode, levelName, placeById, roomByCode } from '@/data/campus'
import { SCHEDULE, WEEKDAYS_AR, CURRENT_COURSES, upcomingExams } from '@/data/student'
import { courseByCode, PLAN_SOURCE } from '@/data/studyplan'
import { BUILDING_PHOTOS, PHOTO_CREDIT } from '@/data/photos'
import { fmtTime, fmtWeekday } from '@/lib/time'
import { addRecent, clearRecents, openAction, removeRecent, sameDay, useRecents } from './shared'

/* ============================================================================
   SMART SEARCH
   ========================================================================== */

export const KIND_ICON: Record<SearchKind, { icon: Icon; tone: ToneName }> = {
  room: { icon: DoorOpen, tone: 'blue' },
  office: { icon: Briefcase, tone: 'slate' },
  building: { icon: Buildings, tone: 'teal' },
  facility: { icon: MapPin, tone: 'teal' },
  course: { icon: BookOpenText, tone: 'indigo' },
  service: { icon: Lifebuoy, tone: 'green' },
  program: { icon: GraduationCap, tone: 'indigo' },
  announcement: { icon: Megaphone, tone: 'orange' },
  event: { icon: CalendarStar, tone: 'indigo' },
  faq: { icon: Question, tone: 'blue' },
  page: { icon: SquaresFour, tone: 'slate' },
}

const SUGGESTIONS = ['2111', 'المالية', 'المكتبة', 'شؤون الطلاب', 'COE351', 'مواقف', 'الإرشاد الأكاديمي', 'دورات المياه', 'الدعم الفني', 'الكافتيريا']

const CATEGORIES: { label: string; icon: Icon; tone: ToneName; run: () => void }[] = [
  { label: 'المباني', icon: Buildings, tone: 'teal', run: () => nav.go('map', 'map', { category: 'buildings', _n: Date.now() }) },
  { label: 'الإدارات', icon: Briefcase, tone: 'slate', run: () => nav.push('services') },
  { label: 'المرافق', icon: Coffee, tone: 'orange', run: () => nav.go('map', 'map', { category: 'facilities', _n: Date.now() }) },
  { label: 'المقررات', icon: BookOpenText, tone: 'indigo', run: () => nav.push('studyPlan') },
  { label: 'الفعاليات', icon: CalendarStar, tone: 'indigo', run: () => nav.push('events') },
  { label: 'الاختبارات', icon: Exam, tone: 'gold', run: () => nav.go('exams') },
  { label: 'دليل التواصل', icon: AddressBook, tone: 'green', run: () => nav.push('directory') },
  { label: 'الأسئلة الشائعة', icon: Question, tone: 'blue', run: () => nav.push('faq') },
]

/** Same destination registered by several features → keep the best-scoring one. */
function dedupe(results: SearchResult[]) {
  const seen = new Map<string, SearchResult>()
  for (const r of results) {
    const k = `${r.action.present ? 'm' : r.action.tab}:${r.action.screen}:${JSON.stringify(r.action.params ?? {})}`
    const prev = seen.get(k)
    if (!prev || r.score > prev.score) seen.set(k, r)
  }
  return [...seen.values()].sort((a, b) => b.score - a.score)
}

const countLabel = (n: number) => (n === 1 ? 'نتيجة واحدة' : n === 2 ? 'نتيجتان' : n <= 10 ? `${n} نتائج` : `${n} نتيجة`)

/** Bold the part of the title that matches the query (raw substring, case-insensitive). */
function Highlight({ text, q }: { text: string; q: string }) {
  const needle = q.trim()
  if (!needle) return <>{text}</>
  const i = text.toLowerCase().indexOf(needle.toLowerCase())
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="hs-mark">{text.slice(i, i + needle.length)}</mark>
      {text.slice(i + needle.length)}
    </>
  )
}

export function SearchScreen() {
  const params = useParams<{ q?: string; _n?: number }>()
  const [q, setQ] = useState('')
  const [typing, setTyping] = useState(false)
  const recents = useRecents()
  const inputId = useRef(`hs-input-${Math.random().toString(36).slice(2, 7)}`).current

  /* demo: animate the typing of a prefilled query (e.g. "2111").
     A deep link (presenter step, «ابحث عن …» buttons) never takes keyboard focus,
     so the presenter's arrow keys / clicker keep working; the field only shows
     a focus ring while the query is being "typed". */
  useEffect(() => {
    if (!params.q) return
    const target = String(params.q)
    const blurField = () => {
      const el = document.getElementById(inputId)
      if (el && document.activeElement === el) (el as HTMLInputElement).blur()
    }
    blurField()
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      setQ(target)
      addRecent(target)
      return
    }
    setQ('')
    setTyping(true)
    let i = 0
    let iv = 0
    const start = window.setTimeout(() => {
      iv = window.setInterval(() => {
        i++
        setQ(target.slice(0, i))
        if (i >= target.length) {
          window.clearInterval(iv)
          setTyping(false)
          addRecent(target)
          blurField()
        }
      }, 150)
    }, 420)
    return () => {
      window.clearTimeout(start)
      window.clearInterval(iv)
      setTyping(false)
    }
  }, [params.q, params._n])

  const results = useMemo(() => (normalize(q) ? dedupe(search(q, 80)) : []), [q])
  const best = results[0]
  const rest = results.slice(1)
  const groups = useMemo(() => groupResults(rest), [rest])
  const hasQuery = !!normalize(q)

  const open = (r: SearchResult) => {
    addRecent(q)
    openAction(r.action)
  }
  const askAssistant = () => {
    addRecent(q)
    nav.go('assistant', 'assistant', { ask: q.trim(), _n: Date.now() })
  }

  return (
    <Screen title="البحث" compact className="hs-screen">
      <div className={['hs-bar', typing ? 'is-typing' : ''].join(' ')}>
        <SearchField
          id={inputId}
          value={q}
          onChange={(v) => {
            setTyping(false)
            setQ(v)
          }}
          placeholder="قاعة، مبنى، إدارة، مقرر، خدمة…"
          autoFocus={!params.q}
          onSubmit={(v) => {
            addRecent(v)
            ;(document.getElementById(inputId) as HTMLInputElement | null)?.blur()
          }}
        />
      </div>

      {!hasQuery ? (
        <Idle recents={recents} onPick={(v) => setQ(v)} />
      ) : results.length === 0 ? (
        typing ? null : <NoResults q={q} onAsk={askAssistant} />
      ) : (
        <AnimatePresence mode="popLayout">
          <motion.div key="results" className="hs-results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="hs-label row between">
              <span>أفضل نتيجة</span>
              <span className="t-caption ink-3 num">{countLabel(results.length)}</span>
            </div>
            <BestResult r={best} q={q} onOpen={() => open(best)} />

            {groups.map((g, gi) => (
              <ResultGroup key={g.kind} label={g.label} kind={g.kind} items={g.items} q={q} onOpen={open} index={gi} />
            ))}

            <Pressable className="hs-ask" onPress={askAssistant}>
              <span className="hs-ask-icon">
                <Sparkle size={18} weight="fill" />
              </span>
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="t-subhead w6">اسأل المساعد عن «{q.trim()}»</div>
                <div className="t-caption ink-3">إجابة مباشرة مع الموقع والخطوات</div>
              </div>
              <CaretLeft size={15} weight="bold" className="list-row-chev" />
            </Pressable>
          </motion.div>
        </AnimatePresence>
      )}
    </Screen>
  )
}

/* ------------------------------- Idle state ------------------------------- */
function Idle({ recents, onPick }: { recents: string[]; onPick: (q: string) => void }) {
  return (
    <>
      {recents.length > 0 && (
        <section className="list-section">
          <div className="list-header row between">
            <span>عمليات البحث الأخيرة</span>
            <Pressable feedback="dim" className="link-btn t-footnote" onPress={clearRecents}>
              مسح
            </Pressable>
          </div>
          <div className="list-group">
            <AnimatePresence initial={false}>
              {recents.map((r) => (
                <motion.div key={r} className="hs-recent" exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.22 }}>
                  <Pressable feedback="none" className="hs-recent-main" onPress={() => onPick(r)}>
                    <ClockCounterClockwise size={18} className="ink-3" />
                    <span className="grow ellipsis">{r}</span>
                  </Pressable>
                  <Pressable feedback="dim" className="hs-recent-x" onPress={() => removeRecent(r)} aria-label={`حذف «${r}» من السجل`}>
                    <X size={14} weight="bold" />
                  </Pressable>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>
      )}

      <section>
        <div className="hs-label">جرّب البحث عن</div>
        <div className="hs-chips">
          {SUGGESTIONS.map((s, i) => (
            <motion.div key={s} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.025 }}>
              <Chip onPress={() => onPick(s)}>
                <span className={/^[\dA-Z]+$/.test(s) ? 'en num' : undefined}>{s}</span>
              </Chip>
            </motion.div>
          ))}
        </div>
      </section>

      <section>
        <div className="hs-label">تصفّح حسب الفئة</div>
        <div className="hs-cats">
          {CATEGORIES.map((c) => (
            <Pressable key={c.label} className="hs-cat" onPress={c.run} aria-label={c.label}>
              <IconTile icon={c.icon} tone={c.tone} size={42} />
              <span>{c.label}</span>
            </Pressable>
          ))}
        </div>
      </section>

      <div className="hs-scope t-footnote ink-3">
        <MagnifyingGlass size={14} />
        يبحث في القاعات والمباني والإدارات والمرافق والمقررات والخدمات والإعلانات والفعاليات — ويفهم الأرقام العربية والإنجليزية.
      </div>
    </>
  )
}

/* ------------------------------- No results ------------------------------- */
function NoResults({ q, onAsk }: { q: string; onAsk: () => void }) {
  const codes = extractRoomCodes(q)
  const explain = codes.length ? explainCode(codes[0]) : null
  const message = explain && !explain.ok ? explain.reason : 'جرّب كلمة أخرى أو رقم قاعة، أو اسأل المساعد الذكي — يفهم الأسئلة بالعامية.'
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <EmptyState
        icon={MagnifyingGlass}
        title={`لا توجد نتائج لـ «${q.trim()}»`}
        message={message}
        action={
          <div style={{ marginTop: 10 }}>
            <Button variant="filled" icon={Sparkle} onPress={onAsk}>
              اسأل المساعد
            </Button>
          </div>
        }
      />
    </motion.div>
  )
}

/* --------------------------------- Groups --------------------------------- */
function ResultGroup({ label, kind, items, q, onOpen, index }: { label: string; kind: SearchKind; items: SearchResult[]; q: string; onOpen: (r: SearchResult) => void; index: number }) {
  const [all, setAll] = useState(false)
  const shown = all ? items : items.slice(0, 4)
  const meta = KIND_ICON[kind]
  return (
    <motion.section className="list-section" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 6) * 0.04 }}>
      <div className="list-header row between">
        <span>{label}</span>
        <span className="num">{items.length}</span>
      </div>
      <div className="list-group">
        {shown.map((r) => (
          <Pressable key={r.id} feedback="none" className="list-row is-pressable" onPress={() => onOpen(r)}>
            <IconTile icon={KIND_ICON[r.kind]?.icon ?? meta.icon} tone={KIND_ICON[r.kind]?.tone ?? meta.tone} size={30} />
            <div className="list-row-main">
              <div className="list-row-text">
                <div className="list-row-title">
                  <Highlight text={r.title} q={q} />
                </div>
                {r.subtitle && <div className="list-row-sub clamp-2">{r.subtitle}</div>}
              </div>
              {r.action.present && <Badge tone="slate">نافذة</Badge>}
              <CaretLeft className="list-row-chev" size={15} weight="bold" />
            </div>
          </Pressable>
        ))}
        {items.length > 4 && (
          <Pressable feedback="none" className="list-row is-pressable hs-more" onPress={() => setAll((v) => !v)}>
            <span className="hs-more-label">{all ? 'عرض أقل' : `عرض الكل (${items.length})`}</span>
          </Pressable>
        )}
      </div>
    </motion.section>
  )
}

/* ------------------------------- Best result ------------------------------ */
function BestResult({ r, q, onOpen }: { r: SearchResult; q: string; onOpen: () => void }) {
  const code = r.action.screen === 'room' ? (r.action.params?.code as string | undefined) : undefined
  const placeId = r.action.screen === 'place' ? (r.action.params?.id as string | undefined) : undefined
  const buildingId = r.action.screen === 'building' ? (r.action.params?.id as string | undefined) : undefined
  const courseCode = r.action.screen === 'course' ? (r.action.params?.code as string | undefined) : undefined
  let body: ReactNode
  if (code && roomByCode(code)) body = <RoomBest code={code} onOpen={onOpen} />
  else if (courseCode && courseByCode(courseCode)) body = <CourseBest code={courseCode} onOpen={onOpen} />
  else if (placeId && placeById(placeId)) body = <PlaceBest id={placeId} onOpen={onOpen} />
  else if (buildingId && buildingById(buildingId)) body = <BuildingBest id={buildingId} onOpen={onOpen} />
  else body = <GenericBest r={r} q={q} onOpen={onOpen} />
  return (
    <motion.div key={r.id} className="card hs-best" initial={{ opacity: 0, y: 10, scale: 0.99 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
      {body}
    </motion.div>
  )
}

function PlanThumb({ building, level, highlight, onPress }: { building: number; level: number; highlight?: string; onPress: () => void }) {
  return (
    <Pressable feedback="scale" className="hs-plan" onPress={onPress} aria-label="فتح مخطط الدور">
      <FloorPlanSVG building={building} level={level} highlight={highlight} compact />
      <span className="hs-plan-chip">
        <Stack size={13} weight="bold" />
        {levelName(level)}
      </span>
    </Pressable>
  )
}

function RoomBest({ code, onOpen }: { code: string; onOpen: () => void }) {
  const room = roomByCode(code)!
  const b = buildingByNumber(room.building)!
  const d = useMemo(() => directionsTo(code), [code])
  const now = new Date()
  const examHere = upcomingExams().find((e) => e.room === code)
  const classes = SCHEDULE.filter((s) => s.room === code)
  const days = [...new Set(classes.map((s) => WEEKDAYS_AR[s.day]))]
  const kindLabel = room.kind === 'lecture' ? 'قاعة محاضرات' : room.name
  return (
    <>
      <Pressable feedback="dim" className="hs-best-head hs-best-link" onPress={onOpen} aria-label={`تفاصيل القاعة ${room.code}`}>
        <IconTile icon={DoorOpen} tone="blue" size={46} />
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="row" style={{ gap: 6 }}>
            <span className="t-caption ink-3 w6">{kindLabel}</span>
            <ConceptTag />
          </div>
          <div className="hs-best-title">
            القاعة <span className="num">{room.code}</span>
          </div>
        </div>
        <CaretLeft size={16} weight="bold" className="ink-3" />
      </Pressable>
      <div className="hs-crumbs">
        <span>مبنى {b.number}</span>
        <i />
        <span>{b.name}</span>
        <i />
        <span className="w7 c-tint">{levelName(room.level)}</span>
      </div>

      {(examHere || classes.length > 0) && (
        <div className="hs-context">
          {examHere && (
            <div className={['hs-ctx', sameDay(examHere.start, now) ? 'is-gold' : ''].join(' ')}>
              <Exam size={16} weight="duotone" />
              <span>
                {sameDay(examHere.start, now) ? 'اختبارك اليوم هنا' : 'اختبارك هنا'}: <b>{examHere.title}</b> · {fmtTime(examHere.start)} · مقعد {examHere.seat}
              </span>
            </div>
          )}
          {classes.length > 0 && (
            <div className="hs-ctx">
              <ChalkboardTeacher size={16} weight="duotone" />
              <span>
                محاضراتك هنا: <b className="en">{classes[0].code}</b> · {days.join(' و')} · {fmtTime(new Date(2000, 0, 1, classes[0].start[0], classes[0].start[1]))}
              </span>
            </div>
          )}
        </div>
      )}

      <PlanThumb building={room.building} level={room.level} highlight={room.code} onPress={() => nav.go('map', 'floorPlan', { building: room.building, level: room.level, highlight: room.code })} />

      <div className="hs-facts">
        {room.capacity && (
          <span>
            <Users size={15} weight="duotone" /> {plural(room.capacity, ['مقعد واحد', 'مقعدان', 'مقاعد', 'مقعداً'])}
          </span>
        )}
        <span>
          <Path size={15} weight="duotone" /> {room.level > 0 ? 'بالدرج أو المصعد' : 'الدور الأرضي'}
        </span>
      </div>
      {d && (
        <div className="hs-walk">
          <PersonSimpleWalk size={16} weight="duotone" />
          <span>
            <b className="num">{fmtM(d.totalMeters)}</b> · {plural(d.minutes, ['دقيقة', 'دقيقتان', 'دقائق', 'دقيقة'])} مشياً {ROUTE_ORIGIN}
          </span>
        </div>
      )}

      <div className="hs-best-actions">
        <Button variant="filled" size="md" icon={DoorOpen} onPress={onOpen} className="grow">
          تفاصيل القاعة
        </Button>
        <Button variant="tinted" size="md" icon={NavigationArrow} onPress={() => nav.present('wayfinding', { code })}>
          الاتجاهات
        </Button>
      </div>
    </>
  )
}

/** Canonical route origin and distance format — same as the room screen. */
const ROUTE_ORIGIN = `من ${CAMPUS.youAreHere.label}`
const fmtM = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)} كم` : `${Math.max(1, Math.round(m))} م`)

const DEPT_IDS = new Set(['admissions', 'registration', 'finance', 'student-affairs', 'exams-unit', 'it-support', 'elearning', 'library', 'advising-eit', 'complaints', 'career', 'quality', 'community', 'research', 'reception', 'clinic'])

function PlaceBest({ id, onOpen }: { id: string; onOpen: () => void }) {
  const p = placeById(id)!
  const b = buildingByNumber(p.building)
  const room = p.room ? roomByCode(p.room) : undefined
  return (
    <>
      <Pressable feedback="dim" className="hs-best-head hs-best-link" onPress={onOpen}>
        <IconTile icon={p.kind === 'facility' || p.kind === 'clinic' ? MapPin : Briefcase} tone={p.kind === 'facility' || p.kind === 'clinic' ? 'teal' : 'slate'} size={46} />
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="row wrap" style={{ gap: 6 }}>
            <span className="t-caption ink-3 w6">{p.kind === 'facility' ? 'مرفق' : p.kind === 'clinic' ? 'عيادة' : p.kind === 'academic' ? 'خدمة أكاديمية' : 'إدارة'}</span>
            {p.official ? <OfficialTag compact source="bpc.edu.sa — اسم الإدارة" /> : null}
          </div>
          <div className="hs-best-title">{p.name}</div>
          <div className="t-footnote ink-3">
            <span className="en">{p.nameEn}</span>
          </div>
        </div>
        <CaretLeft size={16} weight="bold" className="ink-3" />
      </Pressable>
      {b ? (
        <div className="hs-crumbs">
          <span>مبنى {b.number}</span>
          <i />
          <span>{b.short}</span>
          <i />
          <span>{levelName(p.level)}</span>
          {p.room && (
            <>
              <i />
              <span className="w7 c-tint num">{p.room}</span>
            </>
          )}
          <ConceptTag label="موقع تصوري" />
        </div>
      ) : (
        <div className="hs-crumbs">
          <span>الحرم الجامعي</span>
          <ConceptTag label="موقع تصوري" />
        </div>
      )}
      {room && <PlanThumb building={room.building} level={room.level} highlight={room.code} onPress={() => nav.go('map', 'floorPlan', { building: room.building, level: room.level, highlight: room.code })} />}
      <div className="hs-best-actions">
        <Button variant="filled" size="md" icon={MapTrifold} onPress={onOpen} className="grow">
          عرض على الخريطة
        </Button>
        {DEPT_IDS.has(p.id) ? (
          <Button variant="tinted" size="md" icon={Clock} onPress={() => nav.push('department', { id: p.id })}>
            الخدمات والدوام
          </Button>
        ) : p.room ? (
          <Button variant="tinted" size="md" icon={NavigationArrow} onPress={() => nav.present('wayfinding', { code: p.room })}>
            الاتجاهات
          </Button>
        ) : null}
      </div>
    </>
  )
}

function BuildingBest({ id, onOpen }: { id: string; onOpen: () => void }) {
  const b = buildingById(id)!
  const photo = BUILDING_PHOTOS[id]
  return (
    <>
      {photo && (
        <div className="hs-photo">
          <img src={photo} alt={b.name} />
          <span className="hs-photo-credit">{PHOTO_CREDIT}</span>
        </div>
      )}
      <Pressable feedback="dim" className="hs-best-head hs-best-link" onPress={onOpen}>
        <IconTile icon={Buildings} tone="teal" size={46} />
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="row" style={{ gap: 6 }}>
            <span className="t-caption ink-3 w6">مبنى {b.number}</span>
            {OFFICIAL_BUILDING_NO[b.number] ? <OfficialTag compact source={OFFICIAL_BUILDING_NO[b.number]} /> : <ConceptTag label="ترقيم تصوري" />}
          </div>
          <div className="hs-best-title">{b.name}</div>
        </div>
        <CaretLeft size={16} weight="bold" className="ink-3" />
      </Pressable>
      <p className="t-subhead ink-2">{b.summary}</p>
      <div className="hs-facts">
        <span>
          <Stack size={15} weight="duotone" /> {plural(b.floors.length, ['دور واحد', 'دوران', 'أدوار', 'دوراً'])}
        </span>
        <span>
          <Clock size={15} weight="duotone" /> {b.hours}
        </span>
      </div>
      <div className="hs-best-actions">
        <Button variant="filled" size="md" icon={Buildings} onPress={onOpen} className="grow">
          عرض المبنى
        </Button>
        <Button variant="tinted" size="md" icon={Stack} onPress={() => nav.go('map', 'floorPlan', { building: b.number, level: 0 })}>
          مخطط الأدوار
        </Button>
      </div>
    </>
  )
}

/** Building numbers confirmed officially (façade signs in official photos; 2 and 3 also in the college address blocks). 4–8 are conceptual. */
const OFFICIAL_BUILDING_NO: Record<number, string> = {
  1: 'bpc.edu.sa — لافتة «1 / الإدارة» في صورة رسمية',
  2: 'bpc.edu.sa — «مبنى رقم 2» عنوان كلية الهندسة وتقنية المعلومات ولافتة المبنى',
  3: 'bpc.edu.sa — «مبنى رقم 3» عنوان كلية الصيدلة وطب الأسنان ولافتة المبنى',
}

export const creditsLabel = (n: number) => plural(n, ['ساعة معتمدة واحدة', 'ساعتان معتمدتان', 'ساعات معتمدة', 'ساعة معتمدة'])

function CourseBest({ code, onOpen }: { code: string; onOpen: () => void }) {
  const c = courseByCode(code)!
  const cur = CURRENT_COURSES.find((x) => x.code === c.code)
  const nameAr = cur?.name_ar || c.name_ar
  const sessions = SCHEDULE.filter((s) => s.code === c.code)
  const exam = upcomingExams().find((e) => e.code === c.code)
  const now = new Date()
  const t = (h: [number, number]) => fmtTime(new Date(2000, 0, 1, h[0], h[1]))
  return (
    <>
      <Pressable feedback="dim" className="hs-best-head hs-best-link" onPress={onOpen}>
        <IconTile icon={BookOpenText} tone="indigo" size={46} />
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="row wrap" style={{ gap: 6 }}>
            <span className="t-caption ink-3 w6">مقرر · {creditsLabel(c.credits)}</span>
            {cur && <Badge tone="blue">تدرسه هذا الفصل</Badge>}
          </div>
          <div className="hs-best-title">{nameAr || c.name_en}</div>
          <div className="t-footnote ink-3">
            <span className="en">
              {c.code} · {c.name_en}
            </span>
          </div>
        </div>
        <CaretLeft size={16} weight="bold" className="ink-3" />
      </Pressable>
      {(exam || sessions.length > 0) && (
        <div className="hs-context">
          {exam && (
            <div className={['hs-ctx', sameDay(exam.start, now) ? 'is-gold' : ''].join(' ')}>
              <Exam size={16} weight="duotone" />
              <span>
                {sameDay(exam.start, now) ? 'الاختبار اليوم' : `الاختبار ${fmtWeekday(exam.start)}`} · {fmtTime(exam.start)} · القاعة <b className="num">{exam.room}</b>
              </span>
            </div>
          )}
          {sessions.map((s) => (
            <div key={s.id} className="hs-ctx">
              {s.kind === 'lab' ? <Flask size={16} weight="duotone" /> : <ChalkboardTeacher size={16} weight="duotone" />}
              <span>
                {s.kind === 'lab' ? 'معمل' : 'محاضرة'} {WEEKDAYS_AR[s.day]} · {t(s.start)} · القاعة <b className="num">{s.room}</b>
              </span>
            </div>
          ))}
        </div>
      )}
      <div className="row" style={{ gap: 6 }}>
        <OfficialTag compact source={PLAN_SOURCE.label} />
        <span className="t-caption ink-3">من خطة برنامج هندسة الحاسب{c.prereqs.length ? ` · المتطلب السابق: ${c.prereqs.join('، ')}` : ''}</span>
      </div>
      <div className="hs-best-actions">
        <Button variant="filled" size="md" iconEnd={CaretLeft} onPress={onOpen} className="grow">
          تفاصيل المقرر
        </Button>
        {(exam?.room || sessions[0]?.room) && (
          <Button variant="tinted" size="md" icon={MapPin} onPress={() => nav.go('map', 'room', { code: exam?.room ?? sessions[0].room })}>
            القاعة {exam?.room ?? sessions[0].room}
          </Button>
        )}
      </div>
    </>
  )
}

function GenericBest({ r, q, onOpen }: { r: SearchResult; q: string; onOpen: () => void }) {
  const meta = KIND_ICON[r.kind] ?? KIND_ICON.page
  return (
    <>
      <Pressable feedback="dim" className="hs-best-head hs-best-link" onPress={onOpen}>
        <IconTile icon={meta.icon} tone={meta.tone} size={46} />
        <div className="grow" style={{ minWidth: 0 }}>
          <span className="t-caption ink-3 w6">{KIND_META[r.kind]?.label}</span>
          <div className="hs-best-title">
            <Highlight text={r.title} q={q} />
          </div>
        </div>
        <CaretLeft size={16} weight="bold" className="ink-3" />
      </Pressable>
      {r.subtitle && <p className="t-subhead ink-2">{r.subtitle}</p>}
      <div className="hs-best-actions">
        <Button variant="filled" size="md" iconEnd={CaretLeft} onPress={onOpen} className="grow">
          {r.action.present ? 'فتح' : r.action.tab === 'map' ? 'عرض على الخريطة' : r.kind === 'course' ? 'تفاصيل المقرر' : r.kind === 'event' ? 'تفاصيل الفعالية' : r.kind === 'announcement' ? 'عرض الإعلان' : 'فتح'}
        </Button>
      </div>
    </>
  )
}
