import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowsClockwise,
  CaretDown,
  CaretLeft,
  BellRinging,
  BookBookmark,
  BookOpenText,
  Books,
  CalendarPlus,
  Clock,
  Desktop,
  DoorOpen,
  GlobeHemisphereWest,
  IdentificationCard,
  Info,
  Lifebuoy,
  MagnifyingGlass,
  MapPin,
  MapTrifold,
  Moon,
  Phone,
  SpeakerSlash,
  Sun,
  UsersThree,
  X,
  Chalkboard,
  CheckCircle,
} from '@phosphor-icons/react'
import { nav, setFlag, useFlag } from '@/app/store'
import { useParams } from '@/app/route'
import {
  Badge,
  Button,
  Card,
  Chip,
  ConceptTag,
  DemoTag,
  EmptyState,
  IconTile,
  KeyValue,
  ListGroup,
  ListRow,
  OfficialTag,
  Pressable,
  ProgressBar,
  Screen,
  SearchField,
  SectionHeader,
  StatusDot,
  useNow,
  type ToneName,
} from '@/ui'
import { BUILDING_PHOTOS, PHOTO_CREDIT } from '@/data/photos'
import { buildingByNumber } from '@/data/campus'
import { normalize, plural } from '@/lib/arabic'
import { fmtDayMonth, fmtWeekday, addDays } from '@/lib/time'
import {
  CATALOG,
  LIB_DAYS_NOTE,
  LIB_OFFICIAL,
  LOANS,
  ROOM_SLOTS,
  SRC,
  STUDY_ROOMS,
  TOPIC_AR,
  TOPIC_TONE,
  bookById,
  dayAt,
  daysFrom,
  daysWord,
  libraryOpenSlot,
  libraryStatus,
  nextWorkdayOffsets,
  slotTaken,
  type Book,
  type BookTopic,
  type RoomBooking,
} from './data'
import { SourceLine, Stepper, fadeUp, openLink } from './parts'
import { openHref } from '@/features/services/shared'

/* ============================================================================
   LIBRARY — المكتبة المركزية (building 6).
   Hours, loan rules and services: OFFICIAL (Central Library page).
   Catalog, loans, study-room bookings: DEMO / concept.
   ========================================================================== */

const K_BOOKINGS = 'xt.lib.bookings'
const K_RENEWED = 'xt.lib.renewed'
const K_HOLDS = 'xt.lib.holds'
const K_NOTIFY = 'xt.lib.notify'

export const useBookings = () => useFlag<RoomBooking[]>(K_BOOKINGS, [])
const useRenewed = () => useFlag<string[]>(K_RENEWED, [])
const useHolds = () => useFlag<string[]>(K_HOLDS, [])
const useNotify = () => useFlag<string[]>(K_NOTIFY, [])

const openRoomSheet = () => nav.openSheet('xStudyRoom', { title: 'حجز غرفة مذاكرة' })
const openBook = (b: Book) => nav.openSheet('xBook', { title: 'تفاصيل الكتاب', id: b.id })

const books = (n: number) => plural(n, ['كتاب واحد', 'كتابان', 'كتب', 'كتاباً'])
const people = (n: number) => (n === 1 ? 'فردي' : plural(n, ['شخص واحد', 'شخصان', 'أشخاص', 'شخصاً']))
const slotLabel = (id: string) => ROOM_SLOTS.find((s) => s.id === id)?.label ?? id
const dayLabel = (offset: number) => (offset === 0 ? 'اليوم' : offset === 1 ? 'غداً' : fmtWeekday(dayAt(offset)))

/* ------------------------------- Book cover ------------------------------- */
export function BookCover({ book, size = 'md' }: { book: Book; size?: 'md' | 'lg' }) {
  const tone = TOPIC_TONE[book.topic]
  const word = book.lang === 'ar' ? book.title.split(' ').slice(0, 2).join(' ') : book.title.split(/[:—]/)[0]
  return (
    <span className={`xt-cover is-${size}`} style={{ ['--cv' as any]: `var(--${tone === 'blue' ? 'tint' : tone})` }} aria-hidden>
      <span className="xt-cover-spine" />
      <span className={['xt-cover-title', book.lang === 'en' ? 'en' : ''].join(' ')}>{word}</span>
      <span className="xt-cover-call num ltr">{book.call.split(' ')[0]}</span>
    </span>
  )
}

