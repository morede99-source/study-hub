import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Phone, EnvelopeSimple, WhatsappLogo, MapPin, MapTrifold, Copy, CheckCircle, PaperPlaneTilt, ArrowCounterClockwise, Info, XLogo, FacebookLogo, InstagramLogo, LinktreeLogo } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { nav, setFlag, store } from '@/app/store'
import { BpcLogo, Button, Card, ConceptTag, DemoTag, Field, IconTile, ListGroup, Notice, OfficialTag, Pressable, Screen, SegmentedControl, type ToneName } from '@/ui'
import { CampusMapSVG } from '@/components/CampusMap'
import { STUDENT } from '@/data/student'
import { ADDRESS, FLAG, SOURCES, contactById, makeRef } from './data'
import { ContactRows, Src, confirmContact, copyText } from './shared'

const TOPICS = ['القبول والتسجيل', 'الرسوم والمنح', 'الاختبارات والنتائج', 'الخدمات الإلكترونية', 'الشؤون الطلابية', 'أخرى']
type Reply = 'email' | 'sms' | 'app'
const REPLY_AR: Record<Reply, string> = { email: 'البريد الجامعي', sms: 'رسالة نصية', app: 'إشعار في التطبيق' }

interface Inquiry {
  id: string
  topic: string
  message: string
  reply: Reply
  createdAt: number
}

export function ContactScreen() {
  const phone = contactById('main-phone')!
  const mail = contactById('info-email')!
  const wa = contactById('whatsapp')!

  const tiles: { key: string; icon: Icon; tone: ToneName; title: string; value: string; ltr?: boolean; run: () => void }[] = [
    { key: 'call', icon: Phone, tone: 'green', title: 'اتصل بنا', value: phone.value, ltr: true, run: () => confirmContact(phone) },
    { key: 'mail', icon: EnvelopeSimple, tone: 'blue', title: 'راسلنا', value: mail.value, ltr: true, run: () => confirmContact(mail) },
    { key: 'wa', icon: WhatsappLogo, tone: 'teal', title: 'واتساب', value: wa.value, ltr: true, run: () => confirmContact(wa) },
    { key: 'map', icon: MapPin, tone: 'gold', title: 'زرنا', value: 'الشقة · بريدة', run: () => nav.go('map') },
  ]

  const socials: { id: string; icon: Icon; name: string }[] = [
    { id: 'x', icon: XLogo, name: 'إكس' },
    { id: 'instagram', icon: InstagramLogo, name: 'إنستغرام' },
    { id: 'facebook', icon: FacebookLogo, name: 'فيسبوك' },
    { id: 'linktree', icon: LinktreeLogo, name: 'الروابط' },
  ]

  return (
    <Screen title="تواصل مع الكلية" subtitle="القنوات الرسمية لكليات بريدة الأهلية">
      {/* Identity */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="svc-id">
          <BpcLogo height={46} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="t-headline">كليات بريدة الأهلية</div>
            <div className="en t-footnote ink-3">Buraydah Private Colleges</div>
            <div className="svc-slogan">
              <span>«طلابنا فخرنا»</span>
              <Src k="vision" compact />
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Primary channels */}
      <div className="grid-2 svc-tiles">
        {tiles.map((t, i) => (
          <motion.div key={t.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 + i * 0.035 }}>
            <Pressable className={`svc-tile svc-tile-${t.key}`} onPress={t.run} aria-label={`${t.title}: ${t.value}`}>
              <IconTile icon={t.icon} tone={t.tone} size={38} />
              <div className="svc-tile-title">{t.title}</div>
              <div className={['svc-tile-value', t.ltr ? 'ltr num' : ''].join(' ')}>{t.value}</div>
            </Pressable>
          </motion.div>
        ))}
      </div>
      <div className="svc-pass-foot" style={{ marginTop: -14 }}>
        <OfficialTag compact /> الهاتف والبريد من صفحة «اتصل بنا»، وواتساب من بوابة SIS. لم تُنشر أوقات الرد.
      </div>

      {/* Online platforms */}
      <ListGroup header="المنصات الإلكترونية">
        <ContactRows ids={['web', 'sis-portal', 'blackboard']} showTitle />
      </ListGroup>

      {/* Address */}
      <section>
        <div className="list-header row between">
          <span>العنوان والموقع</span>
          <Src k="contact" compact />
        </div>
        <Card padded={false} className="svc-addr">
          <Pressable feedback="none" className="svc-addr-map" onPress={() => nav.go('map')} aria-label="فتح خريطة الحرم">
            <CampusMapSVG labels="numbers" depth={0.8} selected="b1" viewBox={{ x: -10, y: 455, w: 540, h: 310 }} north={false} pins={[{ x: 260, y: 742, tone: 'gold', label: 'البوابة الرئيسية' }]} />
            <span className="svc-addr-tag">
              <ConceptTag label="خريطة تصورية" />
            </span>
          </Pressable>
          <div className="svc-addr-body">
            <div className="t-headline">{ADDRESS.ar}</div>
            <div className="en t-footnote ink-3 svc-selectable" style={{ textAlign: 'start' }}>
              {ADDRESS.en}
            </div>
            <div className="t-footnote ink-2" style={{ marginTop: 6 }}>
              {ADDRESS.campus} <Src k="creation" compact />
            </div>
            <div className="t-footnote ink-2">
              ص.ب <span className="num">31717</span> · الرمز البريدي <span className="num">51418</span>
            </div>
            <div className="svc-contact-note" style={{ marginTop: 6 }}>
              {ADDRESS.note}
            </div>
            <div className="row" style={{ gap: 8, marginTop: 12 }}>
              <Button size="sm" variant="tinted" icon={MapTrifold} onPress={() => nav.go('map')} className="grow">
                خريطة الحرم
              </Button>
              <Button size="sm" variant="gray" icon={Copy} onPress={() => copyText(`${ADDRESS.en} — P.O. Box 31717`, 'تم نسخ العنوان')} className="grow">
                نسخ العنوان
              </Button>
            </div>
          </div>
        </Card>
      </section>

      {/* Social */}
      <section>
        <div className="list-header row between">
          <span>حسابات التواصل الاجتماعي</span>
          <Src k="header" compact />
        </div>
        <div className="svc-socials">
          {socials.map((s) => {
            const c = contactById(s.id)!
            return (
              <Pressable key={s.id} className="svc-social" onPress={() => confirmContact(c, `${s.name} — حساب الكليات الرسمي`)} aria-label={`${s.name}: ${c.value}`}>
                <span className="svc-social-icon">
                  <s.icon size={24} weight="fill" />
                </span>
                <span className="svc-social-name">{s.name}</span>
                <span className="svc-social-handle en">{s.id === 'linktree' ? 'Linktree' : c.value.replace('fb.com/', '@')}</span>
              </Pressable>
            )
          })}
        </div>
        <div className="list-footer">ينشر الموقع حساب إكس ‎@bpcedusa، وتنشر بوابة SIS الحساب ‎@bpcsedusa. لا يوجد حساب لينكدإن أو قناة يوتيوب منشورة.</div>
      </section>

      {/* Inquiry form */}
      <InquiryForm />
    </Screen>
  )
}

