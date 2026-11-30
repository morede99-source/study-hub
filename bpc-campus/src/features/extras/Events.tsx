import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Briefcase, Buildings, CalendarPlus, CalendarStar, Check, CheckCircle, Clock, Export, MapPin, MicrophoneStage, Trophy, UsersThree, Wrench, Ticket, XCircle, CalendarBlank, Megaphone } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { nav, setFlag, useFlag } from '@/app/store'
import { useParams } from '@/app/route'
import { Badge, Button, Card, Chip, ConceptTag, DemoTag, EmptyState, IconButton, ListGroup, ListRow, Pass, Pressable, ProgressBar, Screen, SectionHeader } from '@/ui'
import { campusEvents, eventById, EVENT_CATEGORY_AR, type CampusEvent, type EventCategory } from '@/data/campuslife'
import { buildingByNumber, levelName, placeById, roomByCode } from '@/data/campus'
import { STUDENT } from '@/data/student'
import { fmtDayMonth, fmtFull, fmtRelative, fmtTime, fmtWeekday } from '@/lib/time'
import { DateBadge, QR, fadeUp } from './parts'
import { daysFrom, daysWord } from './data'
import { plural } from '@/lib/arabic'

/* ------------------------------ Arabic counts ----------------------------- */
const seatsAvail = (n: number) => plural(n, ['مقعد واحد متاح', 'مقعدان متاحان', 'مقاعد متاحة', 'مقعداً متاحاً'])
const seatsLeftText = (n: number) => plural(n, ['مقعد واحد متبقٍّ', 'مقعدان متبقيان', 'مقاعد متبقية', 'مقعداً متبقياً'])
/** the word after a big standalone number */
const seatsLeftWord = (n: number) => (n === 1 ? 'مقعد متبقٍّ' : n === 2 ? 'مقعدان متبقيان' : n % 100 >= 3 && n % 100 <= 10 ? 'مقاعد متبقية' : 'مقعداً متبقياً')
const lastSeats = (n: number) => (n === 1 ? 'آخر مقعد' : n === 2 ? 'آخر مقعدين' : `آخر ${n} مقاعد`)
const registeredText = (n: number) => plural(n, ['مسجّل واحد', 'مسجّلان', 'مسجّلين', 'مسجّلاً'])

/* ============================================================================
   EVENTS — campus events list + detail. Events are DEMO data (data/campuslife).
   ========================================================================== */

const K_REG = 'xt.ev.reg'
export const useRegistered = () => useFlag<string[]>(K_REG, [])

export const CAT_ICON: Record<EventCategory, Icon> = {
  workshop: Wrench,
  activity: Trophy,
  seminar: MicrophoneStage,
  college: Buildings,
  career: Briefcase,
}
const toneVar = (t: CampusEvent['tone']) => `var(--${t === 'blue' ? 'tint' : t})`

export function eventPlace(ev: CampusEvent): { title: string; sub: string; go: () => void } {
  if (ev.room) {
    const r = roomByCode(ev.room)
    const b = r ? buildingByNumber(r.building) : undefined
    return {
      title: r && r.kind !== 'lecture' ? `${r.name} · ${ev.room}` : `القاعة ${ev.room}`,
      sub: b && r ? `مبنى ${b.number} — ${b.short.replace(/^مبنى\s+/, '')} · ${levelName(r.level)}` : 'الحرم الجامعي',
      go: () => nav.go('map', 'room', { code: ev.room }),
    }
  }
  const p = ev.placeId ? placeById(ev.placeId) : undefined
  const b = p ? buildingByNumber(p.building) : undefined
  return {
    title: p ? p.name : 'الحرم الجامعي',
    sub: b && p ? `مبنى ${b.number} — ${b.short.replace(/^مبنى\s+/, '')} · ${levelName(p.level)}${p.room ? ` · ${p.room}` : ''}` : 'الحرم الجامعي',
    go: () => (p ? nav.go('map', 'place', { id: p.id }) : nav.go('map')),
  }
}