function Availability({ book }: { book: Book }) {
  if (book.available > 0)
    return (
      <Badge tone="green" icon={CheckCircle}>
        متاح {book.available} من {book.copies}
      </Badge>
    )
  return <Badge tone="orange">معار · يعود {book.dueBack ? fmtDayMonth(book.dueBack) : 'قريباً'}</Badge>
}

/* ============================== Library screen ============================ */
export function LibraryScreen() {
  const params = useParams<{ q?: string; room?: boolean }>()
  const [q, setQ] = useState(params.q ?? '')
  const [topic, setTopic] = useState<'all' | 'available' | BookTopic>('all')
  const [showAll, setShowAll] = useState(false)
  const now = useNow(30000)
  const status = libraryStatus(now)
  const bookings = useBookings()
  const renewed = useRenewed()
  const searchRef = useRef<HTMLDivElement>(null)
  const loansRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (params.room) {
      const t = window.setTimeout(openRoomSheet, 420)
      return () => window.clearTimeout(t)
    }
  }, [params.room])
  useEffect(() => {
    if (params.q) {
      setQ(params.q)
      const t = window.setTimeout(() => searchRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 450)
      return () => window.clearTimeout(t)
    }
  }, [params.q])

  const results = useMemo(() => {
    const nq = normalize(q)
    return CATALOG.filter((b) => {
      if (topic === 'available' && b.available === 0) return false
      if (topic !== 'all' && topic !== 'available' && b.topic !== topic) return false
      if (!nq) return true
      const hay = normalize([b.title, b.author, b.call, b.course ?? '', TOPIC_AR[b.topic]].join(' '))
      return hay.includes(nq) || nq.split(' ').filter((t) => t.length > 1).every((t) => hay.includes(t))
    })
  }, [q, topic])

  const collapsed = !showAll && !normalize(q) && topic === 'all' && results.length > 6

  const scrollTo = (el: HTMLElement | null, focus?: boolean) => {
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    if (focus) window.setTimeout(() => el?.querySelector('input')?.focus({ preventScroll: true }), 420)
  }

  const actions: { id: string; label: string; icon: typeof Books; run: () => void }[] = [
    { id: 'search', label: 'ابحث عن كتاب', icon: MagnifyingGlass, run: () => scrollTo(searchRef.current, true) },
    { id: 'room', label: 'احجز غرفة', icon: UsersThree, run: openRoomSheet },
    { id: 'loans', label: 'كتبي', icon: BookBookmark, run: () => scrollTo(loansRef.current) },
    { id: 'map', label: 'الموقع', icon: MapTrifold, run: () => nav.go('map', 'building', { id: 'b6' }) },
  ]

  const b6 = buildingByNumber(6)!
  const upcoming = [...bookings].sort((a, b) => a.dayOffset - b.dayOffset || a.slot.localeCompare(b.slot))

  return (
    <Screen title="المكتبة المركزية" subtitle="مصادر التعلم وقاعات المذاكرة والإعارة">
      {/* ------------------------------- hero ------------------------------- */}
      <motion.div {...fadeUp(0)}>
        <Pressable className="xt-lib-hero" onPress={() => nav.go('map', 'building', { id: 'b6' })} aria-label="المكتبة المركزية على الخريطة">
          <img src={BUILDING_PHOTOS.b6} alt="" className="xt-lib-hero-img" draggable={false} />
          <span className="xt-lib-hero-shade" />
          <span className="xt-lib-hero-credit">
            <OfficialTag source={PHOTO_CREDIT} compact />
          </span>
          <div className="xt-lib-hero-body">
            <span className={['xt-lib-status', status.open ? 'is-open' : 'is-closed'].join(' ')}>
              <StatusDot tone={status.open ? 'green' : 'red'} pulse={status.open} />
              {status.label}
            </span>
            <div className="xt-lib-hero-title">{status.title}</div>
            <div className="xt-lib-hero-sub">{status.sub} · حسب المواعيد المنشورة</div>
          </div>
        </Pressable>
      </motion.div>

      {/* --------------------------- quick actions -------------------------- */}
      <motion.div className="xt-actions" {...fadeUp(1)}>
        {actions.map((a) => (
          <Pressable key={a.id} className="xt-action" onPress={a.run} aria-label={a.label}>
            <span className="xt-action-icon">
              <a.icon size={23} weight="duotone" />
            </span>
            <span className="xt-action-label">{a.label}</span>
          </Pressable>
        ))}
      </motion.div>

      {/* ---------------------------- my bookings --------------------------- */}
      <AnimatePresence initial={false}>
        {upcoming.length > 0 && (
          <motion.div key="bookings" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            <ListGroup header="حجوزاتي في المكتبة">
              {upcoming.map((bk) => {
                const room = STUDY_ROOMS.find((r) => r.code === bk.room)!
                return (
                  <ListRow
                    key={bk.id}
                    icon={room.kind === 'quiet' ? SpeakerSlash : UsersThree}
                    tone="teal"
                    title={`${room.name} · ${room.code}`}
                    subtitle={`${dayLabel(bk.dayOffset)} ${fmtDayMonth(dayAt(bk.dayOffset))} · ${slotLabel(bk.slot)} · ${people(bk.people)}`}
                    accessory={
                      <Pressable
                        feedback="dim"
                        className="xt-row-x"
                        aria-label="إلغاء الحجز"
                        onPress={() =>
                          nav.alert({
                            title: 'إلغاء الحجز؟',
                            message: `${room.name} ${room.code} — ${dayLabel(bk.dayOffset)} ${slotLabel(bk.slot)}`,
                            actions: [
                              { label: 'تراجع', style: 'cancel' },
                              {
                                label: 'إلغاء الحجز',
                                style: 'destructive',
                                onPress: () => {
                                  setFlag(K_BOOKINGS, bookings.filter((x) => x.id !== bk.id))
                                  nav.toast({ title: 'أُلغي الحجز', body: 'أصبح الوقت متاحاً لغيرك.', tone: 'info' })
                                },
                              },
                            ],
                          })
                        }
                      >
                        <X size={14} weight="bold" />
                      </Pressable>
                    }
                  />
                )
              })}
            </ListGroup>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---------------------------- borrowed books ------------------------ */}
      <motion.section {...fadeUp(2)} ref={loansRef} className="xt-anchor">
        <SectionHeader title="كتبي المستعارة" sub={`${LOANS.length} من ${books(LIB_OFFICIAL.loan.books)} — الحد الأقصى للطلبة المنتظمين`} />
        <div className="col" style={{ gap: 10 }}>
          {LOANS.map((l) => {
            const book = bookById(l.bookId)!
            const isRenewed = renewed.includes(book.id)
            const due = isRenewed ? addDays(l.due, LIB_OFFICIAL.loan.days) : l.due
            const left = daysFrom(due)
            const total = Math.max(1, daysFrom(due, l.borrowed))
            const used = 1 - left / total
            const soon = left <= 3
            return (
              <Card key={l.bookId} className="xt-loan">
                <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
                  <Pressable feedback="scale" onPress={() => openBook(book)} aria-label={book.title}>
                    <BookCover book={book} />
                  </Pressable>
                  <div className="grow">
                    <div className={['t-subhead w6 clamp-2', book.lang === 'en' ? 'en xt-en-start' : ''].join(' ')}>{book.title}</div>
                    <div className={['t-caption ink-3 ellipsis', book.lang === 'en' ? 'en xt-en-start' : ''].join(' ')}>{book.author}</div>
                    <div className="row between" style={{ marginTop: 8 }}>
                      <span className={['xt-due t-footnote w6', soon ? 'c-orange' : ''].join(' ')}>
                        <Clock size={13} weight="bold" />
                        الإرجاع {daysWord(left)} · {fmtDayMonth(due)}
                      </span>
                      {isRenewed && <Badge tone="slate">جُدّدت</Badge>}
                    </div>
                    <div style={{ marginTop: 7 }}>
                      <ProgressBar value={used} tone={soon ? 'orange' : 'blue'} height={5} />
                    </div>
                  </div>
                </div>
                <div className="row" style={{ gap: 8, marginTop: 12 }}>
                  <Button
                    size="sm"
                    variant={isRenewed ? 'gray' : 'tinted'}
                    icon={ArrowsClockwise}
                    disabled={isRenewed}
                    onPress={() =>
                      nav.alert({
                        title: 'طلب تجديد الإعارة',
                        message: `يمكن التجديد مرة واحدة فقط قبل انتهاء مدة الإعارة (حسب ضوابط المكتبة، ويتم حالياً من كاونتر الإعارة). سيمتد موعد الإرجاع ${LIB_OFFICIAL.loan.days} يوماً.`,
                        actions: [
                          { label: 'إلغاء', style: 'cancel' },
                          {
                            label: 'تجديد',
                            style: 'primary',
                            onPress: () => {
                              setFlag(K_RENEWED, [...renewed, book.id])
                              nav.toast({ title: 'تم تجديد الإعارة (تصور)', body: `موعد الإرجاع الجديد: ${fmtDayMonth(addDays(l.due, LIB_OFFICIAL.loan.days))}`, tone: 'success' })
                            },
                          },
                        ],
                      })
                    }
                  >
                    {isRenewed ? 'استُخدم التجديد' : 'تجديد'}
                  </Button>
                  <Button size="sm" variant="gray" icon={MapPin} onPress={() => openBook(book)}>
                    التفاصيل
                  </Button>
                  <span className="grow" />
                  <DemoTag label="تجريبي" />
                </div>
              </Card>
            )
          })}
        </div>
      </motion.section>

      {/* ------------------------------ catalog ----------------------------- */}
      <motion.section {...fadeUp(3)} ref={searchRef} className="xt-anchor">
        <SectionHeader title="البحث في الفهرس" sub={`${plural(CATALOG.length, ['عنوان واحد', 'عنوانان', 'عناوين', 'عنواناً'])} في فهرس تجريبي · ${LIB_OFFICIAL.classification}`} />
        <SearchField value={q} onChange={setQ} placeholder="العنوان، المؤلف، رقم الطلب أو المقرر" />
        <div className="hscroll xt-chips">
          <Chip selected={topic === 'all'} onPress={() => setTopic('all')}>
            الكل
          </Chip>
          <Chip selected={topic === 'available'} onPress={() => setTopic('available')} icon={CheckCircle}>
            متاح الآن
          </Chip>
          {(Object.keys(TOPIC_AR) as BookTopic[]).map((t) => (
            <Chip key={t} selected={topic === t} onPress={() => setTopic(t)}>
              {TOPIC_AR[t]}
            </Chip>
          ))}
        </div>
        {results.length ? (
          <div className="list-group">
            {(collapsed ? results.slice(0, 5) : results).map((b) => (
              <Pressable key={b.id} feedback="none" className="list-row is-pressable xt-book-row" onPress={() => openBook(b)}>
                <BookCover book={b} />
                <div className="list-row-main" style={{ alignItems: 'flex-start' }}>
                  <div className="list-row-text">
                    <div className={['list-row-title clamp-2', b.lang === 'en' ? 'en xt-en-start' : ''].join(' ')}>{b.title}</div>
                    <div className={['list-row-sub ellipsis', b.lang === 'en' ? 'en xt-en-start' : ''].join(' ')}>{b.author}</div>
                    <div className="xt-book-meta">
                      <span className="num ltr">{b.call}</span>
                      <i />
                      <span>
                        {b.floor} — رف {b.shelf}
                      </span>
                    </div>
                    <div style={{ marginTop: 6 }}>
                      <Availability book={b} />
                    </div>
                  </div>
                  <CaretLeft className="list-row-chev" size={15} weight="bold" style={{ alignSelf: 'center' }} />
                </div>
              </Pressable>
            ))}
            {collapsed && (
              <Pressable feedback="none" className="list-row is-pressable xt-more-row" onPress={() => setShowAll(true)}>
                <span className="grow">عرض كل العناوين ({results.length})</span>
                <CaretDown size={15} weight="bold" />
              </Pressable>
            )}
          </div>
        ) : (
          <Card>
            <EmptyState icon={BookOpenText} title="لا توجد نتائج" message="جرّب اسم المؤلف أو رقم المقرر مثل COE351، أو اسأل موظف الخدمة المرجعية." />
          </Card>
        )}
        <div className="row" style={{ gap: 6, marginTop: 8 }}>
          <DemoTag label="الفهرس والتوفر تجريبي" />
          <ConceptTag label="مواقع الرفوف تصورية" />
        </div>
      </motion.section>

      {/* --------------------------- hours (official) ----------------------- */}
      <motion.section {...fadeUp(4)}>
        <SectionHeader title="مواعيد الدوام" />
        <Card className="xt-hours">
          {[LIB_OFFICIAL.morning, LIB_OFFICIAL.evening].map((s, i) => {
            const on = libraryOpenSlot(now) === (i === 0 ? 'morning' : 'evening')
            return (
              <div key={i} className={['xt-hours-row', on ? 'is-now' : ''].join(' ')}>
                <IconTile icon={i === 0 ? Sun : Moon} tone={i === 0 ? 'gold' : 'indigo'} size={36} />
                <div className="grow">
                  <div className="t-subhead w6">{s.label}</div>
                  <div className="t-title3 w7 num">{s.text}</div>
                </div>
                {on && <Badge tone="green">الآن</Badge>}
              </div>
            )
          })}
          <div className="xt-hours-foot">
            <OfficialTag source="صفحة المكتبة المركزية — bpc.edu.sa" />
            <span className="t-caption ink-3">{LIB_DAYS_NOTE}</span>
          </div>
        </Card>
        <div style={{ marginTop: 10 }}>
          <ListGroup>
            <ListRow
              icon={Phone}
              tone="green"
              title="هاتف المكتبة"
              subtitle={
                <span>
                  <span className="num ltr">{LIB_OFFICIAL.phone}</span> · تحويلة <span className="num">{LIB_OFFICIAL.ext}</span>
                </span>
              }
              accessory={<OfficialTag compact />}
              onPress={() =>
                nav.alert({
                  title: `${LIB_OFFICIAL.phone} · تحويلة ${LIB_OFFICIAL.ext}`,
                  message: `المكتبة المركزية — السنترال\nمنشور على صفحة المكتبة بالصيغة القديمة: ${LIB_OFFICIAL.phonePublished} تحويلة ${LIB_OFFICIAL.ext}.`,
                  actions: [
                    { label: 'إلغاء', style: 'cancel' },
                    { label: 'دليل التواصل', onPress: () => nav.push('directory', { focus: 'library-phone' }) },
                    { label: 'اتصال', style: 'primary', onPress: () => openHref(LIB_OFFICIAL.tel) },
                  ],
                })
              }
            />
            <ListRow icon={MapPin} tone="blue" title={`مبنى ${b6.number} — ${b6.name}`} subtitle="الإعارة والاستقبال · الدور الأرضي 6001" accessory={<ConceptTag label="تصوري" />} onPress={() => nav.go('map', 'place', { id: 'library' })} />
          </ListGroup>
        </div>
      </motion.section>

      {/* --------------------------- loan rules ----------------------------- */}
      <motion.section {...fadeUp(5)}>
        <SectionHeader title="شروط الإعارة" sub="للطلبة المنتظمين" />
        <Card>
          <KeyValue
            rows={[
              { label: 'عدد الكتب', value: books(LIB_OFFICIAL.loan.books) },
              { label: 'مدة الإعارة', value: `${LIB_OFFICIAL.loan.days} يوماً` },
              { label: 'التجديد', value: 'مرة واحدة قبل انتهاء المدة', hint: 'شخصياً من كاونتر الإعارة' },
              { label: 'غرامة التأخير', value: `${LIB_OFFICIAL.finePerDay} ريال يومياً لكل مجلد`, hint: `حتى ${LIB_OFFICIAL.fineCapDays} يوماً، ثم ${LIB_OFFICIAL.finePerMonthAfter} ريالاً عن كل شهر تأخير بعدها` },
            ]}
          />
          <Pressable feedback="dim" className="xt-inline-note" onPress={() => nav.present('digitalId')}>
            <IdentificationCard size={18} weight="duotone" />
            <span className="grow">إبراز البطاقة الجامعية شرط لإتمام الإعارة — اعرض بطاقتك الرقمية</span>
          </Pressable>
          <div style={{ marginTop: 10 }}>
            <SourceLine label={SRC.library.label} url={SRC.library.url} />
          </div>
        </Card>
      </motion.section>

      {/* ----------------------------- services ----------------------------- */}
      <motion.section {...fadeUp(6)}>
        <SectionHeader title="خدمات المكتبة" />
        <div className="grid-2">
          {(
            [
              { icon: BookOpenText, tone: 'blue', label: 'الاطلاع العام' },
              { icon: Lifebuoy, tone: 'teal', label: 'المرجعية والإرشادية' },
              { icon: GlobeHemisphereWest, tone: 'indigo', label: 'الإنترنت' },
              { icon: Books, tone: 'gold', label: 'الإعارة' },
            ] as { icon: typeof Books; tone: ToneName; label: string }[]
          ).map((s) => (
            <div key={s.label} className="xt-svc">
              <IconTile icon={s.icon} tone={s.tone} size={32} />
              <span className="t-footnote w6">{s.label}</span>
            </div>
          ))}
        </div>
        <div className="row between" style={{ marginTop: 8 }}>
          <OfficialTag source="خدمات المستفيدين — صفحة المكتبة" />
        </div>
        <div style={{ marginTop: 14 }}>
          <ListGroup header={<span className="row" style={{ gap: 6 }}>المرافق داخل المبنى <ConceptTag label="تصوري" /></span>}>
            <ListRow icon={UsersThree} tone="teal" title="غرف مذاكرة جماعية" subtitle="الدور الأول · 6102 و 6103 — قابلة للحجز" onPress={openRoomSheet} />
            <ListRow icon={SpeakerSlash} tone="slate" title="المنطقة الهادئة" subtitle="الدور الأول · 6104 — مقاعد فردية" onPress={openRoomSheet} />
            <ListRow icon={Desktop} tone="indigo" title="أجهزة البحث" subtitle="الدور الأرضي · 6003" onPress={() => nav.go('map', 'floorPlan', { building: 6, level: 0, highlight: '6003' })} />
            <ListRow icon={Chalkboard} tone="gold" title="قاعة المراجع" subtitle="الدور الأرضي · 6002" onPress={() => nav.go('map', 'floorPlan', { building: 6, level: 0, highlight: '6002' })} />
          </ListGroup>
        </div>
      </motion.section>

      {/* ------------------------- digital resources ------------------------ */}
      <motion.section {...fadeUp(7)}>
        <ListGroup header="المصادر الرقمية" footer="تظهر هنا الروابط المنشورة رسمياً فقط. ورد ذكر خدمات المكتبة الرقمية السعودية في صفحة المكتبة دون رابط.">
          <ListRow
            icon={GlobeHemisphereWest}
            tone="green"
            title="المكتبة الرقمية السعودية"
            subtitle="الرابط بانتظار اعتماد البيانات الرسمية"
            onPress={() =>
              nav.alert({
                title: 'المكتبة الرقمية السعودية',
                message: 'تذكر صفحة المكتبة الرسمية «الدخول لخدمات المكتبة الرقمية السعودية» دون نشر رابط أو طريقة دخول. يُضاف الرابط هنا عند اعتماده من المكتبة.',
                actions: [{ label: 'حسناً', style: 'primary' }],
              })
            }
          />
          <ListRow icon={Desktop} tone="blue" title={<span className="en">Blackboard</span>} subtitle="منصة التعلم الإلكتروني" accessory={<OfficialTag compact />} onPress={() => openLink('منصة Blackboard', SRC.blackboard.url)} />
          <ListRow icon={Info} tone="slate" title="صفحة المكتبة على موقع الكليات" subtitle="الرؤية والأقسام وشروط الإعارة" accessory={<OfficialTag compact />} onPress={() => openLink('صفحة المكتبة المركزية', SRC.library.url)} />
        </ListGroup>
      </motion.section>
    </Screen>
  )
}

