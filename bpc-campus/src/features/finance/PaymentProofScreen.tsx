import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Camera, Copy, FileArrowUp, Info, Receipt, Sparkle, Storefront, Bank, DotsThreeCircle } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { nav, useStore } from '@/app/store'
import { useParams, useRoute } from '@/app/route'
import { fmtDayMonth, fmtWeekday } from '@/lib/time'
import { Button, Chip, ConceptTag, DemoTag, Field, Notice, Pressable, Screen } from '@/ui'
import {
  METHOD_AR,
  addProof,
  copyText,
  fmtAmount,
  newTrackingNo,
  useFinance,
  useProofs,
  type InstallmentId,
  type Proof,
  type ProofFile,
  type ProofMethod,
} from './data'
import { FilePreview, ProofTimeline, fadeUp } from './parts'

const todayISO = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const METHODS: { id: ProofMethod; icon: Icon }[] = [
  { id: 'cashier', icon: Storefront },
  { id: 'transfer', icon: Bank },
  { id: 'other', icon: DotsThreeCircle },
]

export function PaymentProofScreen() {
  const params = useParams<{ installment?: InstallmentId }>()
  const fin = useFinance()
  const proofs = useProofs()
  const route = useRoute()
  const prevName = useStore((s) => (route.tab && route.depth > 0 ? s.stacks[route.tab][route.depth - 1]?.name : undefined))

  // Installments that can still receive a proof
  const open = fin.items.filter((i) => i.status !== 'paid' && i.status !== 'review')
  const initialTarget: InstallmentId | 'other' = (params.installment && open.some((i) => i.id === params.installment) ? params.installment : open[0]?.id) ?? 'other'

  const [target, setTarget] = useState<InstallmentId | 'other'>(initialTarget)
  const targetInst = fin.items.find((i) => i.id === target)
  const [amount, setAmount] = useState(() => (targetInst ? String(targetInst.amount - targetInst.covered) : ''))
  const [date, setDate] = useState(todayISO)
  const [method, setMethod] = useState<ProofMethod>('cashier')
  const [ref, setRef] = useState('')
  const [note, setNote] = useState('')
  const [file, setFile] = useState<ProofFile | null>(null)
  const [sending, setSending] = useState(false)
  const [doneId, setDoneId] = useState<string | null>(null)
  const [tried, setTried] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const t = fin.items.find((i) => i.id === target)
    if (t) setAmount(String(t.amount - t.covered))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target])

  const amountN = Number(String(amount).replace(/[^\d.]/g, ''))
  const errors = {
    amount: !amountN || amountN <= 0 ? 'أدخل مبلغاً صحيحاً' : amountN > Math.max(fin.remaining, 1) ? `المبلغ أكبر من المتبقي (${fmtAmount(fin.remaining)} ر.س)` : '',
    ref: ref.trim().length < 4 ? 'أدخل رقم الإيصال أو مرجع التحويل' : '',
    file: !file ? 'أرفق صورة الإيصال أو ملف PDF' : '',
    date: !date || date > todayISO() ? 'تاريخ السداد لا يمكن أن يكون في المستقبل' : '',
  }
  const valid = !errors.amount && !errors.ref && !errors.file && !errors.date

  const onFile = (f?: File | null) => {
    if (!f) return
    const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    const isImg = f.type.startsWith('image/')
    if (!isPdf && !isImg) {
      nav.toast({ title: 'نوع الملف غير مدعوم', body: 'أرفق صورة (JPG/PNG/HEIC) أو ملف PDF', tone: 'warning' })
      return
    }
    if (f.size > 10 * 1024 * 1024) {
      nav.toast({ title: 'حجم الملف كبير', body: 'الحد الأقصى 10 ميجابايت', tone: 'warning' })
      return
    }
    setFile({ kind: isPdf ? 'pdf' : 'image', name: f.name, size: f.size, url: isImg ? URL.createObjectURL(f) : undefined })
  }

  const useSample = () => {
    setFile({ kind: 'sample', name: 'إيصال_الصندوق_تجريبي.jpg' })
    if (!ref) setRef(`RC-1448-${Math.floor(10000 + Math.random() * 89999)}`)
  }

  const submit = () => {
    setTried(true)
    if (!valid) {
      nav.toast({ title: 'أكمل البيانات المطلوبة', body: errors.file || errors.ref || errors.amount || errors.date, tone: 'warning' })
      return
    }
    setSending(true)
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    window.setTimeout(
      () => {
        const p: Proof = {
          id: newTrackingNo(),
          installmentId: target === 'other' ? undefined : target,
          amount: amountN,
          paidOn: date,
          ref: ref.trim(),
          method,
          file: file!,
          note: note.trim() || undefined,
          submittedAt: Date.now(),
          status: 'review',
        }
        addProof(p)
        setSending(false)
        setDoneId(p.id)
      },
      reduce ? 150 : 1300,
    )
  }

  const reset = () => {
    setDoneId(null)
    setTried(false)
    setRef('')
    setNote('')
    setFile(null)
  }

  const done = proofs.find((p) => p.id === doneId)

  if (done) return <ProofSuccess proof={done} onAgain={reset} backToFinance={prevName === 'finance'} />

  const nothingDue = fin.remaining === 0
  return (
    <Screen
      title="إرفاق إثبات السداد"
      subtitle="أرفق إيصال الصندوق ليُعتمد ويُحدَّث رصيدك"
      footer={
        <Button full size="lg" loading={sending} disabled={nothingDue} onPress={submit} icon={FileArrowUp}>
          {sending ? 'جارٍ الإرسال…' : 'إرسال إثبات السداد'}
        </Button>
      }
    >
      {nothingDue && (
        <Notice tone="green" title="لا توجد مبالغ مستحقة">
          رسوم الفصل مسددة بالكامل. يمكنك الرجوع إلى صفحة الرسوم لعرض الإيصالات.
        </Notice>
      )}

      {/* --------------------------- What is it for --------------------------- */}
      <motion.section className="fin-col" style={{ gap: 10 }} {...fadeUp(0)}>
        <div className="fin-label">عن أي دفعة؟</div>
        <div className="fin-targets">
          {open.map((i) => (
            <Pressable key={i.id} className={['fin-target', target === i.id ? 'is-on' : ''].join(' ')} onPress={() => setTarget(i.id)} aria-pressed={target === i.id}>
              <span className="fin-target-radio" aria-hidden />
              <span className="grow">
                <span className="t-callout w6 d-block">{i.title}</span>
                <span className="t-footnote ink-3 d-block">يستحق {fmtWeekday(i.due)}، {fmtDayMonth(i.due)}</span>
              </span>
              <span className="t-callout w7 num">{fmtAmount(i.amount - i.covered)}</span>
            </Pressable>
          ))}
          <Pressable className={['fin-target', target === 'other' ? 'is-on' : ''].join(' ')} onPress={() => setTarget('other')} aria-pressed={target === 'other'}>
            <span className="fin-target-radio" aria-hidden />
            <span className="grow">
              <span className="t-callout w6 d-block">دفعة أخرى</span>
              <span className="t-footnote ink-3 d-block">مبلغ جزئي أو سداد مبكر</span>
            </span>
          </Pressable>
        </div>
      </motion.section>

      {/* ------------------------------- Details ------------------------------ */}
      <motion.section className="fin-form" {...fadeUp(1)}>
        <div className="grid-2" style={{ gap: 10 }}>
          <Field label="المبلغ (ر.س)" hint={tried && errors.amount ? <span className="c-red">{errors.amount}</span> : undefined}>
            <div className="fin-input-wrap">
              <input className="input num ltr fin-input-amt" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))} aria-label="المبلغ" placeholder="0" />
              <span className="fin-input-suffix">ر.س</span>
            </div>
          </Field>
          <Field label="تاريخ السداد" hint={tried && errors.date ? <span className="c-red">{errors.date}</span> : undefined}>
            <input className="input num fin-input-date" type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} aria-label="تاريخ السداد" />
          </Field>
        </div>

        <div className="fin-col" style={{ gap: 8 }}>
          <div className="fin-label">طريقة السداد</div>
          <div className="row wrap" style={{ gap: 8 }}>
            {METHODS.map((m) => (
              <Chip key={m.id} icon={m.icon} selected={method === m.id} onPress={() => setMethod(m.id)}>
                {METHOD_AR[m.id]}
              </Chip>
            ))}
          </div>
          {method === 'transfer' && (
            <div className="t-caption ink-3">بيانات الحساب البنكي لم تُعتمد رسمياً بعد — استخدم هذا الخيار فقط إذا وجّهتك الإدارة المالية للتحويل.</div>
          )}
        </div>

        <Field label={method === 'transfer' ? 'رقم مرجع التحويل' : 'رقم الإيصال'} hint={tried && errors.ref ? <span className="c-red">{errors.ref}</span> : 'مطبوع أعلى إيصال الصندوق'}>
          <input className="input ltr fin-input-ref" value={ref} onChange={(e) => setRef(e.target.value)} placeholder={method === 'transfer' ? 'TRX-…' : 'RC-1448-…'} aria-label="رقم الإيصال أو المرجع" autoComplete="off" />
        </Field>
      </motion.section>

      {/* ------------------------------ Attachment ---------------------------- */}
      <motion.section className="fin-col" style={{ gap: 10 }} {...fadeUp(2)}>
        <div className="row between">
          <div className="fin-label">صورة الإيصال</div>
          {tried && errors.file && <span className="t-caption c-red">{errors.file}</span>}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*,application/pdf"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            onFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <AnimatePresence mode="wait" initial={false}>
          {file ? (
            <motion.div key="file" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.2 }}>
              <FilePreview file={file} amount={amountN || 0} onRemove={() => setFile(null)} />
            </motion.div>
          ) : (
            <motion.div key="drop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="fin-col" style={{ gap: 10 }}>
              <Pressable className={['fin-drop', tried && errors.file ? 'is-error' : ''].join(' ')} onPress={() => inputRef.current?.click()} aria-label="اختر صورة أو ملف PDF">
                <span className="fin-drop-icon">
                  <Camera size={26} weight="duotone" />
                </span>
                <span className="t-callout w6">التقط صورة أو اختر ملفاً</span>
                <span className="t-caption ink-3">JPG · PNG · PDF — حتى 10 ميجابايت</span>
              </Pressable>
              <Button variant="plain" icon={Receipt} onPress={useSample}>
                استخدم إيصالاً تجريبياً للعرض
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      <motion.div {...fadeUp(3)}>
        <Field label="ملاحظات (اختياري)">
          <textarea className="textarea" value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثال: سُدد القسط من حساب ولي الأمر" rows={3} style={{ minHeight: 84 }} />
        </Field>
      </motion.div>

      <motion.div className="fin-note" {...fadeUp(4)}>
        <Info size={15} weight="fill" className="c-tint" style={{ flex: '0 0 auto', marginTop: 2 }} />
        <span>
          الميزة تصورية: في النموذج الأولي يُحفظ الطلب على هذا الجهاز فقط ولا يُرسل إلى أي جهة. <ConceptTag label="تصوري" />
        </span>
      </motion.div>
    </Screen>
  )
}

