import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowsClockwise, Info, Package, SunDim, Sun, Warning, Wallet, X, FirstAidKit, Phone, Books, User } from '@phosphor-icons/react'
import { nav } from '@/app/store'
import { BpcLogo, BrandArc, BookStroke, Pressable, Toggle, useNow } from '@/ui'
import { STUDENT } from '@/data/student'
import { levelName, placeById } from '@/data/campus'
import { ID_QR_TEXT, ID_VALID_UNTIL, LIB_OFFICIAL } from './data'
import { Barcode39, PassTag, QR, useLightStatusBar } from './parts'

/* ============================================================================
   DIGITAL ID — Wallet-quality student card (full-screen modal, dark).
   A PROTOTYPE: not an official card and never an access credential.
   ========================================================================== */

const pad2 = (n: number) => String(n).padStart(2, '0')

export function DigitalIdScreen() {
  useLightStatusBar()
  const [flipped, setFlipped] = useState(false)
  const [bright, setBright] = useState(false)
  const [zoom, setZoom] = useState(false)
  const now = useNow(1000)
  const qrText = ID_QR_TEXT(STUDENT.id)
  const clinic = placeById('clinic')

  const info = () =>
    nav.alert({
      title: 'عن البطاقة الرقمية',
      message: 'هذا تصور لبطاقة جامعية رقمية داخل التطبيق. البيانات تجريبية، ورمز QR لا يحمل إلا عبارة توضح أنه نموذج أولي. في التطبيق الفعلي تُصدر البطاقة من أنظمة الكليات وتُوقّع رقمياً، ولا تُعتمد للدخول إلا بقرار رسمي.',
      actions: [{ label: 'حسناً', style: 'primary' }],
    })

  const toggleBright = (v: boolean) => {
    setBright(v)
    nav.toast(v ? { title: 'سطوع كامل (محاكاة)', body: 'في التطبيق الفعلي يُرفع سطوع الشاشة تلقائياً عند عرض الرمز ليسهل مسحه.', tone: 'info' } : { title: 'أُعيد السطوع إلى وضعه', tone: 'info' })
  }

  const wallet = () =>
    nav.toast({
      title: 'إضافة إلى Apple Wallet — تصور',
      body: 'لم تُضف أي بطاقة. يتطلب ذلك إصدار بطاقة موقّعة من الكليات (PassKit) واعتماداً رسمياً.',
      tone: 'info',
    })

  return (
    <div className={['xt-id', bright ? 'is-bright' : ''].join(' ')} role="dialog" aria-label="البطاقة الجامعية الرقمية">
      <div className="xt-id-glow" aria-hidden />

      {/* ------------------------------ nav bar ------------------------------ */}
      <header className="xt-id-bar">
        <Pressable feedback="dim" className="xt-id-btn" onPress={() => nav.dismiss()} aria-label="إغلاق">
          <X size={17} weight="bold" />
        </Pressable>
        <span className="xt-id-title">البطاقة الجامعية</span>
        <Pressable feedback="dim" className="xt-id-btn" onPress={info} aria-label="عن البطاقة الرقمية">
          <Info size={19} weight="bold" />
        </Pressable>
      </header>

      <div className="xt-id-scroll">
        {/* -------------------------- prototype banner ------------------------- */}
        <motion.div className="xt-id-proto" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <Warning size={16} weight="fill" />
          <span>
            <b>نموذج أولي</b> — ليست بطاقة رسمية ولا تُستخدم للدخول
          </span>
        </motion.div>

        {/* -------------------------------- card ------------------------------- */}
        <div className="xt-id-stage">
          <motion.div
            className="xt-id-card"
            role="button"
            tabIndex={0}
            aria-label={flipped ? 'الوجه الخلفي للبطاقة — اضغط للقلب' : 'الوجه الأمامي للبطاقة — اضغط للقلب'}
            onClick={() => setFlipped((f) => !f)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setFlipped((f) => !f)
            }}
            initial={{ opacity: 0, y: 26, rotateX: 8 }}
            animate={{ opacity: 1, y: 0, rotateX: 0, rotateY: flipped ? 180 : 0 }}
            transition={{ type: 'spring', stiffness: 170, damping: 22, mass: 1 }}
            whileTap={{ scale: 0.985 }}
          >
            {/* ============================ FRONT ============================ */}
            <div className="xt-id-face xt-id-front">
              <BookStroke width={380} stroke={7} color="rgba(255,255,255,.07)" style={{ position: 'absolute', left: -40, bottom: 120, pointerEvents: 'none' }} />
              <span className="xt-id-sheen" key={flipped ? 'b' : 'f'} aria-hidden />
              <span className="xt-id-watermark" aria-hidden>
                PROTOTYPE · نموذج أولي · PROTOTYPE · نموذج أولي
              </span>

              <div className="xt-id-head">
                <div className="col" style={{ gap: 0 }}>
                  <span className="xt-id-eyebrow">بطاقة طالب</span>
                  <span className="xt-id-eyebrow-en en">STUDENT ID · DEMO</span>
                </div>
                <BpcLogo height={30} mono />
              </div>

              <div className="xt-id-person">
                <div className="xt-id-photo" aria-label="مكان صورة الطالب">
                  <User size={46} weight="duotone" />
                  <span>الصورة</span>
                </div>
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="xt-id-name">{STUDENT.fullName}</div>
                  <div className="xt-id-name-en en">{STUDENT.nameEn}</div>
                  <div className="xt-id-label">الرقم الجامعي</div>
                  <div className="xt-id-number num ltr">{STUDENT.id}</div>
                </div>
              </div>

              <div className="xt-id-fields">
                <div>
                  <span>الكلية</span>
                  <b>{STUDENT.college.replace(/^كلية\s+/, '')}</b>
                </div>
                <div>
                  <span>البرنامج</span>
                  <b>هندسة الحاسب</b>
                </div>
                <div>
                  <span>المستوى</span>
                  <b>{STUDENT.levelName}</b>
                </div>
                <div>
                  <span>صالحة حتى</span>
                  <b>{ID_VALID_UNTIL}</b>
                </div>
              </div>

              <div className="xt-id-qrrow">
                <button
                  className="xt-id-qrplate"
                  aria-label="تكبير رمز QR"
                  onClick={(e) => {
                    e.stopPropagation()
                    setZoom(true)
                  }}
                >
                  <QR text={qrText} size={96} />
                </button>
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="xt-id-qr-title">رمز التحقق</div>
                  <div className="xt-id-qr-sub">يحمل عبارة «نموذج أولي» فقط — اضغط للتكبير</div>
                  <div className="xt-id-live">
                    <span className="xt-id-live-dot" />
                    <span className="num ltr">
                      {pad2(now.getHours())}:{pad2(now.getMinutes())}:{pad2(now.getSeconds())}
                    </span>
                    <span>بطاقة حية</span>
                  </div>
                </div>
              </div>

              <div className="xt-id-ribbon">
                <span>نموذج أولي للعرض</span>
                <i />
                <span>غير صالح للاستخدام الرسمي</span>
              </div>
            </div>

            {/* ============================= BACK ============================ */}
            <div className="xt-id-face xt-id-back">
               <BrandArc size={260} stroke={10} color="rgba(222,186,116,.22)" style={{ position: 'absolute', insetInlineStart: -120, bottom: -120, pointerEvents: 'none' }} />
              <div className="xt-id-head">
                <div className="col" style={{ gap: 0 }}>
                  <span className="xt-id-eyebrow">الوجه الخلفي</span>
                  <span className="xt-id-eyebrow-en en">CARD DETAILS</span>
                </div>
                <BpcLogo height={24} mono style={{ opacity: 0.9 }} />
              </div>

              <div className="xt-id-barplate">
                <div className="row between" style={{ marginBottom: 6 }}>
                  <span className="row" style={{ gap: 5 }}>
                    <Books size={14} weight="fill" /> رقم المستعير — المكتبة المركزية
                  </span>
                  <span className="xt-id-barplate-demo">تجريبي</span>
                </div>
                <Barcode39 value={STUDENT.id} height={44} />
                <div className="xt-id-barnum num ltr">*{STUDENT.id}*</div>
              </div>

              <div className="xt-id-backsec">
                <div className="xt-id-backsec-title">في حالة الطوارئ</div>
                <div className="xt-id-backrow">
                  <FirstAidKit size={17} weight="duotone" />
                  <div className="grow">
                    <b>العيادة الطبية</b>
                    <span>{clinic ? `مبنى ${clinic.building} — ${levelName(clinic.level)} · ${clinic.room}` : 'مبنى الخدمات الطلابية'}</span>
                  </div>
                  <PassTag kind="concept">تصوري</PassTag>
                </div>
                <div className="xt-id-backrow">
                  <Phone size={17} weight="duotone" />
                  <div className="grow">
                    <b>جهة الاتصال: ولي الأمر</b>
                    <span className="ltr" style={{ textAlign: 'right' }}>05X XXX XXXX</span>
                  </div>
                  <PassTag kind="demo">تجريبي</PassTag>
                </div>
              </div>

              <div className="xt-id-backsec">
                <div className="xt-id-backsec-title">ملاحظات البطاقة</div>
                <div className="xt-id-note">
                  <span>«{LIB_OFFICIAL.cardRule}».</span>
                  <PassTag kind="official">رسمي · المكتبة المركزية</PassTag>
                </div>
                <button
                  className="xt-id-note is-link"
                  onClick={(e) => {
                    e.stopPropagation()
                    nav.go('home', 'lostFound')
                  }}
                >
                  <span>
                    فقدت بطاقتك؟ أبلغ عنها من <u>المفقودات والمعثورات</u>
                  </span>
                  <Package size={15} weight="bold" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="xt-id-hint">
          <ArrowsClockwise size={14} weight="bold" />
          {flipped ? 'اضغط للعودة إلى الوجه الأمامي' : 'اضغط على البطاقة لقلبها'}
        </div>

        {/* ------------------------------ actions ------------------------------ */}
        <div className="xt-id-actions">
          <Pressable className="xt-wallet-btn" onPress={wallet} aria-label="إضافة إلى Apple Wallet — تصور">
            <Wallet size={24} weight="fill" />
            <span className="col" style={{ gap: 0, alignItems: 'flex-start' }}>
              <small>إضافة إلى</small>
              <b className="en">Apple Wallet</b>
            </span>
            <em>تصور</em>
          </Pressable>

          <div className="xt-id-bright">
            {bright ? <Sun size={22} weight="fill" /> : <SunDim size={22} weight="duotone" />}
            <div className="grow">
              <b>سطوع كامل عند المسح</b>
              <span>ارفع السطوع ليقرأ الماسح الرمز بسهولة</span>
            </div>
            <Toggle checked={bright} onChange={toggleBright} label="سطوع كامل عند المسح" />
          </div>

          <p className="xt-id-foot">
            تصميم تصوري للبطاقة الرقمية — الاسم والرقم والصلاحية بيانات تجريبية. لا ترتبط البطاقة بأي نظام دخول أو بوابة.
          </p>
        </div>
      </div>

      {/* ------------------------------ QR zoom ------------------------------ */}
      <AnimatePresence>
        {zoom && (
          <motion.div className="xt-id-zoom" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setZoom(false)} role="dialog" aria-label="رمز QR مكبّر">
            <motion.div className="xt-id-zoom-card" initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
              <div className="xt-id-zoom-head">
                <BpcLogo height={30} adaptive={false} />
                <span className="xt-id-zoom-proto">نموذج أولي</span>
              </div>
              <QR text={qrText} size={232} className="xt-id-zoom-qr" />
              <div className="xt-id-zoom-name">{STUDENT.fullName}</div>
              <div className="xt-id-zoom-id num ltr">{STUDENT.id}</div>
              <div className="xt-id-zoom-note">
                <Warning size={14} weight="fill" />
                <span>
                  لا يُستخدم للدخول — يحمل نص «<span className="en">BPC CAMPUS PROTOTYPE</span>» فقط
                </span>
              </div>
              <div className="xt-id-zoom-close">اضغط في أي مكان للإغلاق</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
