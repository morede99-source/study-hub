import { useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import type { Icon } from '@phosphor-icons/react'
import {
  Phone,
  EnvelopeSimple,
  WhatsappLogo,
  MapPin,
  CalendarPlus,
  Megaphone,
  Star,
  Globe,
  CalendarStar,
  Exam,
  AddressBook,
  Lightning,
  NavigationArrow,
  Question,
  CalendarCheck,
  Info,
  TreeStructure,
  CaretLeft,
  Camera,
} from '@phosphor-icons/react'
import { useParams } from '@/app/route'
import { nav, setFlag, store } from '@/app/store'
import { Button, Card, ConceptTag, DemoTag, EmptyState, IconTile, ListGroup, ListRow, Notice, OfficialTag, Pressable, Screen, useNow } from '@/ui'
import { FloorPlanSVG } from '@/components/FloorPlan'
import { buildingByNumber, levelName, placeById, roomByCode } from '@/data/campus'
import { BUILDING_PHOTOS, PHOTO_CREDIT } from '@/data/photos'
import { FLAG, SOURCES, contactById, deptById, faqById, hoursRows, type Booking, type Department, type SourceKey } from './data'
import { ContactRows, OpenStatus, SourceList, Src, confirmContact, runLink, useBookings, useOpenState, Bullets } from './shared'
import { fmtBooking } from './Sheets'

const PRIMARY_ICON: Record<string, Icon> = { complaint: Megaphone, rating: Star, web: Globe, events: CalendarStar, exams: Exam, directory: AddressBook }

function openBooking(d: Department) {
  nav.openSheet('svcBook', { title: 'حجز موعد', deptId: d.id })
}

export function DepartmentScreen() {
  const { id, book } = useParams<{ id: string; book?: boolean }>()
  const d = deptById(id)
  useEffect(() => {
    if (d && book && d.bookable) {
      const t = window.setTimeout(() => openBooking(d), 420)
      return () => window.clearTimeout(t)
    }
  }, [d, book])
  if (!d)
    return (
      <Screen title="الإدارة">
        <EmptyState icon={Question} title="الإدارة غير موجودة" message="تحقق من الرابط أو ارجع إلى خدمات الطلاب." action={<Button variant="tinted" onPress={() => nav.pop()}>رجوع</Button>} />
      </Screen>
    )
  return <DepartmentView d={d} />
}

function DepartmentView({ d }: { d: Department }) {
  const place = placeById(d.placeId)
  const room = place?.room ? roomByCode(place.room) : undefined
  const b = place ? buildingByNumber(place.building) : undefined
  const photo = b ? BUILDING_PHOTOS[b.id] : undefined
  const bookings = useBookings()
  const now = useNow(30000).getTime()
  const upcoming = useMemo(() => bookings.filter((x) => x.deptId === d.id && x.at > now).sort((a, b2) => a.at - b2.at), [bookings, d.id, now])
  const st = useOpenState(d.hours)

  const phone = d.contacts.map(contactById).find((c) => c && (c.kind === 'phone' || c.kind === 'mobile'))
  const email = d.contacts.map(contactById).find((c) => c && c.kind === 'email')
  const fallbackPhone = contactById('main-phone')!
  const fallbackEmail = contactById('info-email')!
  const wa = contactById('whatsapp')!

  const actions: { key: string; label: string; icon: Icon; run: () => void; hint?: boolean }[] = [
    {
      key: 'call',
      label: 'اتصال',
      icon: Phone,
      hint: !phone,
      run: () => (phone ? confirmContact(phone, d.short) : confirmContact(fallbackPhone, `لا يوجد رقم مباشر منشور لـ«${d.short}». الاتصال بالرقم الرئيسي للكليات.`)),
    },
    {
      key: 'mail',
      label: 'بريد',
      icon: EnvelopeSimple,
      hint: !email,
      run: () => (email ? confirmContact(email, d.short) : confirmContact(fallbackEmail, `لا يوجد بريد مباشر منشور لـ«${d.short}». المراسلة عبر البريد الرسمي للكليات.`)),
    },
    { key: 'wa', label: 'واتساب', icon: WhatsappLogo, hint: true, run: () => confirmContact(wa, 'واتساب الكليات العام (منشور في بوابة SIS) — ليس رقماً خاصاً بهذه الإدارة.') },
    { key: 'map', label: 'الموقع', icon: MapPin, run: () => nav.go('map', 'place', { id: d.placeId }) },
    d.bookable
      ? { key: 'book', label: 'موعد', icon: CalendarPlus, run: () => openBooking(d) }
      : { key: 'primary', label: d.primary?.label ?? 'المزيد', icon: PRIMARY_ICON[d.primary?.icon ?? 'directory'] ?? AddressBook, run: () => (d.primary ? runLink(d.primary) : nav.push('directory')) },
  ]

  const sources: SourceKey[] = [d.nameSource, d.officialNote?.source, d.units?.source, d.hours.source, ...d.contacts.map((c) => contactById(c)?.source)].filter(Boolean) as SourceKey[]
  const faqs = d.faqs.map(faqById).filter(Boolean)

  const cancel = (bk: Booking) =>
    nav.alert({
      title: 'إلغاء الموعد؟',
      message: `${d.short}\n${fmtBooking(bk.at)}`,
      actions: [
        { label: 'تراجع', style: 'cancel' },
        {
          label: 'إلغاء الموعد',
          style: 'destructive',
          onPress: () => {
            const prev: Booking[] = store.get().flags[FLAG.bookings] ?? []
            setFlag(FLAG.bookings, prev.filter((x) => x.id !== bk.id))
            nav.toast({ title: 'تم إلغاء الموعد', tone: 'info' })
          },
        },
      ],
    })

  return (
    <Screen title={d.short} compact>
      {/* ------------------------------ Hero ------------------------------ */}
      <motion.div className="svc-hero" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <IconTile icon={d.icon} tone={d.tone} size={64} solid />
        <h1 className="t-title2 svc-hero-name">{d.name}</h1>
        <div className="en t-footnote ink-3">{d.nameEn}</div>
        {d.aka && <div className="t-caption ink-3 svc-hero-aka">{d.aka}</div>}
        {d.office && (
          <div className="svc-hero-office">
            <MapPin size={13} weight="fill" />
            <span>{d.office}</span>
          </div>
        )}
        <div className="t-footnote ink-2 svc-hero-parent">
          <TreeStructure size={14} weight="duotone" />
          <span>{d.parent}</span>
        </div>
        <div className="row wrap center" style={{ gap: 6 }}>
          {d.nameOfficial && d.nameSource ? <OfficialTag source={SOURCES[d.nameSource].label} compact /> : <DemoTag label="مسمّى توضيحي" />}
          <ConceptTag label="الموقع تصوري" />
        </div>
        <div className={['svc-hero-status', st.open ? 'is-open' : ''].join(' ')}>
          <OpenStatus hours={d.hours} detail size="md" />
          {!d.hours.official && <span className="svc-hero-status-tag">تجريبي</span>}
        </div>
      </motion.div>

      {/* ---------------------------- Actions ----------------------------- */}
      <div className="svc-actions" role="toolbar" aria-label="إجراءات">
        {actions.map((a) => (
          <Pressable key={a.key} className={`svc-action svc-action-${a.key}`} onPress={a.run} aria-label={a.label}>
            <a.icon size={22} weight="fill" />
            <span>{a.label}</span>
          </Pressable>
        ))}
      </div>

      {/* ------------------------- Upcoming booking ------------------------ */}
      {upcoming.map((bk) => (
        <motion.div key={bk.id} className="svc-booked" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
          <div className="row" style={{ gap: 12 }}>
            <span className="svc-booked-icon">
              <CalendarCheck size={22} weight="fill" />
            </span>
            <div className="grow">
              <div className="t-caption w6 c-green">موعدك القادم</div>
              <div className="t-headline">{fmtBooking(bk.at)}</div>
              <div className="t-footnote ink-2">
                {bk.reason} · {bk.mode === 'remote' ? 'اتصال مرئي' : room ? `حضوري · ${room.code}` : 'حضوري'}
              </div>
            </div>
          </div>
          <div className="row" style={{ gap: 8, marginTop: 12 }}>
            <Button size="sm" variant="tinted" icon={CalendarPlus} onPress={() => nav.toast({ title: 'أُضيف إلى التقويم', body: `${d.short} · ${fmtBooking(bk.at)}`, tone: 'success' })}>
              إضافة للتقويم
            </Button>
            <Button size="sm" variant="gray" onPress={() => cancel(bk)}>
              إلغاء
            </Button>
          </div>
        </motion.div>
      ))}

      {/* -------------------------- What they do -------------------------- */}
      <Card>
        <div className="row between" style={{ marginBottom: 10 }}>
          <h2 className="t-headline">بماذا نساعدك</h2>
          <DemoTag label="وصف توضيحي" />
        </div>
        <Bullets items={d.helps} />
        {d.officialNote && (
          <div className="svc-official">
            <div className={d.officialNote.quote ? 'svc-quote' : 't-footnote'}>{d.officialNote.quote ? `«${d.officialNote.text}»` : d.officialNote.text}</div>
            {d.officialNote.ref && <div className="t-caption ink-3 svc-official-ref">{d.officialNote.ref}</div>}
            <Src k={d.officialNote.source} />
          </div>
        )}
        {d.units && (
          <div className="svc-official">
            <div className="t-caption w6 ink-3" style={{ marginBottom: 6 }}>
              {d.id === 'registration' ? 'تتبعها' : 'أقسامها'}
            </div>
            <div className="row wrap" style={{ gap: 6 }}>
              {d.units.items.map((u) => (
                <span key={u} className="svc-unit">
                  {u}
                </span>
              ))}
            </div>
            <div style={{ marginTop: 8 }}>
              <Src k={d.units.source} />
            </div>
          </div>
        )}
      </Card>

      {/* ---------------------------- Shortcuts --------------------------- */}
      {d.links && d.links.length > 0 && (
        <ListGroup header="اختصارات">
          {d.links.map((l) => (
            <ListRow key={l.label} icon={Lightning} tone={d.tone} title={l.label} subtitle={l.sub} onPress={() => runLink(l)} />
          ))}
        </ListGroup>
      )}

      {/* ----------------------------- Location --------------------------- */}
      {place && b && (
        <section>
          <div className="list-header row between">
            <span>الموقع</span>
            <ConceptTag />
          </div>
          <Card className="svc-loc" padded={false}>
            {photo && (
              <Pressable feedback="none" className="svc-loc-photo" onPress={() => nav.go('map', 'building', { id: b.id })} aria-label={`صورة ${b.name}`}>
                <img src={photo} alt="" draggable={false} />
                <span className="svc-loc-photo-shade" aria-hidden />
                <span className="svc-loc-photo-credit">
                  <Camera size={12} weight="fill" />
                  {PHOTO_CREDIT}
                </span>
                <span className="svc-loc-photo-name">{b.name}</span>
              </Pressable>
            )}
            <Pressable feedback="none" className="svc-loc-main" onPress={() => nav.go('map', 'place', { id: place.id })} aria-label="عرض الموقع على الخريطة">
              <div className="svc-loc-plan">
                <FloorPlanSVG building={b.number} level={place.level} highlight={place.room} compact />
              </div>
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="t-subhead w6">مبنى {b.number} · {b.short.replace(/^مبنى\s+/, '')}</div>
                <div className="t-footnote ink-2">{levelName(place.level)}</div>
                {room && (
                  <div className="svc-loc-room">
                    <span className="t-caption ink-3">{room.kind === 'lecture' ? 'القاعة' : 'المكتب'}</span>
                    <span className="num w7">{room.code}</span>
                  </div>
                )}
              </div>
              <CaretLeft size={15} weight="bold" className="list-row-chev" />
            </Pressable>
            <div className="svc-loc-actions">
              <Button size="sm" variant="tinted" icon={MapPin} onPress={() => nav.go('map', 'place', { id: place.id })}>
                عرض على الخريطة
              </Button>
              {room && (
                <Button size="sm" variant="gray" icon={NavigationArrow} onPress={() => nav.present('wayfinding', { code: room.code })}>
                  الاتجاهات
                </Button>
              )}
            </div>
          </Card>
        </section>
      )}

      {/* ------------------------------ Hours ----------------------------- */}
      <ListGroup
        header={
          <span className="row" style={{ gap: 6 }}>
            أوقات العمل {d.hours.official ? <Src k={d.hours.source!} compact /> : <DemoTag label="تجريبي" />}
          </span>
        }
        footer={d.hours.note ?? (d.hours.official ? undefined : 'لم تنشر الكليات أوقات عمل هذه الجهة؛ الأوقات المعروضة توضيحية.')}
      >
        {hoursRows(d.hours).map((r) => (
          <ListRow key={r.label} title={r.label} value={<span className={r.value === 'مغلق' ? 'c-red' : ''}>{r.value}</span>} />
        ))}
      </ListGroup>

      {/* ----------------------------- Contacts --------------------------- */}
      <section className="svc-stack" style={{ gap: 10 }}>
        <ListGroup header="التواصل الرسمي">
          {d.contacts.length > 0 ? (
            <ContactRows ids={d.contacts} owner={d.name} />
          ) : (
            <ContactRows ids={['main-phone', 'info-email']} showTitle />
          )}
        </ListGroup>
        {d.noDirectContact && (
          <Notice icon={Info} tone="slate">
            {d.noDirectContact}
          </Notice>
        )}
      </section>

      {/* ---------------------------- Booking CTA -------------------------- */}
      {d.bookable && (
        <Card className="svc-cta">
          <div className="row" style={{ gap: 12 }}>
            <IconTile icon={CalendarPlus} tone="teal" size={40} />
            <div className="grow">
              <div className="t-headline">احجز موعداً</div>
              <div className="t-footnote ink-2">اختر اليوم والوقت وتصلك رسالة تأكيد — بلا انتظار.</div>
            </div>
          </div>
          <Button full icon={CalendarPlus} onPress={() => openBooking(d)} className="svc-cta-btn">
            احجز موعداً
          </Button>
        </Card>
      )}

      {/* ------------------------------- FAQs ----------------------------- */}
      {faqs.length > 0 && (
        <ListGroup header="أسئلة ذات صلة" action={<Pressable feedback="dim" className="link-btn t-footnote" onPress={() => nav.push('faq')}>كل الأسئلة</Pressable>}>
          {faqs.map((f) => (
            <ListRow key={f!.id} icon={Question} tone="blue" title={f!.q} onPress={() => nav.push('faq', { open: f!.id })} />
          ))}
        </ListGroup>
      )}

      <SourceList keys={sources} />
    </Screen>
  )
}