/* ================================ Success ================================= */
function ProofSuccess({ proof, onAgain, backToFinance }: { proof: Proof; onAgain: () => void; backToFinance: boolean }) {
  const fin = useFinance()
  const copy = () => copyText(proof.id).then((ok) => nav.toast({ title: ok ? 'تم نسخ رقم التتبع' : proof.id, tone: ok ? 'success' : 'info' }))
  const goFinance = () => (backToFinance ? nav.pop() : nav.replace('finance'))
  const stats = useMemo(() => ({ remaining: fin.remaining, pending: fin.pending }), [fin])
  return (
    <Screen
      title="تم الإرسال"
      compact
      footer={
        <div className="fin-col" style={{ gap: 6 }}>
          <Button full size="lg" onPress={goFinance}>
            عرض الرسوم الدراسية
          </Button>
          <Button full variant="plain" onPress={onAgain}>
            إرسال إثبات آخر
          </Button>
        </div>
      }
    >
      <div className="fin-success">
        <motion.svg width="96" height="96" viewBox="0 0 96 96" className="fin-success-check" aria-hidden initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 20 }}>
          <circle cx="48" cy="48" r="44" className="fin-success-bg" />
          <motion.circle cx="48" cy="48" r="44" fill="none" className="fin-success-ring" strokeWidth="4" strokeDasharray="277" initial={{ strokeDashoffset: 277 }} animate={{ strokeDashoffset: 0 }} transition={{ duration: 0.6, ease: 'easeOut' }} style={{ rotate: -90, transformOrigin: '48px 48px' }} />
          <motion.path d="M30 49 L43 62 L67 36" fill="none" className="fin-success-tick" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="56" initial={{ strokeDashoffset: 56 }} animate={{ strokeDashoffset: 0 }} transition={{ duration: 0.4, delay: 0.45, ease: 'easeOut' }} />
        </motion.svg>
        <motion.div className="col" style={{ alignItems: 'center', gap: 4 }} {...fadeUp(2)}>
          <h1 className="t-title2" style={{ textAlign: 'center' }}>
            تم استلام إثبات السداد
          </h1>
          <div className="t-subhead ink-2" style={{ textAlign: 'center', maxWidth: 300 }}>
            ستراجع الإدارة المالية الإيصال، وسنُشعرك عند اعتماده وتحديث رصيدك.
          </div>
        </motion.div>
        <motion.div className="fin-track is-center" {...fadeUp(3)}>
          <div className="col" style={{ gap: 0 }}>
            <span className="t-caption ink-3">رقم التتبع</span>
            <span className="fin-mono fin-track-no">{proof.id}</span>
          </div>
          <Button variant="gray" size="sm" icon={Copy} onPress={copy} ariaLabel="نسخ رقم التتبع">
            نسخ
          </Button>
        </motion.div>
      </div>

      <motion.div className="fin-subcard" {...fadeUp(4)}>
        <ProofTimeline proof={proof} />
      </motion.div>

      <motion.div className="fin-summary-line" {...fadeUp(5)}>
        <span>
          المبلغ المرسل <b className="num">{fmtAmount(proof.amount)} ر.س</b>
        </span>
        <span>
          المتبقي بعد الاعتماد <b className="num">{fmtAmount(Math.max(0, stats.remaining - proof.amount))} ر.س</b>
        </span>
      </motion.div>

      <motion.div className="row wrap" style={{ gap: 6, justifyContent: 'center' }} {...fadeUp(6)}>
        <DemoTag label="طلب تجريبي" />
        <ConceptTag label="مدة المراجعة تصورية" />
      </motion.div>
      <motion.div {...fadeUp(7)}>
        <Notice icon={Sparkle} tone="gold" title="جرّب الاعتماد في العرض">
          من صفحة الرسوم، افتح الطلب «قيد المراجعة» واضغط «محاكاة اعتماد الإدارة المالية» لترى أثره على رصيدك وشرط تنزيل الجدول.
        </Notice>
      </motion.div>
    </Screen>
  )
}