/* ============================== Book sheet ================================ */
export function BookSheet() {
  const { id } = useParams<{ id: string }>()
  const book = bookById(id)
  const holds = useHolds()
  const notify = useNotify()
  if (!book) return <EmptyState icon={Books} title="الكتاب غير موجود" />
  const held = holds.includes(book.id)
  const notified = notify.includes(book.id)
  const loansNow = LOANS.length + holds.length
  const atLimit = !held && loansNow >= LIB_OFFICIAL.loan.books
  const onLoan = LOANS.some((l) => l.bookId === book.id)

  return (
    <div className="col" style={{ gap: 16 }}>
      <div className="row" style={{ gap: 14, alignItems: 'flex-start' }}>
        <BookCover book={book} size="lg" />
        <div className="grow">
          <div className={['t-headline', book.lang === 'en' ? 'en xt-en-start' : ''].join(' ')}>{book.title}</div>
          <div className={['t-footnote ink-2', book.lang === 'en' ? 'en xt-en-start' : ''].join(' ')}>{book.author}</div>
          <div className="xt-book-meta" style={{ color: 'var(--ink-3)' }}>
            <span>{TOPIC_AR[book.topic]}</span>
            <i />
            <span className="num">{book.year}</span>
            {book.edition && (
              <>
                <i />
                <span className="en">{book.edition}</span>
              </>
            )}
          </div>
          <div style={{ marginTop: 8 }}>{onLoan ? <Badge tone="blue">معار لك حالياً</Badge> : <Availability book={book} />}</div>
        </div>
      </div>

      <div className="list-group">
        <div className="list-row">
          <IconTile icon={BookBookmark} tone="gold" size={30} />
          <div className="list-row-main">
            <div className="list-row-text">
              <div className="list-row-title">رقم الطلب</div>
              <div className="list-row-sub">تصنيف ديوي العشري</div>
            </div>
            <span className="list-row-value num ltr" style={{ color: 'var(--ink)', fontWeight: 600 }}>
              {book.call}
            </span>
          </div>
        </div>
        <div className="list-row">
          <IconTile icon={MapPin} tone="blue" size={30} />
          <div className="list-row-main">
            <div className="list-row-text">
              <div className="list-row-title">
                {book.floor} — رف {book.shelf}
              </div>
              <div className="list-row-sub">مبنى 6 · بجوار القاعة {book.room}</div>
            </div>
            <ConceptTag label="تصوري" />
          </div>
        </div>
        {book.course && (
          <Pressable
            feedback="none"
            className="list-row is-pressable"
            onPress={() => {
              nav.closeSheet()
              nav.push('course', { code: book.course })
            }}
          >
            <IconTile icon={Chalkboard} tone="indigo" size={30} />
            <div className="list-row-main">
              <div className="list-row-text">
                <div className="list-row-title">مرجع مقترح لمقرر</div>
                <div className="list-row-sub num">{book.course}</div>
              </div>
            </div>
          </Pressable>
        )}
      </div>

      <div className="col" style={{ gap: 8 }}>
        {onLoan ? (
          <Button full variant="tinted" icon={CheckCircle} onPress={() => nav.toast({ title: 'هذا الكتاب معك حالياً', body: 'راجع موعد الإرجاع في «كتبي المستعارة».', tone: 'info' })}>
            معار لك حالياً
          </Button>
        ) : book.available > 0 ? (
          <Button
            full
            size="lg"
            icon={held ? CheckCircle : CalendarPlus}
            variant={held ? 'tinted' : 'filled'}
            disabled={atLimit}
            onPress={() => {
              if (held) {
                setFlag(K_HOLDS, holds.filter((x) => x !== book.id))
                nav.toast({ title: 'أُلغي حجز النسخة', tone: 'info' })
              } else {
                setFlag(K_HOLDS, [...holds, book.id])
                nav.toast({ title: 'حُجزت نسخة لك (تصور)', body: 'استلمها من كاونتر الإعارة خلال يومين مع بطاقتك الجامعية.', tone: 'success' })
              }
            }}
          >
            {held ? 'محجوز لك — إلغاء الحجز' : 'احجز نسخة للاستلام'}
          </Button>
        ) : (
          <Button
            full
            size="lg"
            variant={notified ? 'tinted' : 'filled'}
            icon={BellRinging}
            onPress={() => {
              setFlag(K_NOTIFY, notified ? notify.filter((x) => x !== book.id) : [...notify, book.id])
              nav.toast(notified ? { title: 'أُلغي التنبيه', tone: 'info' } : { title: 'سننبهك عند توفر نسخة', body: book.dueBack ? `الإرجاع المتوقع ${fmtDayMonth(book.dueBack)}` : undefined, tone: 'success' })
            }}
          >
            {notified ? 'سننبهك عند توفره' : 'نبّهني عند توفره'}
          </Button>
        )}
        {atLimit && <div className="t-caption c-orange" style={{ textAlign: 'center' }}>وصلت إلى الحد الأقصى ({books(LIB_OFFICIAL.loan.books)}) — أرجع كتاباً أولاً.</div>}
        <Button
          full
          variant="gray"
          icon={MapTrifold}
          onPress={() => {
            nav.closeSheet()
            nav.go('map', 'floorPlan', { building: 6, level: 0, highlight: book.room })
          }}
        >
          عرض الرف على مخطط الدور
        </Button>
      </div>
      <div className="row" style={{ gap: 6, justifyContent: 'center' }}>
        <DemoTag label="بيانات الفهرس تجريبية" />
      </div>
    </div>
  )
}

