import { useMemo, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import {
  Briefcase,
  Chalkboard,
  ChalkboardTeacher,
  Coffee,
  Compass,
  Exam,
  FirstAid,
  Flask,
  Books,
  MagnifyingGlass,
  MapPin,
  Mosque,
  NavigationArrow,
  ShareNetwork,
  Stairs,
  Users,
  Wheelchair,
  ArrowSquareOut,
  Armchair,
  SealCheck,
  Tooth,
  ClockCountdown,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { nav, useFlag } from '@/app/store'
import { useParams } from '@/app/route'
import { ZoomableFloorPlan } from '@/components/FloorPlan'
import { CAMPUS, KIND_LABEL, buildingByNumber, directionsTo, explainCode, floorOf, levelName, placeById, roomByCode, type Place, type Room } from '@/data/campus'
import { Button, Card, ConceptTag, DemoTag, EmptyState, KeyValue, ListGroup, ListRow, OfficialTag, Pass, Screen, SectionHeader, Toggle } from '@/ui'
import { ActionRow, ConceptNote, ContextBanner, MiniCampusMap, NearbyGrid, StatStrip, StepList, shareLocation } from './parts'
import { DEPARTMENT_IDS, codeParts, fmtMeters, roomContext, routeToMosque, sameFloorFacilities, suggestionsFor, walkSteps } from './lib'

const KIND_ICON: Record<Room['kind'], Icon> = {
  lecture: Chalkboard,
  lab: Flask,
  office: Briefcase,
  hall: Users,
  service: Users,
  clinic: FirstAid,
  study: Armchair,
  cafe: Coffee,
  prayer: Mosque,
  library: Books,
}
const ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس']
const LEVEL_WORD = (l: number) => levelName(l).replace('الدور ', '')

/* =============================== Room ===================================== */
export function RoomScreen() {
  const { code: raw } = useParams<{ code: string | number }>()
  const code = String(raw ?? '').trim()
  const room = roomByCode(code)
  if (!room) return <InvalidRoom code={code} />
  // offices/services that belong to a place keep the room screen (a room was asked for)
  return (
    <Screen title={`القاعة ${room.code}`} compact trailing={<ShareBtn label={`القاعة ${room.code} — مبنى ${room.building}`} />}>
      <RoomPass room={room} />
      <DestinationBody room={room} />
    </Screen>
  )
}

function ShareBtn({ label }: { label: string }) {
  return (
    <button className="nav-btn" aria-label="مشاركة الموقع" onClick={() => shareLocation(label)} style={{ paddingInline: 8 }}>
      <ShareNetwork size={21} />
    </button>
  )
}

function InvalidRoom({ code }: { code: string }) {
  const ex = explainCode(code)
  const sugg = suggestionsFor(code)
  return (
    <Screen title="القاعة">
      <EmptyState
        icon={MagnifyingGlass}
        title={code ? `لم نجد القاعة ${code}` : 'لم يتم تحديد قاعة'}
        message={!ex.ok ? ex.reason : undefined}
        action={
          <div className="mp-col" style={{ width: '100%', marginTop: 8 }}>
            <div className="mp-code-anatomy is-compact">
              {[
                { d: '2', l: 'المبنى' },
                { d: '1', l: 'الدور' },
                { d: '11', l: 'القاعة' },
              ].map((x) => (
                <div key={x.l} className="mp-code-part">
                  <span className="mp-code-digit num">{x.d}</span>
                  <span className="mp-code-label">{x.l}</span>
                </div>
              ))}
            </div>
            <ListGroup header="هل تقصد؟">
              {sugg.map((c) => {
                const r = roomByCode(c)!
                return <ListRow key={c} leading={<span className="mp-code-chip num">{c}</span>} title={r.kind === 'lecture' ? `القاعة ${c}` : r.name} subtitle={`مبنى ${r.building} · ${levelName(r.level)}`} onPress={() => nav.replace('room', { code: c })} />
              })}
            </ListGroup>
            <Button variant="tinted" icon={MagnifyingGlass} onPress={() => nav.go('map', 'map')}>
              البحث في الخريطة
            </Button>
          </div>
        }
      />
    </Screen>
  )
}

/* ------------------------------ Room pass --------------------------------- */
function RoomPass({ room }: { room: Room }) {
  const b = buildingByNumber(room.building)!
  const d = useMemo(() => directionsTo(room.code)!, [room.code])
  const I = KIND_ICON[room.kind]
  const isCollege = b.kind === 'college'
  return (
    <motion.div initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
      <Pass tone="blue" className="mp-pass" arc={false}>
        <div className="mp-pass-top">
          <span className="mp-pass-brand">BPC CAMPUS · بطاقة الوجهة</span>
          <span className="mp-pass-tag">
            <Compass size={11} weight="fill" /> مخطط تصوري
          </span>
        </div>
        <div className="mp-pass-hero">
          <div className="grow">
            <div className="mp-pass-label">{room.kind === 'lecture' ? 'القاعة' : KIND_LABEL[room.kind]}</div>
            <div className="mp-pass-code num">{room.code}</div>
            <div className="mp-pass-kind">
              {room.kind === 'lecture' ? 'قاعة محاضرات' : room.name}
              {room.capacity ? ` · ${room.capacity} مقعداً` : ''}
            </div>
          </div>
          <span className="mp-pass-glyph" aria-hidden>
            <I size={30} weight="duotone" />
          </span>
        </div>
        <div className="mp-perf" aria-hidden />
        <div className="mp-pass-grid">
          <div>
            <span>المبنى</span>
            <b className="num">{b.number}</b>
          </div>
          <div>
            <span>الدور</span>
            <b>{LEVEL_WORD(room.level)}</b>
          </div>
          <div>
            <span>الباب</span>
            <b>
              {ORD[d.doorIndex - 1] ?? d.doorIndex} · {d.side === 'right' ? 'يمين' : 'يسار'}
            </b>
          </div>
        </div>
        <div className="mp-pass-college">
          <span className="mp-pass-dot" />
          <span className="grow">{b.name}</span>
          {isCollege && (
            <span className="mp-pass-official" title="اسم الكلية ورقم المبنى من bpc.edu.sa">
              <SealCheck size={12} weight="fill" /> رسمي
            </span>
          )}
        </div>
      </Pass>
    </motion.div>
  )
}

/* ------------------------------ Place pass -------------------------------- */
function PlacePass({ place }: { place: Place }) {
  const b = buildingByNumber(place.building)
  const room = place.room ? roomByCode(place.room) : undefined
  const r = place.building === 0 ? routeToMosque() : null
  const kindLabel = place.kind === 'office' ? 'إدارة' : place.kind === 'service' ? 'خدمة' : place.kind === 'academic' ? 'إرشاد أكاديمي' : place.kind === 'clinic' ? 'عيادة' : 'مرفق'
  const I: Icon = place.id === 'mosque' ? Mosque : place.kind === 'clinic' ? (place.id === 'dental-clinics' ? Tooth : FirstAid) : place.id === 'library' ? Books : place.id === 'cafeteria' ? Coffee : place.kind === 'academic' ? ChalkboardTeacher : Briefcase
  return (
    <motion.div initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
      <Pass tone={place.id === 'mosque' ? 'night' : 'slate'} className="mp-pass" arc={false}>
        <div className="mp-pass-top">
          <span className="mp-pass-brand">BPC CAMPUS · {kindLabel}</span>
          <span className="mp-pass-tag">
            <Compass size={11} weight="fill" /> موقع تصوري
          </span>
        </div>
        <div className="mp-pass-hero">
          <div className="grow">
            <div className="mp-pass-label">{kindLabel}</div>
            <div className="mp-pass-name">{place.name}</div>
            <div className="mp-pass-kind en">{place.nameEn}</div>
          </div>
          <span className="mp-pass-glyph" aria-hidden>
            <I size={30} weight="duotone" />
          </span>
        </div>
        <div className="mp-perf" aria-hidden />
        {b ? (
          <div className="mp-pass-grid">
            <div>
              <span>المبنى</span>
              <b className="num">{b.number}</b>
            </div>
            <div>
              <span>الدور</span>
              <b>{LEVEL_WORD(place.level)}</b>
            </div>
            <div>
              <span>{room?.kind === 'office' ? 'المكتب' : 'الرقم'}</span>
              <b className="num">{place.room ?? '—'}</b>
            </div>
          </div>
        ) : (
          <div className="mp-pass-grid">
            <div>
              <span>الموقع</span>
              <b>الحرم</b>
            </div>
            <div>
              <span>المسافة</span>
              <b className="num">{fmtMeters(r!.meters)}</b>
            </div>
            <div>
              <span>سيراً</span>
              <b className="num">{r!.minutes} د</b>
            </div>
          </div>
        )}
        <div className="mp-pass-college">
          <span className="mp-pass-dot" />
          <span className="grow">{b ? b.name : 'جنوب شرق الحرم · بجوار مواقف الزوار'}</span>
          {place.official && (
            <span className="mp-pass-official" title="اسم الإدارة منشور في bpc.edu.sa">
              <SealCheck size={12} weight="fill" /> اسم رسمي
            </span>
          )}
        </div>
      </Pass>
    </motion.div>
  )
}

/* --------------------------- Destination body ----------------------------- */
function DestinationBody({ room, place, children }: { room: Room; place?: Place; children?: ReactNode }) {
  const pref = useFlag<boolean>('a11yRoutes', false)
  const [accessible, setAccessible] = useState(pref)
  const d = useMemo(() => directionsTo(room.code, { accessible })!, [room.code, accessible])
  const b = d.building
  const ctx = useMemo(() => roomContext(room.code), [room.code])
  const nearby = useMemo(() => sameFloorFacilities(room), [room])
  const label = place ? place.name : room.kind === 'lecture' ? `القاعة ${room.code}` : room.name
  const deptId = place && DEPARTMENT_IDS.has(place.id) ? place.id : room.placeId && DEPARTMENT_IDS.has(room.placeId) ? room.placeId : undefined

  return (
    <>
      {ctx &&
        (ctx.kind === 'exam' ? (
          <ContextBanner icon={Exam} tone="gold" title={ctx.title} detail={ctx.detail} onPress={() => nav.go('exams', 'examDetail', { id: ctx.exam.id })} />
        ) : (
          <ContextBanner icon={ChalkboardTeacher} tone="blue" title={ctx.title} detail={ctx.detail} onPress={() => nav.push('course', { code: ctx.session.code })} />
        ))}

      <ActionRow
        actions={[
          { icon: NavigationArrow, label: 'ابدأ الملاحة', sub: `${d.minutes} د`, primary: true, onPress: () => nav.present('wayfinding', { code: room.code, accessible }) },
          { icon: Stairs, label: 'مخطط الدور', onPress: () => nav.push('floorPlan', { building: room.building, level: room.level, highlight: room.code }) },
          { icon: ShareNetwork, label: 'مشاركة الموقع', onPress: () => shareLocation(`${label} — مبنى ${b.number}، ${d.floor.name}`) },
        ]}
      />

      <div className="mp-a11y-row">
        <span className="mp-a11y-icon">
          <Wheelchair size={20} weight="fill" />
        </span>
        <div className="grow">
          <div className="t-subhead w6">مسار ميسّر</div>
          <div className="t-footnote ink-2">{accessible ? 'عبر المنحدر والمصعد — بدون درج' : 'استخدم المصعد والمنحدرات بدلاً من الدرج'}</div>
        </div>
        <Toggle checked={accessible} onChange={setAccessible} label="مسار ميسّر" />
      </div>

      <StatStrip
        items={[
          { label: 'مسافة المشي', value: fmtMeters(d.totalMeters), hint: <DemoTag label="تقديري" /> },
          { label: 'الوقت', value: `${d.minutes} د`, hint: 'مشياً من P1' },
          { label: 'الدور', value: LEVEL_WORD(room.level), hint: accessible ? 'بالمصعد' : room.level ? 'بالدرج أو المصعد' : 'بدون صعود' },
        ]}
      />

      <section className="mp-col" style={{ gap: 10 }}>
        <SectionHeader title={`داخل المبنى — ${d.floor.name}`} action="المخطط الكامل" onAction={() => nav.push('floorPlan', { building: room.building, level: room.level, highlight: room.code })} />
        <div className="mp-plan-wrap">
          <ZoomableFloorPlan building={room.building} level={room.level} highlight={room.code} route={d.plan} accessible={accessible} focus="route" height={300} maxFocusScale={2.2} />
          <div className="mp-plan-caption">
            <span className="mp-plan-caption-dot" />
            {room.level === 0 ? 'من المدخل الرئيسي' : accessible ? 'من المصعد' : 'من الدرج'} إلى {room.kind === 'lecture' ? `القاعة ${room.code}` : room.name}
          </div>
        </div>
      </section>

      <section>
        <SectionHeader title="خطوة بخطوة" sub={<span className="row" style={{ gap: 6 }}>من {CAMPUS.youAreHere.label} <ConceptTag label="مسار تصوري" /></span>} />
        <Card>
          <StepList steps={d.steps} accent={accessible ? 'var(--teal)' : undefined} />
        </Card>
      </section>

      <section>
        <SectionHeader title="الطريق إلى المبنى" action="فتح في الخريطة" onAction={() => nav.go('map', 'map', { routeTo: room.code, _n: Date.now() })} />
        <MiniCampusMap route={d.campus} selected={b.id} height={210} accessible={accessible} onPress={() => nav.go('map', 'map', { routeTo: room.code, _n: Date.now() })} caption={<><MapPin size={15} weight="fill" className="c-gold" /> مبنى {b.number} · المدخل الرئيسي · {fmtMeters(d.campusMeters)}</>} />
      </section>

      <section>
        <SectionHeader title="بالقرب منك في نفس الدور" />
        <NearbyGrid
          items={nearby}
          onPress={(it) => (it.code ? nav.push('room', { code: it.code }) : nav.push('floorPlan', { building: room.building, level: room.level, highlight: room.code }))}
        />
      </section>

      {children}

      {deptId && (
        <ListGroup>
          <ListRow icon={ArrowSquareOut} tone="blue" title="صفحة الإدارة والخدمات" subtitle="الخدمات، المتطلبات، وطرق التواصل" onPress={() => nav.push('department', { id: deptId })} />
        </ListGroup>
      )}

      <section>
        <SectionHeader title="كيف تقرأ رقم القاعة؟" />
        <Card>
          <div className="mp-code-anatomy">
            {codeParts(room).map((p) => (
              <div key={p.label} className="mp-code-part">
                <span className="mp-code-digit num">{p.digit}</span>
                <span className="mp-code-label">{p.label}</span>
                <span className="mp-code-value">{p.value}</span>
              </div>
            ))}
          </div>
          <div className="t-footnote ink-2" style={{ marginTop: 12 }}>
            الرقم الأول للمبنى، والثاني للدور (0 للأرضي)، والرقمان الأخيران لرقم القاعة في الدور.
          </div>
        </Card>
      </section>

      <Card padded>
        <KeyValue
          rows={[
            { label: 'النوع', value: KIND_LABEL[room.kind] },
            ...(room.capacity ? [{ label: 'السعة', value: `${room.capacity} مقعداً` }] : []),
            { label: 'المبنى', value: `مبنى ${b.number}`, hint: b.name },
            { label: 'الدور', value: d.floor.name },
            { label: 'الموقع في الدور', value: room.row === 'n' ? 'الجهة الشمالية من الممر' : 'الجهة الجنوبية من الممر' },
          ]}
        />
      </Card>
      <ConceptNote />
    </>
  )
}

/* =============================== Place ==================================== */
export function PlaceScreen() {
  const { id } = useParams<{ id: string }>()
  const place = placeById(id)
  if (!place)
    return (
      <Screen title="الموقع">
        <EmptyState icon={MapPin} title="الموقع غير موجود" message="لم نجد هذا الموقع في دليل الحرم." action={<Button variant="tinted" onPress={() => nav.go('map', 'map')}>فتح الخريطة</Button>} />
      </Screen>
    )
  const room = place.room ? roomByCode(place.room) : undefined
  return (
    <Screen title={place.name} compact trailing={<ShareBtn label={place.name} />}>
      <PlacePass place={place} />
      {place.official && (
        <div className="row wrap" style={{ gap: 6, marginTop: -8 }}>
          <OfficialTag source="bpc.edu.sa — الهيكل التنظيمي" />
          <span className="t-footnote ink-3">اسم الإدارة رسمي؛ موقعها في المبنى تصوري.</span>
        </div>
      )}
      {room ? (
        <DestinationBody room={room} place={place}>
          <PlaceHours place={place} />
        </DestinationBody>
      ) : (
        <CampusPlaceBody place={place} />
      )}
    </Screen>
  )
}

function PlaceHours({ place }: { place: Place }) {
  const b = buildingByNumber(place.building)
  if (!b) return null
  if (place.id === 'library')
    return (
      <ListGroup header="ساعات العمل" footer="كما وردت في صفحة المكتبة المركزية الرسمية (لم تُذكر أيام الأسبوع).">
        <ListRow icon={ClockCountdown} tone="gold" title="الدوام الصباحي" value="8:00 ص – 2:45 م" />
        <ListRow icon={ClockCountdown} tone="indigo" title="الدوام المسائي" value="5:00 م – 8:00 م" accessory={<OfficialTag compact source="bpc.edu.sa — المكتبة المركزية" />} />
      </ListGroup>
    )
  const [days, time] = b.hours.split(' · ')
  return (
    <ListGroup header="ساعات العمل" footer="ساعات توضيحية لأغراض العرض.">
      <ListRow icon={ClockCountdown} tone="slate" title={days} subtitle={time} accessory={<DemoTag label="تجريبي" />} />
    </ListGroup>
  )
}

/** Places without a floor plan (the mosque): campus pin + walking route only. */
function CampusPlaceBody({ place }: { place: Place }) {
  const r = useMemo(() => routeToMosque(), [])
  const steps = useMemo(() => walkSteps(r.campus, `وصلت إلى مدخل ${place.name}`), [r, place.name])
  const m = CAMPUS.mosque
  return (
    <>
      <ActionRow
        actions={[
          { icon: NavigationArrow, label: 'ابدأ الملاحة', sub: `${r.minutes} د`, primary: true, onPress: () => nav.present('wayfinding', { place: place.id }) },
          { icon: MapPin, label: 'في الخريطة', onPress: () => nav.go('map', 'map', { category: 'prayer', _n: Date.now() }) },
          { icon: ShareNetwork, label: 'مشاركة الموقع', onPress: () => shareLocation(place.name) },
        ]}
      />
      <MiniCampusMap route={r.campus} height={240} pins={[{ x: m.x + m.w / 2, y: m.y - 6, tone: 'green', label: place.name }]} caption={<><Mosque size={15} weight="fill" className="c-green" /> {place.name} · {fmtMeters(r.meters)} من موقعك</>} />
      <section>
        <SectionHeader title="خطوة بخطوة" sub={<span className="row" style={{ gap: 6 }}>من {CAMPUS.youAreHere.label} <DemoTag label="تقديري" /></span>} />
        <Card>
          <StepList steps={steps} />
        </Card>
      </section>
      <ListGroup header="مصليات أخرى">
        <ListRow icon={Mosque} tone="green" title="مصلى مركز الخدمات الطلابية" subtitle="مبنى 7 · الدور الأرضي · 7004" onPress={() => nav.push('room', { code: '7004' })} />
      </ListGroup>
      <ConceptNote>الموقع على الخريطة تصوري لأغراض العرض — ليس مخططاً معمارياً رسمياً.</ConceptNote>
    </>
  )
}