/** One name per unit across the app (the career office's official name is «قسم التخطيط المهني والتوجيه»). */
const ORG_ALIAS: Record<string, string> = { 'الإرشاد المهني والتدريب': 'قسم التخطيط المهني والتوجيه' }
export const organizerName = (o: string) => ORG_ALIAS[o] ?? o

export function seatsLeft(ev: CampusEvent, mine: boolean) {
  return Math.max(0, ev.seats - ev.registered - (mine ? 1 : 0))
}

export function toggleRegistration(ev: CampusEvent, reg: string[]) {
  const mine = reg.includes(ev.id)
  if (mine) {
    nav.alert({
      title: 'إلغاء التسجيل؟',
      message: `سيُتاح مقعدك في «${ev.title}» لطالب آخر.`,
      actions: [
        { label: 'تراجع', style: 'cancel' },
        {
          label: 'إلغاء التسجيل',
          style: 'destructive',
          onPress: () => {
            setFlag(K_REG, reg.filter((x) => x !== ev.id))
            nav.toast({ title: 'أُلغي تسجيلك', body: ev.title, tone: 'info' })
          },
        },
      ],
    })
    return
  }
  if (seatsLeft(ev, false) === 0) {
    nav.toast({ title: 'اكتمل العدد', body: 'أُضيف اسمك إلى قائمة الانتظار (تصور).', tone: 'warning' })
    return
  }
  setFlag(K_REG, [...reg, ev.id])
  nav.toast({ title: 'تم تسجيلك (تصور)', body: `${fmtWeekday(ev.start)} ${fmtDayMonth(ev.start)} · ${fmtTime(ev.start)} — ستجد تذكرتك في صفحة الفعالية`, tone: 'success' })
}

export const addToCalendar = (ev: CampusEvent) =>
  nav.toast({ title: 'أُضيفت إلى التقويم (تصور)', body: `${ev.title} — ${fmtWeekday(ev.start)} ${fmtTime(ev.start)} مع تذكير قبل ساعة`, tone: 'success' })

