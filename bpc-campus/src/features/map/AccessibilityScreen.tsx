import { motion } from 'framer-motion'
import { Car, Door, Elevator, HandHeart, Path, Phone, Toilet, Wheelchair, WheelchairMotion, MapPin, Sun } from '@phosphor-icons/react'
import { nav, setFlag, useFlag } from '@/app/store'
import { BUILDINGS, CAMPUS, levelShort } from '@/data/campus'
import { Badge, ConceptTag, DemoTag, ListGroup, ListRow, Screen, Toggle } from '@/ui'
import { BuildingBadge, ConceptNote, MiniCampusMap } from './parts'

/** Demo elevator status (illustrative). */
const ELEVATOR_STATUS: Record<string, 'ok' | 'maintenance'> = { b8: 'maintenance' }

export function AccessibilityScreen() {
  const on = useFlag<boolean>('a11yRoutes', false)
  const toggle = (v: boolean) => {
    setFlag('a11yRoutes', v)
    nav.toast({ title: v ? 'تم تفعيل المسارات الميسّرة' : 'تم إيقاف المسارات الميسّرة', body: v ? 'ستُحسب الاتجاهات عبر المصاعد والمنحدرات وتتجنب الدرج.' : 'ستعود الاتجاهات إلى أقصر مسار.', tone: v ? 'success' : 'info' })
  }
  const pins = [
    ...BUILDINGS.map((b) => ({ x: b.entrance.x, y: b.entrance.y + 6, tone: 'teal' as const, kind: 'dot' as const })),
    { x: 236, y: 646, tone: 'blue' as const, label: 'مواقف ميسّرة' },
    { x: 284, y: 646, tone: 'blue' as const, kind: 'dot' as const },
  ]
  return (
    <Screen title="الوصول الذكي" subtitle="حرم يسهل الوصول إليه للجميع — مسارات بلا درج، مصاعد، ومنحدرات.">
      <motion.div className="mp-a11y-hero" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <span className="mp-a11y-hero-icon">
          <WheelchairMotion size={30} weight="fill" />
        </span>
        <div className="grow">
          <div className="t-headline">تفضيل المسارات الميسّرة</div>
          <div className="t-footnote ink-2">عند التفعيل تمر الاتجاهات بالمنحدرات والمصاعد فقط، ويُعرض المسار باللون الفيروزي.</div>
        </div>
        <Toggle checked={on} onChange={toggle} label="تفضيل المسارات الميسّرة" />
      </motion.div>

      <ListGroup>
        <ListRow icon={Path} tone="teal" title="جرّب: مسار ميسّر إلى القاعة 2111" subtitle="مبنى 2 · الدور الأول — عبر المصعد" onPress={() => nav.push('room', { code: '2111', accessible: true })} />
      </ListGroup>

      <section className="mp-col" style={{ gap: 10 }}>
        <div className="row between">
          <h2 className="t-title3 w7">مداخل ومواقف ميسّرة</h2>
          <ConceptTag />
        </div>
        <MiniCampusMap focus={[{ x: 30, y: 120 }, { x: 490, y: 700 }]} pins={pins} height={300} onPress={() => nav.go('map', 'map', { category: 'access', _n: Date.now() })} caption={<><Wheelchair size={15} weight="fill" className="c-tint" /> النقاط الفيروزية: مداخل بمنحدرات · اضغط لفتح الخريطة</>} />
      </section>

      <ListGroup header="المصاعد" action={<DemoTag label="حالة تجريبية" />} footer="حالة المصاعد توضيحية. في التطبيق الفعلي تُربط بنظام إدارة المرافق لتنبيه الطالب وتعديل المسار تلقائياً.">
        {BUILDINGS.map((b) => {
          const st = ELEVATOR_STATUS[b.id] ?? 'ok'
          return (
            <ListRow
              key={b.id}
              leading={<BuildingBadge b={b} size={30} />}
              title={`مبنى ${b.number} — ${b.short}`}
              subtitle={`يخدم الأدوار ${b.floors.map((f) => levelShort(f.level)).join(' · ')}`}
              accessory={st === 'ok' ? <Badge tone="green">يعمل</Badge> : <Badge tone="orange">صيانة مجدولة</Badge>}
              onPress={() => nav.push('building', { id: b.id })}
            />
          )
        })}
      </ListGroup>

      <ListGroup header="المداخل والمنحدرات" action={<ConceptTag label="تصوري" />}>
        <ListRow icon={Door} tone="teal" title="البوابة الرئيسية" subtitle={`${CAMPUS.gates[0].road} — ممر مستوٍ بدون درجات`} />
        <ListRow icon={Wheelchair} tone="teal" title="المداخل الرئيسية للمباني" subtitle="منحدر بميل مريح ومقابض جانبية في كل مبنى" />
        <ListRow icon={Sun} tone="gold" title="الممشى المركزي" subtitle="مسار مظلل ومستوٍ يربط المواقف بجميع المباني" />
      </ListGroup>

      <ListGroup header="مواقف ذوي الإعاقة" action={<ConceptTag label="تصوري" />}>
        <ListRow icon={Car} tone="blue" title="مواقف الطلاب (P1)" subtitle="بجوار الممشى المركزي — أقرب نقطة للبوابة" onPress={() => nav.go('map', 'map', { category: 'parking', _n: Date.now() })} />
        <ListRow icon={Car} tone="blue" title="مواقف الزوار (P2)" subtitle="عند مدخل الممشى من الجهة الشرقية" onPress={() => nav.go('map', 'map', { category: 'parking', _n: Date.now() })} />
      </ListGroup>

      <ListGroup header="دورات المياه المهيأة">
        <ListRow icon={Toilet} tone="slate" title="في الدور الأرضي لكل مبنى" subtitle="بجوار المصعد في القلب الخدمي" onPress={() => nav.go('map', 'map', { category: 'wc', _n: Date.now() })} />
        <ListRow icon={Elevator} tone="blue" title="مخطط الأدوار" subtitle="اعرض موقع المصعد ودورات المياه في أي مبنى" onPress={() => nav.push('floorPlan', { building: 2, level: 0 })} />
      </ListGroup>

      <ListGroup header="المساعدة">
        <ListRow
          icon={HandHeart}
          tone="green"
          title="طلب مرافق للتنقل"
          subtitle="يرافقك أحد موظفي الاستقبال إلى وجهتك"
          onPress={() =>
            nav.alert({
              title: 'طلب مرافق للتنقل',
              message: 'سيتم إرسال طلبك إلى الاستقبال وخدمة العملاء مع موقعك الحالي (مواقف الطلاب P1). هذه محاكاة لأغراض العرض.',
              actions: [
                { label: 'إلغاء', style: 'cancel' },
                { label: 'إرسال الطلب', style: 'primary', onPress: () => nav.toast({ title: 'تم إرسال الطلب', body: 'سيصلك إشعار عند توجه المرافق إليك (محاكاة).', tone: 'success' }) },
              ],
            })
          }
        />
        <ListRow icon={MapPin} tone="slate" title="الاستقبال وخدمة العملاء" subtitle="مبنى 1 · الدور الأرضي · 1001" onPress={() => nav.push('place', { id: 'reception' })} />
        <ListRow icon={Phone} tone="blue" title="شؤون الطلاب" subtitle="للاستفسار عن الخدمات والتسهيلات" onPress={() => nav.push('department', { id: 'student-affairs' })} />
      </ListGroup>
      <ConceptNote>مواقع المداخل والمنحدرات والمصاعد في هذا النموذج تصورية لأغراض العرض — ليست مخططاً معمارياً رسمياً.</ConceptNote>
    </Screen>
  )
}
