import { useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Books,
  Briefcase,
  Buildings,
  Chalkboard,
  ClockCountdown,
  Coffee,
  Desktop,
  Elevator,
  FirstAid,
  Flask,
  GraduationCap,
  Mosque,
  NavigationArrow,
  PersonSimpleWalk,
  ShareNetwork,
  Stairs,
  Toilet,
  Tooth,
  Users,
  Wheelchair,
  X,
  Armchair,
  Scales,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { nav } from '@/app/store'
import { useParams } from '@/app/route'
import { CampusMapSVG, fitViewBox, roofCenter } from '@/components/CampusMap'
import { buildingById, directionsToBuilding, levelShort, type Building } from '@/data/campus'
import { BUILDING_PHOTOS, PHOTO_CREDIT } from '@/data/photos'
import { Button, Card, ConceptTag, DemoTag, EmptyState, IconButton, ListGroup, ListRow, OfficialTag, Pressable, Screen, SectionHeader } from '@/ui'
import { ActionRow, BuildingBadge, ConceptNote, StatStrip, StepList, shareLocation, toneCss } from './parts'
import { DEPARTMENT_IDS, ROUTE_ORIGIN, fmtMeters, floorHighlights, floorSummary, nameIsOfficial, nearbyBuildings, numberProvenance, placesIn, walkSteps } from './lib'

/** Crop of each official photo so the façade sign stays in frame. */
const PHOTO_POS: Record<string, string> = { b1: '50% 22%', b2: '50% 30%', b3: '50% 52%', b6: '50% 60%' }

const FAC_ICON: [RegExp, Icon][] = [
  [/مصعد/, Elevator],
  [/دورات/, Toilet],
  [/حاسب|أجهزة/, Desktop],
  [/معمل|معامل/, Flask],
  [/مذاكرة|هادئة/, Armchair],
  [/كافتيريا/, Coffee],
  [/عيادة|إسعاف/, FirstAid],
  [/مصلى/, Mosque],
  [/عيادات|تعقيم|المراجعين/, Tooth],
  [/المحاكمة/, Scales],
  [/استقبال|انتظار/, Users],
  [/الإرشاد/, GraduationCap],
]
const facIcon = (s: string) => FAC_ICON.find(([re]) => re.test(s))?.[1] ?? Chalkboard

export function BuildingScreen() {
  const { id } = useParams<{ id: string }>()
  const b = buildingById(id)
  if (!b)
    return (
      <Screen title="المبنى">
        <EmptyState icon={Buildings} title="المبنى غير موجود" message="لم نجد هذا المبنى في مخطط الحرم. تصفح المباني من الخريطة." action={<Button variant="tinted" onPress={() => nav.go('map', 'map')}>فتح الخريطة</Button>} />
      </Screen>
    )
  return <BuildingView b={b} />
}

function BuildingView({ b }: { b: Building }) {
  const r = useMemo(() => directionsToBuilding(b), [b])
  const [showRoute, setShowRoute] = useState(false)
  const routeRef = useRef<HTMLDivElement>(null)
  const places = placesIn(b)
  const isCollege = b.kind === 'college'
  const prov = numberProvenance(b)
  const nameOfficial = nameIsOfficial(b)
  const photo = BUILDING_PHOTOS[b.id]
  const color = toneCss(b.tone)
  const heroVb = useMemo(() => {
    const c = roofCenter(b, 1.6)
    return fitViewBox([{ x: b.fp.x, y: b.fp.y }, { x: b.fp.x + b.fp.w, y: b.fp.y + b.fp.d }, c], 80, 361 / 232, 400)
  }, [b])
  const insetVb = useMemo(() => {
    const c = roofCenter(b, 1)
    return fitViewBox([{ x: b.fp.x, y: b.fp.y }, { x: b.fp.x + b.fp.w, y: b.fp.y + b.fp.d }, c], 90, 104 / 78, 440)
  }, [b])
  const openInMap = () => nav.go('map', 'map', { focus: b.id, _n: Date.now() })
  const steps = useMemo(() => walkSteps(r.campus, `وصلت إلى المدخل الرئيسي لمبنى ${b.number}`), [r, b.number])

  const openRoute = () => {
    setShowRoute(true)
    window.setTimeout(() => routeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
  }

  return (
    <Screen title={`مبنى ${b.number}`} compact trailing={<IconButton icon={ShareNetwork} label="مشاركة" onPress={() => shareLocation(`مبنى ${b.number} — ${b.name}`)} />}>
      {photo ? (
        /* hero: official photo of the building + its place on the (conceptual) map */
        <motion.div className="mp-bphoto" initial={{ opacity: 0, scale: 0.985 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
          <img className="mp-bphoto-img" src={photo} alt={`صورة رسمية لـ${b.short === b.name ? b.name : `مبنى ${b.number} — ${b.name}`}`} style={{ objectPosition: PHOTO_POS[b.id] ?? '50% 50%' }} draggable={false} />
          <div className="mp-bphoto-shade" aria-hidden />
          <span className="mp-bphoto-credit">{PHOTO_CREDIT}</span>
          <Pressable feedback="scale" className="mp-bphoto-map" onPress={openInMap} aria-label="عرض المبنى في الخريطة">
            <CampusMapSVG viewBox={insetVb} selected={b.id} dim depth={1} labels="numbers" north={false} />
            <span className="mp-bphoto-map-label">الخريطة</span>
          </Pressable>
        </motion.div>
      ) : (
        /* hero: focused 3D mini map */
        <div className="mp-bhero" style={{ ['--c' as any]: color }}>
          <CampusMapSVG viewBox={heroVb} selected={b.id} dim depth={1.6} labels="numbers" north={false} />
          <div className="mp-bhero-fade" />
          <div className="mp-bhero-tag">
            <ConceptTag />
          </div>
          <button className="mp-bhero-open" onClick={openInMap}>
            عرض في الخريطة
          </button>
        </div>
      )}

      <div className="mp-btitle">
        <BuildingBadge b={b} size={56} />
        <div className="grow">
          <div className="row wrap" style={{ gap: 6 }}>
            <span className="t-footnote w7" style={{ color }}>
              مبنى رقم {b.number}
            </span>
            {prov.official ? <OfficialTag compact source={prov.note} /> : <ConceptTag label="رقم تصوري" />}
          </div>
          <h1 className="t-title1 mp-btitle-name">{b.name}</h1>
          <div className="en t-footnote ink-3">{b.nameEn}</div>
        </div>
      </div>

      <ActionRow
        actions={[
          { icon: PersonSimpleWalk, label: 'الاتجاهات', sub: `${r.minutes} د · ${fmtMeters(r.meters)}`, primary: true, onPress: openRoute },
          { icon: Stairs, label: 'مخطط الأدوار', onPress: () => nav.push('floorPlan', { building: b.number, level: 0 }) },
          { icon: ShareNetwork, label: 'مشاركة', onPress: () => shareLocation(`مبنى ${b.number} — ${b.name}`) },
        ]}
      />

      <StatStrip
        items={[
          { label: 'الأدوار', value: b.levels, hint: b.floors.map((f) => levelShort(f.level)).join(' · ') },
          { label: 'إلى المدخل', value: fmtMeters(r.meters), hint: ROUTE_ORIGIN },
          { label: 'سيراً', value: `${r.minutes} د`, hint: <DemoTag label="تقديري" /> },
        ]}
      />

      <Card>
        <div className="t-callout">{b.summary}</div>
        <div className="mp-card-foot mp-prov">
          {nameOfficial && (
            <div className="mp-prov-row">
              <OfficialTag compact source="bpc.edu.sa" />
              <span className="t-footnote ink-2">{isCollege ? 'اسم الكلية' : 'اسم المرفق'} كما في الموقع الرسمي bpc.edu.sa.</span>
            </div>
          )}
          <div className="mp-prov-row">
            {prov.official ? <OfficialTag compact source="bpc.edu.sa — صور المباني" /> : <ConceptTag label="رقم تصوري" />}
            <span className="t-footnote ink-2">{prov.note}</span>
          </div>
        </div>
      </Card>

      {/* inline directions */}
      <AnimatePresence initial={false}>
        {showRoute && (
          <motion.section ref={routeRef} className="mp-col" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ scrollMarginTop: 100 }}>
            <SectionHeader title="الاتجاهات" sub={`${ROUTE_ORIGIN} · ${r.minutes} د · ${fmtMeters(r.meters)}`} />
            <div className="mp-mini" style={{ height: 210 }}>
              <CampusMapSVG viewBox={fitViewBox(r.campus, 44, 361 / 210, 240)} route={r.campus} selected={b.id} dim youAreHere labels="full" north={false} />
              <div className="mp-mini-tag">
                <ConceptTag />
              </div>
              <button className="mp-mini-close" onClick={() => setShowRoute(false)} aria-label="إخفاء الاتجاهات">
                <X size={14} weight="bold" />
              </button>
            </div>
            <Card>
              <StepList steps={steps} />
            </Card>
            <Button full size="lg" icon={NavigationArrow} onPress={() => nav.present('wayfinding', { building: b.id })}>
              ابدأ الملاحة
            </Button>
          </motion.section>
        )}
      </AnimatePresence>

      <ListGroup header="الأدوار" action={<ConceptTag />}>
        {b.floors.map((f) => {
          const hl = floorHighlights(b, f.level)
          return (
            <ListRow
              key={f.level}
              leading={
                <span className="mp-floor-badge num" style={{ color, background: `color-mix(in srgb, ${color} 13%, transparent)` }}>
                  {levelShort(f.level)}
                </span>
              }
              title={f.name}
              subtitle={[floorSummary(b, f.level), hl.join('، ')].filter(Boolean).join(' — ')}
              onPress={() => nav.push('floorPlan', { building: b.number, level: f.level })}
            />
          )
        })}
      </ListGroup>

      {places.length > 0 && (
        <ListGroup header="الإدارات والمكاتب في هذا المبنى">
          {places.map((p) => (
            <ListRow key={p.id} icon={DEPARTMENT_IDS.has(p.id) ? Briefcase : p.id === 'library' ? Books : Chalkboard} tone={p.official ? 'green' : 'slate'} title={p.name} subtitle={`${b.floors.find((f) => f.level === p.level)?.name ?? ''}${p.room ? ` · ${p.room}` : ''}`} value={p.official ? <OfficialTag compact /> : undefined} onPress={() => nav.push('place', { id: p.id })} />
          ))}
        </ListGroup>
      )}

      {isCollege && (
        <ListGroup>
          <ListRow icon={GraduationCap} tone="blue" title="البرامج الأكاديمية" subtitle="برامج الكلية وخططها الدراسية" onPress={() => nav.push('programs')} />
        </ListGroup>
      )}

      <section>
        <SectionHeader title="المرافق" />
        <div className="mp-facs">
          {b.facilities.map((f) => {
            const I = facIcon(f)
            return (
              <div key={f} className="mp-fac">
                <I size={18} weight="duotone" style={{ color }} />
                <span>{f}</span>
              </div>
            )
          })}
        </div>
      </section>

      <ListGroup header="ساعات العمل" footer={b.id === 'b6' ? 'أوقات المكتبة كما وردت في صفحتها الرسمية (لم تُذكر أيام الأسبوع).' : 'ساعات توضيحية لأغراض العرض.'}>
        {b.id === 'b6' ? (
          <>
            <ListRow icon={ClockCountdown} tone="gold" title="الدوام الصباحي" value="8:00 ص – 2:45 م" />
            <ListRow icon={ClockCountdown} tone="indigo" title="الدوام المسائي" value="5:00 م – 8:00 م" accessory={<OfficialTag compact source="bpc.edu.sa — المكتبة المركزية" />} />
          </>
        ) : (
          <ListRow icon={ClockCountdown} tone="slate" title={b.hours.split(' · ')[0]} subtitle={b.hours.split(' · ')[1]} accessory={<DemoTag label="تجريبي" />} />
        )}
      </ListGroup>

      <ListGroup header="إمكانية الوصول" action={<ConceptTag label="تصوري" />}>
        <ListRow icon={Elevator} tone="blue" title="مصعد يخدم جميع الأدوار" subtitle="في القلب الخدمي مقابل المدخل الرئيسي" />
        <ListRow icon={Wheelchair} tone="teal" title="منحدر عند المدخل الرئيسي" subtitle="مدخل بلا درجات من الممشى" />
        <ListRow icon={Toilet} tone="slate" title="دورة مياه مهيأة" subtitle="الدور الأرضي بجوار المصعد" />
        <ListRow icon={Wheelchair} tone="teal" title="الوصول الذكي" subtitle="المسارات الميسّرة في الحرم" onPress={() => nav.push('accessibility')} />
      </ListGroup>

      <ListGroup header="مبانٍ قريبة">
        {nearbyBuildings(b).map(({ b: n, m }) => (
          <ListRow key={n.id} leading={<BuildingBadge b={n} size={30} />} title={n.name} subtitle={`مبنى ${n.number}`} value={fmtMeters(m)} onPress={() => nav.push('building', { id: n.id })} />
        ))}
      </ListGroup>

      <ConceptNote />
    </Screen>
  )
}