/* ============================== Events list =============================== */
export function EventsScreen() {
  const reg = useRegistered()
  const [cat, setCat] = useState<'all' | 'mine' | EventCategory>('all')
  const events = useMemo(() => campusEvents().sort((a, b) => a.start.getTime() - b.start.getTime()), [])
  const featured = events.find((e) => e.id === 'ev-career') ?? events[0]
  const cats = (Object.keys(EVENT_CATEGORY_AR) as EventCategory[]).filter((c) => events.some((e) => e.category === c))
  const list = events.filter((e) => (cat === 'all' ? e.id !== featured.id : cat === 'mine' ? reg.includes(e.id) : e.category === cat))
  const weekEnd = new Date()
  weekEnd.setDate(weekEnd.getDate() + 7)
  const groups = [
    { title: 'خلال 7 أيام', items: list.filter((e) => e.start < weekEnd) },
    { title: 'لاحقاً', items: list.filter((e) => e.start >= weekEnd) },
  ].filter((g) => g.items.length)

  return (
    <Screen title="الفعاليات" subtitle={`${plural(events.length, ['فعالية واحدة قادمة', 'فعاليتان قادمتان', 'فعاليات قادمة', 'فعاليةً قادمة'])} في الحرم الجامعي${reg.length ? ` · مسجّل في ${plural(reg.length, ['فعالية', 'فعاليتين', 'فعاليات', 'فعالية'])}` : ''}`}>
      <div className="hscroll xt-chips" style={{ marginTop: -6, marginBottom: -4 }}>
        <Chip selected={cat === 'all'} onPress={() => setCat('all')}>
          الكل
        </Chip>
        <Chip selected={cat === 'mine'} onPress={() => setCat('mine')} icon={Ticket}>
          تسجيلاتي{reg.length ? ` (${reg.length})` : ''}
        </Chip>
        {cats.map((c) => (
          <Chip key={c} icon={CAT_ICON[c]} selected={cat === c} onPress={() => setCat(c)}>
            {EVENT_CATEGORY_AR[c]}
          </Chip>
        ))}
      </div>

      {cat === 'all' && <Featured ev={featured} reg={reg} />}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={cat} className="col" style={{ gap: 22 }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          {groups.length ? (
            groups.map((g) => (
              <section key={g.title}>
                <SectionHeader title={g.title} />
                <div className="col" style={{ gap: 10 }}>
                  {g.items.map((ev, i) => (
                    <motion.div key={ev.id} {...fadeUp(i)}>
                      <EventRow ev={ev} reg={reg} />
                    </motion.div>
                  ))}
                </div>
              </section>
            ))
          ) : (
            <Card>
              <EmptyState
                icon={CalendarBlank}
                title={cat === 'mine' ? 'لم تسجّل في أي فعالية بعد' : 'لا فعاليات في هذا التصنيف'}
                message={cat === 'mine' ? 'سجّل في فعالية لتظهر هنا مع تذكرة الدخول.' : 'جرّب تصنيفاً آخر.'}
                action={
                  <Button size="sm" variant="tinted" onPress={() => setCat('all')}>
                    عرض كل الفعاليات
                  </Button>
                }
              />
            </Card>
          )}
        </motion.div>
      </AnimatePresence>

      <ListGroup footer="الفعاليات والمواعيد وأعداد المقاعد بيانات توضيحية لأغراض العرض.">
        <ListRow icon={Megaphone} tone="indigo" title="اقترح فعالية" subtitle="شارك فكرة ورشة أو نشاط لطلاب الكليات" onPress={() => nav.push('feedback', { type: 'suggestion' })} />
        <ListRow icon={UsersThree} tone="teal" title="الأندية الطلابية" subtitle="مبنى 7 — الدور الأول · 7101" accessory={<ConceptTag label="تصوري" />} onPress={() => nav.go('map', 'place', { id: 'clubs' })} />
      </ListGroup>
    </Screen>
  )
}

/* ------------------------------- Featured -------------------------------- */
function Featured({ ev, reg }: { ev: CampusEvent; reg: string[] }) {
  const mine = reg.includes(ev.id)
  const left = seatsLeft(ev, mine)
  const taken = ev.seats - left
  const place = eventPlace(ev)
  const I = CAT_ICON[ev.category]
  return (
    <motion.div {...fadeUp(0)}>
      <Pass tone="blue" arc={false} className="xt-ev-feat" onPress={() => nav.push('event', { id: ev.id })}>
        <I size={150} weight="thin" className="xt-ev-feat-glyph" aria-hidden />
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <span className="xt-ev-feat-eyebrow">
            <CalendarStar size={14} weight="fill" /> فعالية مميزة · {EVENT_CATEGORY_AR[ev.category]}
          </span>
          {mine && (
            <span className="xt-ev-feat-mine">
              <Check size={12} weight="bold" /> مسجّل
            </span>
          )}
        </div>
        <div className="xt-ev-feat-title">{ev.title}</div>
        <div className="xt-ev-feat-meta">
          <span>
            <Clock size={14} weight="bold" /> {fmtWeekday(ev.start)} {fmtDayMonth(ev.start)} · {fmtTime(ev.start)}
          </span>
          <span>
            <MapPin size={14} weight="bold" /> {place.title}
          </span>
        </div>
        <div className="xt-ev-feat-seats">
          <div className="xt-ev-feat-bar">
            <motion.span initial={{ width: 0 }} animate={{ width: `${(taken / ev.seats) * 100}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
          </div>
          <span className="num">
            {left === 0 ? 'اكتمل العدد' : `${seatsLeftText(left)} من ${ev.seats}`}
          </span>
        </div>
        <div className="row" style={{ gap: 8, marginTop: 14 }}>
          <span
            className={['xt-ev-feat-btn', mine ? 'is-on' : ''].join(' ')}
            role="button"
            onClick={(e) => {
              e.stopPropagation()
              toggleRegistration(ev, reg)
            }}
          >
            {mine ? <CheckCircle size={17} weight="fill" /> : <Ticket size={17} weight="bold" />}
            {mine ? 'مسجّل' : 'سجّل الآن'}
          </span>
          <span
            className="xt-ev-feat-btn is-glass"
            role="button"
            aria-label="أضف إلى التقويم"
            onClick={(e) => {
              e.stopPropagation()
              addToCalendar(ev)
            }}
          >
            <CalendarPlus size={17} weight="bold" />
            أضف إلى التقويم
          </span>
        </div>
      </Pass>
    </motion.div>
  )
}

/* -------------------------------- Event row ------------------------------- */
function EventRow({ ev, reg }: { ev: CampusEvent; reg: string[] }) {
  const mine = reg.includes(ev.id)
  const left = seatsLeft(ev, mine)
  const place = eventPlace(ev)
  return (
    <Card className="xt-ev-row" padded={false}>
      <Pressable feedback="none" className="xt-ev-row-main" onPress={() => nav.push('event', { id: ev.id })}>
        <DateBadge date={ev.start} tone={ev.tone} />
        <div className="grow">
          <div className="xt-ev-row-cat" style={{ color: toneVar(ev.tone) }}>
            {EVENT_CATEGORY_AR[ev.category]}
          </div>
          <div className="t-subhead w6 clamp-2" style={{ lineHeight: 1.4 }}>
            {ev.title}
          </div>
          <div className="t-caption ink-3" style={{ marginTop: 3 }}>
            {fmtTime(ev.start)} – {fmtTime(ev.end)} · {place.title}
          </div>
        </div>
      </Pressable>
      <div className="xt-ev-row-foot">
        <span className={['xt-ev-seats t-caption w6', left <= 5 ? 'c-orange' : 'ink-3'].join(' ')}>
          <UsersThree size={14} weight="bold" />
          {left === 0 ? 'اكتمل العدد' : left <= 5 ? lastSeats(left) : seatsAvail(left)}
        </span>
        <Pressable feedback="scale" className={['xt-ev-reg', mine ? 'is-on' : ''].join(' ')} onPress={() => toggleRegistration(ev, reg)} aria-pressed={mine} aria-label={mine ? 'إلغاء التسجيل' : 'تسجيل'}>
          {mine ? <Check size={14} weight="bold" /> : null}
          {mine ? 'مسجّل' : left === 0 ? 'قائمة الانتظار' : 'سجّل'}
        </Pressable>
      </div>
    </Card>
  )
}

/* ============================== Event detail ============================== */
export function EventDetailScreen() {
  const { id } = useParams<{ id: string }>()
  const ev = eventById(id)
  const reg = useRegistered()
  if (!ev)
    return (
      <Screen title="الفعالية">
        <EmptyState icon={CalendarBlank} title="الفعالية غير متاحة" message="ربما انتهت أو أُلغيت." />
      </Screen>
    )
  const mine = reg.includes(ev.id)
  const left = seatsLeft(ev, mine)
  const taken = ev.seats - left
  const place = eventPlace(ev)
  const I = CAT_ICON[ev.category]
  const share = () => nav.toast({ title: 'تم نسخ رابط الفعالية (تصور)', body: 'يمكنك مشاركته مع زملائك.', tone: 'success' })
  const full = left === 0 && !mine

  return (
    <Screen
      title="الفعالية"
      compact
      trailing={<IconButton icon={Export} label="مشاركة" onPress={share} />}
      footer={
        <div className="row" style={{ gap: 10 }}>
          <Button size="lg" variant="gray" icon={CalendarPlus} onPress={() => addToCalendar(ev)} ariaLabel="أضف إلى التقويم" />
          <div className="grow">
            <Button full size="lg" variant={mine ? 'destructive' : 'filled'} icon={mine ? XCircle : Ticket} onPress={() => toggleRegistration(ev, reg)}>
              {mine ? 'إلغاء التسجيل' : full ? 'انضم لقائمة الانتظار' : 'سجّل في الفعالية'}
            </Button>
          </div>
        </div>
      }
    >
      <motion.div {...fadeUp(0)} className="xt-ev-hero" style={{ ['--ev' as any]: toneVar(ev.tone) }}>
        <I size={190} weight="thin" className="xt-ev-hero-glyph" aria-hidden />
        <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
          <DateBadge date={ev.start} tone={ev.tone} size="lg" />
          <div className="grow">
            <span className="xt-ev-hero-cat">
              <I size={13} weight="fill" /> {EVENT_CATEGORY_AR[ev.category]}
            </span>
            <h1 className="xt-ev-hero-title">{ev.title}</h1>
          </div>
        </div>
        <div className="xt-ev-hero-when">
          <Clock size={15} weight="bold" />
          {daysWord(daysFrom(ev.start))} · {fmtTime(ev.start)}
          {daysFrom(ev.start) === 0 && <span className="ink-3 w5">({fmtRelative(ev.start)})</span>}
          {mine && (
            <Badge tone="green" icon={Check}>
              مسجّل
            </Badge>
          )}
        </div>
      </motion.div>

      <motion.div {...fadeUp(1)}>
        <ListGroup>
          <ListRow icon={CalendarBlank} tone="blue" title={fmtFull(ev.start)} subtitle={`${fmtTime(ev.start)} – ${fmtTime(ev.end)}`} onPress={() => addToCalendar(ev)} accessory={<CalendarPlus size={18} className="c-tint" />} chevron={false} />
          <ListRow icon={MapPin} tone="teal" title={place.title} subtitle={place.sub} accessory={<ConceptTag label="تصوري" />} onPress={place.go} />
          <ListRow icon={Buildings} tone="indigo" title={organizerName(ev.organizer)} subtitle="الجهة المنظمة" />
        </ListGroup>
      </motion.div>

      <motion.section {...fadeUp(2)}>
        <SectionHeader title="عن الفعالية" />
        <Card>
          <p className="t-callout" style={{ color: 'var(--ink)' }}>
            {ev.description}
          </p>
        </Card>
      </motion.section>

      <motion.section {...fadeUp(3)}>
        <SectionHeader title="المقاعد" />
        <Card>
          <div className="row between" style={{ alignItems: 'flex-end' }}>
            <div>
              <div className="t-title2 num" style={{ color: left <= 5 ? 'var(--orange)' : 'var(--ink)' }}>
                {left}
              </div>
              <div className="t-footnote ink-3">{left === 0 ? 'اكتمل العدد' : seatsLeftWord(left)}</div>
            </div>
            <div className="t-footnote ink-2 num" style={{ textAlign: 'end' }}>
              {registeredText(taken)} من {ev.seats}
            </div>
          </div>
          <div style={{ marginTop: 12 }}>
            <ProgressBar value={taken / ev.seats} tone={left <= 5 ? 'orange' : 'blue'} height={8} />
          </div>
        </Card>
      </motion.section>

      <AnimatePresence initial={false}>
        {mine && (
          <motion.section key="ticket" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }}>
            <SectionHeader title="تذكرة الدخول" />
            <div className="xt-ticket">
              <div className="xt-ticket-qr">
                <QR text={`BPC CAMPUS PROTOTYPE — EVENT TICKET — ${ev.id} — ${STUDENT.id}`} size={92} />
              </div>
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="t-caption ink-3">اعرض الرمز عند الدخول</div>
                <div className="t-headline">{STUDENT.fullName}</div>
                <div className="t-footnote ink-2 num">
                  {STUDENT.id} · {fmtTime(ev.start)}
                </div>
                <div style={{ marginTop: 6 }}>
                  <DemoTag label="تذكرة تجريبية" />
                </div>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <div className="row" style={{ justifyContent: 'center' }}>
        <DemoTag label="بيانات الفعالية توضيحية" />
      </div>
    </Screen>
  )
}