function InquiryForm() {
  const [topic, setTopic] = useState(TOPICS[0])
  const [name, setName] = useState(STUDENT.fullName)
  const [message, setMessage] = useState('')
  const [reply, setReply] = useState<Reply>('email')
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState<Inquiry | null>(null)
  const valid = message.trim().length >= 10 && name.trim().length > 1

  const send = () => {
    if (!valid) return
    setSending(true)
    window.setTimeout(() => {
      const inq: Inquiry = { id: makeRef('INQ'), topic, message: message.trim(), reply, createdAt: Date.now() }
      const prev: Inquiry[] = store.get().flags[FLAG.inquiries] ?? []
      setFlag(FLAG.inquiries, [inq, ...prev])
      setSending(false)
      setDone(inq)
      nav.toast({ title: 'تم إرسال استفسارك', body: inq.id, tone: 'success' })
    }, 900)
  }

  return (
    <section>
      <div className="list-header row between">
        <span>أرسل استفساراً</span>
        <ConceptTag label="محاكاة" />
      </div>
      <Card className="svc-form">
        <AnimatePresence mode="wait" initial={false}>
          {done ? (
            <motion.div key="done" className="svc-done" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
              <motion.span className="svc-done-icon" initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 18 }}>
                <CheckCircle size={44} weight="fill" />
              </motion.span>
              <div className="t-title3 w7">تم استلام استفسارك</div>
              <div className="t-footnote ink-2" style={{ maxWidth: 280 }}>
                سيصلك الرد عبر {REPLY_AR[done.reply]} · المدة المتوقعة يوما عمل <DemoTag label="تقديري" />
              </div>
              <button type="button" className="svc-ref" onClick={() => copyText(done.id, 'تم نسخ رقم الاستفسار')}>
                <span className="t-caption ink-3">رقم الاستفسار</span>
                <span className="en num w7">{done.id}</span>
                <Copy size={16} weight="bold" />
              </button>
              <div className="svc-done-msg t-footnote ink-2">
                <span className="w6">{done.topic}:</span> {done.message}
              </div>
              <Button
                variant="tinted"
                full
                icon={ArrowCounterClockwise}
                onPress={() => {
                  setDone(null)
                  setMessage('')
                }}
              >
                استفسار جديد
              </Button>
            </motion.div>
          ) : (
            <motion.div key="form" className="svc-stack" style={{ gap: 14 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Field label="موضوع الاستفسار">
                <select className="select" value={topic} onChange={(e) => setTopic(e.target.value)}>
                  {TOPICS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Field>
              <div className="grid-2">
                <Field label="الاسم">
                  <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                </Field>
                <Field label="الرقم الجامعي">
                  <input className="input num ltr" value={STUDENT.id} readOnly aria-readonly />
                </Field>
              </div>
              <Field label="رسالتك" hint={<span className="row between"><span>{message.trim().length < 10 ? 'اكتب 10 أحرف على الأقل' : 'جاهز للإرسال'}</span><span className="num">{message.length}/500</span></span>}>
                <textarea className="textarea" value={message} maxLength={500} onChange={(e) => setMessage(e.target.value)} placeholder="مثال: متى يُفتح التسجيل للفصل الصيفي؟" />
              </Field>
              <div className="field">
                <span className="field-label">طريقة الرد المفضلة</span>
                <SegmentedControl
                  size="sm"
                  options={[
                    { value: 'email', label: 'البريد' },
                    { value: 'sms', label: 'رسالة نصية' },
                    { value: 'app', label: 'التطبيق' },
                  ]}
                  value={reply}
                  onChange={setReply}
                />
              </div>
              <Button full size="lg" icon={PaperPlaneTilt} disabled={!valid} loading={sending} onPress={send}>
                إرسال الاستفسار
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
      <div style={{ marginTop: 12 }}>
        <Notice icon={Info} tone="slate">
          هذا النموذج محاكاة داخل التطبيق ولا يُرسل فعلياً. القناة الرسمية الحالية هي نموذج «اترك لنا رسالة» في صفحة اتصل بنا على الموقع ({SOURCES.contact.label}).
        </Notice>
      </div>
    </section>
  )
}
