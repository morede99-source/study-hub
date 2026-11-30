import { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  Bank,
  Buildings,
  CreditCard,
  DeviceMobile,
  Envelope,
  HourglassMedium,
  IdentificationBadge,
  MapPin,
  NavigationArrow,
  Paperclip,
  Phone,
  Receipt,
  Storefront,
  Wallet,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { nav } from '@/app/store'
import { buildingByNumber, directionsTo, placeById } from '@/data/campus'
import { CampusMapSVG, fitViewBox, roofCenter } from '@/components/CampusMap'
import { STUDENT } from '@/data/student'
import { Button, Card, ConceptTag, DemoTag, IconTile, ListGroup, ListRow, OfficialTag, Pressable, Screen, SectionHeader } from '@/ui'
import { FEE, FIN_CONTACTS, FIN_SRC, PENDING, RULE_CASHIER, RULE_RECEIPT, copyText, fmtAmount, useFinance } from './data'
import { SourceLine, fadeUp } from './parts'

const BANK_FIELDS: { label: string; icon: Icon; en: string }[] = [
  { label: 'اسم البنك', icon: Bank, en: 'Bank' },
  { label: 'اسم الحساب', icon: IdentificationBadge, en: 'Account name' },
  { label: 'رقم الحساب', icon: Wallet, en: 'Account no.' },
  { label: 'الآيبان', icon: CreditCard, en: 'IBAN' },
  { label: 'رقم المفوتر في سداد', icon: Receipt, en: 'SADAD biller' },
]

const NEEDS: { title: string; sub: string }[] = [
  { title: 'اعتماد بيانات الحساب البنكي الرسمي', sub: 'اسم البنك واسم الحساب ورقمه والآيبان لعرضها للطلاب بشكل موثوق' },
  { title: 'التسجيل كمفوتر في نظام سداد', sub: 'الحصول على رقم المفوتر وربط رقم الطالب كرقم فاتورة' },
  { title: 'التعاقد مع بوابة دفع مرخّصة', sub: 'لقبول مدى وبطاقات الائتمان و Apple Pay داخل التطبيق' },
  { title: 'ربط نظام الطالب (SIS) بالحسابات', sub: 'إصدار الفواتير وتحديث الرصيد والإيصالات آلياً' },
  { title: 'اعتماد سياسة الأقساط', sub: 'عدد الأقساط ومواعيدها وسياسة التأخير والاسترداد' },
]

export function PaymentScreen() {
  const fin = useFinance()
  const cashier = placeById('finance-cashier')
  const dir = useMemo(() => directionsTo(cashier?.room ?? '1006'), [cashier?.room])
  const vb = useMemo(() => {
    const b = buildingByNumber(1)
    if (!dir || !b) return undefined
    const pts = [...dir.campus, { x: b.fp.x, y: b.fp.y }, { x: b.fp.x + b.fp.w, y: b.fp.y + b.fp.d }, roofCenter(b)]
    return fitViewBox(pts, 30, 361 / 168, 300)
  }, [dir])

  const copyEmail = () =>
    copyText(FIN_CONTACTS.admEmail).then((ok) => nav.toast({ title: ok ? 'تم نسخ البريد الإلكتروني' : FIN_CONTACTS.admEmail, body: ok ? FIN_CONTACTS.admEmail : 'انسخه يدوياً', tone: ok ? 'success' : 'info' }))
  const call = () =>
    nav.alert({
      title: 'الاتصال بمدير القبول والتسجيل',
      message: `${FIN_CONTACTS.admManager}\nالرقم منشور في صفحة «اتصل بنا» بالموقع الرسمي. في النموذج الأولي لا يتم إجراء اتصال فعلي.`,
      actions: [
        { label: 'نسخ الرقم', style: 'primary', onPress: () => copyText(FIN_CONTACTS.admManager).then((ok) => nav.toast({ title: ok ? 'تم نسخ الرقم' : FIN_CONTACTS.admManager, tone: ok ? 'success' : 'info' })) },
        { label: 'إلغاء', style: 'cancel' },
      ],
    })

  const applePay = () =>
    nav.alert({
      title: 'الدفع داخل التطبيق — تصور مستقبلي',
      message: 'لا تتم أي عملية دفع في هذا النموذج الأولي. يتطلب التفعيل اعتماد الحساب البنكي والتعاقد مع بوابة دفع مرخّصة وربطها بنظام الطالب.',
      actions: [
        { label: 'ما المطلوب للتفعيل؟', style: 'primary', onPress: () => document.getElementById('fin-needs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) },
        { label: 'حسناً', style: 'cancel' },
      ],
    })

  return (
    <Screen
      title="طريقة السداد"
      subtitle={fin.remaining > 0 ? `المتبقي من رسوم الفصل: ${fmtAmount(fin.remaining)} ر.س (تجريبي)` : 'رسوم الفصل مسددة بالكامل'}
      footer={
        <Button full size="lg" icon={Paperclip} onPress={() => nav.push('paymentProof', fin.next && fin.next.status !== 'review' ? { installment: fin.next.id } : {})}>
          سددت؟ أرفق إثبات السداد
        </Button>
      }
    >
      {/* ------------------------- Official channel ------------------------- */}
      <motion.div {...fadeUp(0)}>
        <Card className="fin-channel" padded={false}>
          <div className="fin-channel-head">
            <IconTile icon={Storefront} tone="green" size={46} />
            <div className="grow">
              <div className="row wrap" style={{ gap: 6 }}>
                <span className="t-headline">السداد في «الصندوق»</span>
              </div>
              <div className="t-footnote ink-2">القناة الوحيدة المعلنة رسمياً لسداد الرسوم، مع الاحتفاظ بإيصال السداد.</div>
            </div>
          </div>
          <div className="fin-channel-quote">
            <span>«{RULE_CASHIER}»</span>
            <OfficialTag source="إجراءات التحويل · ص 7" />
          </div>

          <Pressable feedback="none" className="fin-channel-map" onPress={() => nav.go('map', 'place', { id: 'finance-cashier' })} aria-label="عرض موقع الصندوق على الخريطة">
            <CampusMapSVG viewBox={vb} route={dir?.campus} selected="b1" dim youAreHere labels="numbers" north={false} />
            <span className="fin-channel-map-tag">
              <ConceptTag label="موقع تصوري" />
            </span>
          </Pressable>
          <div className="fin-channel-loc">
            <div className="grow">
              <div className="t-callout w6">
                {cashier?.name ?? 'الصندوق'} <span className="ink-3 num">· {cashier?.room ?? '1006'}</span>
              </div>
              <div className="t-footnote ink-3">
                مبنى 1 — مبنى الإدارة · الدور الأرضي
              </div>
            </div>
            <Button variant="tinted" size="sm" icon={NavigationArrow} onPress={() => nav.present('wayfinding', { code: cashier?.room ?? '1006' })}>
              الاتجاهات
            </Button>
          </div>
        </Card>
      </motion.div>

      {/* ------------------------------- Steps ------------------------------- */}
      <motion.section {...fadeUp(1)}>
        <SectionHeader title="خطوات السداد في الصندوق" />
        <ol className="fin-howto">
          <li>
            <span className="fin-howto-n">1</span>
            <div className="grow">
              <div className="t-callout w6">توجّه إلى الصندوق</div>
              <div className="t-footnote ink-2">مبنى الإدارة، الدور الأرضي — خلال أوقات الدوام الرسمي.</div>
              <ConceptTag label="الموقع تصوري" />
            </div>
          </li>
          <li>
            <span className="fin-howto-n">2</span>
            <div className="grow">
              <div className="t-callout w6">قدّم رقمك الجامعي والمبلغ</div>
              <div className="t-footnote ink-2">
                رقمك الجامعي <b className="num">{STUDENT.id}</b> — المتبقي من رسوم الفصل <b className="num">{fmtAmount(fin.remaining)} ر.س</b>.
              </div>
              <DemoTag label="بيانات الطالب تجريبية" />
            </div>
          </li>
          <li>
            <span className="fin-howto-n">3</span>
            <div className="grow">
              <div className="t-callout w6">استلم إيصال السداد واحتفظ به</div>
              <div className="t-footnote ink-2">الإيصال مستند مطلوب في الإجراءات — «{RULE_RECEIPT}»</div>
              <OfficialTag source="إجراءات القبول · ص 3" />
            </div>
          </li>
          <li>
            <span className="fin-howto-n is-new">4</span>
            <div className="grow">
              <div className="t-callout w6">أرفق صورة الإيصال في التطبيق</div>
              <div className="t-footnote ink-2">لتتبّع اعتماده وتحديث رصيدك دون مراجعة الإدارة.</div>
              <ConceptTag label="ميزة مقترحة" />
            </div>
          </li>
        </ol>
      </motion.section>

      {/* ---------------------------- Bank transfer -------------------------- */}
      <motion.div {...fadeUp(2)}>
        <ListGroup
          header={
            <span className="row" style={{ gap: 6 }}>
              التحويل البنكي وسداد
            </span>
          }
          footer="لم تنشر الكليات حتى الآن اسم بنك أو رقم حساب أو آيبان أو رقم مفوتر في سداد. ستظهر هنا فور اعتمادها من الإدارة المالية — لن يعرض التطبيق أي بيانات بنكية غير معتمدة."
        >
          {BANK_FIELDS.map((f) => (
            <div key={f.label} className="list-row fin-bank-row">
              <IconTile icon={f.icon} tone="slate" size={30} />
              <div className="list-row-main">
                <div className="list-row-text">
                  <div className="list-row-title">{f.label}</div>
                  <div className="fin-pending">
                    <HourglassMedium size={12} weight="fill" />
                    {PENDING}
                  </div>
                </div>
                <span className="fin-bank-mask ltr" aria-hidden>
                  •••• ••••
                </span>
              </div>
            </div>
          ))}
        </ListGroup>
      </motion.div>

      {/* ------------------------- In-app payment (concept) ------------------ */}
      <motion.section {...fadeUp(3)}>
        <SectionHeader title="الدفع داخل التطبيق" sub="تصور مستقبلي — غير مفعّل" />
        <Card className="fin-future">
          <div className="row between" style={{ alignItems: 'flex-start' }}>
            <div className="grow">
              <div className="t-headline">ادفع قسطك في ثوانٍ</div>
              <div className="t-footnote ink-2">بعد التفعيل: فاتورة جاهزة برقمك الجامعي، دفع آمن، وإيصال إلكتروني يُحدِّث رصيدك فوراً.</div>
            </div>
            <ConceptTag label="تصوري" />
          </div>
          <div className="fin-methods">
            <span className="fin-method">
              <DeviceMobile size={18} weight="duotone" />
              <span className="en">Apple Pay</span>
            </span>
            <span className="fin-method">
              <CreditCard size={18} weight="duotone" />
              مدى
            </span>
            <span className="fin-method">
              <Receipt size={18} weight="duotone" />
              سداد
            </span>
          </div>
          <Pressable className="fin-paybtn" onPress={applePay} aria-label="الدفع بـ Apple Pay — غير مفعّل في النموذج">
            <DeviceMobile size={19} weight="fill" />
            <span>
              ادفع <span className="num">{fmtAmount(fin.next ? fin.next.amount - fin.next.covered : 0)}</span> ر.س
            </span>
            <span className="fin-paybtn-tag">معاينة</span>
          </Pressable>
          <div className="t-caption ink-3" style={{ textAlign: 'center' }}>
            لا تتم أي عملية دفع حقيقية في النموذج الأولي.
          </div>
        </Card>
      </motion.section>

      <motion.div id="fin-needs" {...fadeUp(4)}>
        <ListGroup header="المطلوب من الإدارة المالية للتفعيل" footer="هذه متطلبات تشغيلية مقترحة لتفعيل الدفع داخل التطبيق، وليست إجراءات معتمدة.">
          {NEEDS.map((n, i) => (
            <ListRow key={n.title} leading={<span className="fin-need-n">{i + 1}</span>} title={n.title} subtitle={n.sub} wrap />
          ))}
        </ListGroup>
      </motion.div>

      {/* ------------------------------- Contact ----------------------------- */}
      <motion.div {...fadeUp(5)}>
        <ListGroup header="للاستفسار عن الرسوم" footer="لم تنشر الكليات وسيلة تواصل مباشرة للإدارة المالية؛ تُوجَّه الاستفسارات إلى إدارة القبول والمنح.">
          <ListRow
            icon={Envelope}
            tone="blue"
            title="إدارة القبول والمنح"
            subtitle={<span className="ltr">{FIN_CONTACTS.admEmail}</span>}
            accessory={<OfficialTag compact />}
            onPress={copyEmail}
          />
          <ListRow icon={Phone} tone="green" title="مدير القبول والتسجيل" subtitle={<span className="ltr">{FIN_CONTACTS.admManager}</span>} accessory={<OfficialTag compact />} onPress={call} />
          <ListRow icon={Buildings} tone="slate" title="صفحة الإدارة المالية" subtitle="المهام وحجز موعد" onPress={() => nav.push('department', { id: 'finance' })} />
          <ListRow icon={MapPin} tone="gold" title="عرض الصندوق على الخريطة" onPress={() => nav.go('map', 'place', { id: 'finance-cashier' })} />
        </ListGroup>
      </motion.div>

      <motion.div {...fadeUp(6)}>
        <SourceLine source={FIN_SRC.short} url={FIN_SRC.url} text={`رسوم ${FEE.program} وقناة الصندوق`} />
      </motion.div>
    </Screen>
  )
}