/* =========================== Study room sheet ============================= */
export function StudyRoomSheet() {
  const bookings = useBookings()
  const [room, setRoom] = useState(STUDY_ROOMS[0].code)
  const days = useMemo(() => nextWorkdayOffsets(3), [])
  const [day, setDay] = useState(days[0])
  const [slot, setSlot] = useState<string | null>(null)
  const [people, setPeople] = useState(3)
  const [saving, setSaving] = useState(false)
  const r = STUDY_ROOMS.find((x) => x.code === room)!
  const now = new Date()

  useEffect(() => {
    setSlot(null)
    setPeople((p) => Math.min(Math.max(p, r.kind === 'quiet' ? 1 : 2), r.capacity))
  }, [room, day, r.kind, r.capacity])

  const mine = (s: string) => bookings.some((b) => b.room === room && b.dayOffset === day && b.slot === s)
  const past = (h: number) => day === 0 && h * 60 + 59 <= now.getHours() * 60 + now.getMinutes()

  const confirm = () => {
    if (!slot) return
    setSaving(true)
    window.setTimeout(() => {
      const id = `bk-${Date.now()}`
      setFlag(K_BOOKINGS, [...bookings, { id, room, dayOffset: day, slot, people: r.kind === 'quiet' ? 1 : people }])
      nav.closeSheet()
      nav.toast({ title: 'تم الحجز (تصور)', body: `${r.name} ${r.code} — ${dayLabel(day)} ${slotLabel(slot)} لمدة ساعة`, tone: 'success' })
    }, 650)
  }

  return (
    <div className="col" style={{ gap: 16 }}>
      <div className="xt-room-cards">
        {STUDY_ROOMS.map((x) => (
          <Pressable key={x.code} className={['xt-room-card', x.code === room ? 'is-active' : ''].join(' ')} onPress={() => setRoom(x.code)} aria-pressed={x.code === room}>
            {x.kind === 'quiet' ? <SpeakerSlash size={22} weight="duotone" /> : <UsersThree size={22} weight="duotone" />}
            <b className="num">{x.code}</b>
            <span>{x.kind === 'quiet' ? 'هادئة · فردي' : `جماعية · حتى ${x.capacity}`}</span>
          </Pressable>
        ))}
      </div>
      <div className="t-caption ink-3" style={{ marginTop: -8 }}>
        {r.features.join(' · ')}
      </div>

      <div className="field">
        <span className="field-label">اليوم</span>
        <div className="row" style={{ gap: 8 }}>
          {days.map((d) => (
            <Chip key={d} selected={day === d} onPress={() => setDay(d)}>
              {dayLabel(d)} <span className="num">{dayAt(d).getDate()}</span>
            </Chip>
          ))}
        </div>
      </div>

      <div className="field">
        <span className="field-label">الوقت — ساعة واحدة ضمن الدوام الصباحي أو المسائي</span>
        <div className="xt-slots">
          {ROOM_SLOTS.map((s) => {
            const taken = slotTaken(room, day, s.id) || past(s.h)
            const isMine = mine(s.id)
            const on = slot === s.id
            return (
              <button key={s.id} disabled={taken || isMine} className={['xt-slot', on ? 'is-on' : '', taken ? 'is-taken' : '', isMine ? 'is-mine' : '', s.evening ? 'is-evening' : ''].join(' ')} onClick={() => setSlot(s.id)} aria-pressed={on}>
                <span className="num">{s.label}</span>
                <small>{isMine ? 'محجوز لك' : taken ? (past(s.h) ? 'انتهى' : 'محجوز') : s.evening ? 'مسائي' : 'متاح'}</small>
              </button>
            )
          })}
        </div>
      </div>

      {r.kind === 'group' && (
        <div className="row between">
          <div>
            <div className="t-subhead w6">عدد الأشخاص</div>
            <div className="t-caption ink-3">السعة القصوى {r.capacity}</div>
          </div>
          <Stepper value={people} min={2} max={r.capacity} onChange={setPeople} label="عدد الأشخاص" />
        </div>
      )}

      <Button full size="lg" icon={DoorOpen} disabled={!slot} loading={saving} onPress={confirm}>
        {slot ? `احجز ${dayLabel(day)} · ${slotLabel(slot)}` : 'اختر وقتاً متاحاً'}
      </Button>
      <div className="row wrap" style={{ gap: 6, justifyContent: 'center' }}>
        <ConceptTag label="الغرف وأرقامها تصورية" />
        <DemoTag label="الحجز تصور — لا يوجد نظام حجز رسمي معلن" />
      </div>
    </div>
  )
}
