import { useMemo, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import {
  CheckCircle,
  Clock,
  Copy,
  DownloadSimple,
  FilePdf,
  Flask,
  HourglassMedium,
  SealCheck,
  ShareNetwork,
  Stamp,
  Tray,
} from '@phosphor-icons/react'
import { nav } from '@/app/store'
import { useParams } from '@/app/route'
import { STUDENT } from '@/data/student'
import { fmtDayMonth, fmtFull, fmtTime } from '@/lib/time'
import { Badge, BpcLogo, Button, DemoTag, KeyValue, OfficialTag, type ToneName } from '@/ui'
import {
  FEE,
  METHOD_AR,
  approveProof,
  copyText,
  fmtAmount,
  fmtBytes,
  installments,
  summarize,
  useProofs,
  type InstStatus,
  type Proof,
  type ProofFile,
} from './data'

/* ------------------------------ Small helpers ----------------------------- */
export const fadeUp = (i = 0) => ({
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.32, delay: Math.min(i, 10) * 0.04, ease: [0.22, 1, 0.36, 1] as const },
})

/** Amount with a smaller currency label, e.g. 3,000 ر.س */
export function Amount({ value, size = 'md', sign }: { value: number; size?: 'sm' | 'md' | 'lg' | 'xl'; sign?: '-' | '+' }) {
  return (
    <span className={`fin-amt fin-amt-${size}`}>
      <span className="fin-amt-n num">
        {sign === '-' ? '−' : sign === '+' ? '+' : ''}
        {fmtAmount(value)}
      </span>
      <span className="fin-amt-c">ر.س</span>
    </span>
  )
}

/** Provenance chips readable on dark Wallet-style passes. */
export function PassTag({ kind, children }: { kind: 'official' | 'demo'; children?: ReactNode }) {
  const I = kind === 'official' ? SealCheck : Flask
  return (
    <span className={`fin-ptag is-${kind}`}>
      <I size={11} weight="fill" />
      {children ?? (kind === 'official' ? 'رسمي' : 'تجريبي')}
    </span>
  )
}

export const STATUS_META: Record<InstStatus, { label: string; tone: ToneName }> = {
  paid: { label: 'مدفوع', tone: 'green' },
  review: { label: 'قيد المراجعة', tone: 'orange' },
  partial: { label: 'مدفوع جزئياً', tone: 'gold' },
  due: { label: 'مستحق قريباً', tone: 'gold' },
  overdue: { label: 'متأخر', tone: 'red' },
  upcoming: { label: 'قادم', tone: 'slate' },
}

/** Opens an official source: copy the link or open it in a new tab. */
export function openSource(label: string, url: string) {
  nav.alert({
    title: label,
    // zero-width spaces let the long URL wrap inside the alert
    message: url.replace(/([/_.-])/g, '$1\u200b'),
    actions: [
      { label: 'إغلاق', style: 'cancel' },
      {
        label: 'فتح المصدر',
        style: 'primary',
        onPress: () => {
          const w = window.open(url, '_blank', 'noopener')
          if (!w) copyText(url).then((ok) => nav.toast({ title: ok ? 'تم نسخ رابط المصدر' : 'تعذّر فتح الرابط', body: url, tone: ok ? 'success' : 'warning' }))
        },
      },
    ],
  })
}

/** Decorative barcode (deterministic from the receipt number). Not scannable. */
export function Barcode({ value, height = 38 }: { value: string; height?: number }) {
  const bars = useMemo(() => {
    let seed = 0
    for (const ch of value) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0
    const out: { x: number; w: number }[] = []
    let x = 0
    while (x < 236) {
      seed = (seed * 1103515245 + 12345) >>> 0
      const w = 1 + (seed % 3)
      const gap = 1 + ((seed >> 4) % 3)
      out.push({ x, w })
      x += w + gap
    }
    return out
  }, [value])
  return (
    <svg className="fin-barcode" viewBox={`0 0 240 ${height}`} preserveAspectRatio="none" aria-hidden>
      {bars.map((b, i) => (
        <rect key={i} x={b.x + 2} y={0} width={b.w} height={height} rx={0.3} />
      ))}
    </svg>
  )
}

/* ----------------------------- Sample receipt ----------------------------- */
/** A small illustrative cashier receipt used when the presenter has no file to attach. */
export function SampleReceipt({ amount, compact }: { amount: number; compact?: boolean }) {
  return (
    <div className={['fin-sample', compact ? 'is-compact' : ''].join(' ')} aria-label="إيصال تجريبي">
      <div className="fin-sample-head">
        <BpcLogo height={compact ? 16 : 20} adaptive={false} />
        <span>إيصال سداد</span>
      </div>
      <div className="fin-sample-amt num">{fmtAmount(amount)}.00</div>
      <div className="fin-sample-lines">
        <i style={{ width: '82%' }} />
        <i style={{ width: '64%' }} />
        <i style={{ width: '74%' }} />
      </div>
      <div className="fin-sample-stamp">
        <Stamp size={compact ? 14 : 18} weight="duotone" />
      </div>
    </div>
  )
}

/** Preview of an attached proof file. */
export function FilePreview({ file, amount, onRemove }: { file: ProofFile; amount: number; onRemove?: () => void }) {
  return (
    <div className="fin-file">
      <div className="fin-file-thumb">
        {file.kind === 'image' && file.url ? (
          <img src={file.url} alt="معاينة الإيصال المرفق" />
        ) : file.kind === 'pdf' ? (
          <span className="fin-file-pdf">
            <FilePdf size={30} weight="duotone" />
            <b>PDF</b>
          </span>
        ) : (
          <SampleReceipt amount={amount} compact />
        )}
      </div>
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="t-subhead w6 ellipsis ltr" style={{ textAlign: 'right' }}>
          {file.name}
        </div>
        <div className="t-caption ink-3">
          {file.kind === 'sample' ? 'إيصال تجريبي للعرض' : file.kind === 'pdf' ? `ملف PDF · ${fmtBytes(file.size)}` : `صورة · ${fmtBytes(file.size)}`}
        </div>
        <div className="row" style={{ gap: 5, marginTop: 4 }}>
          <CheckCircle size={14} weight="fill" className="c-green" />
          <span className="t-caption c-green w6">جاهز للإرسال</span>
        </div>
      </div>
      {onRemove && (
        <Button variant="gray" size="sm" onPress={onRemove} ariaLabel="إزالة المرفق">
          تغيير
        </Button>
      )}
    </div>
  )
}

/* --------------------------- Proof status timeline ------------------------ */
export function ProofTimeline({ proof }: { proof: Proof }) {
  const approved = proof.status === 'approved'
  const steps = [
    { key: 'rx', title: 'تم الاستلام', sub: `${fmtDayMonth(new Date(proof.submittedAt))} · ${fmtTime(new Date(proof.submittedAt))}`, state: 'done' as const },
    {
      key: 'rv',
      title: 'قيد المراجعة',
      sub: approved ? 'تمت مطابقة الإيصال مع سجل الصندوق' : 'تطابق الإدارة المالية الإيصال مع سجل الصندوق',
      state: approved ? ('done' as const) : ('current' as const),
    },
    {
      key: 'ok',
      title: 'تم الاعتماد',
      sub: approved && proof.approvedAt ? `${fmtDayMonth(new Date(proof.approvedAt))} · ${fmtTime(new Date(proof.approvedAt))} · حُدِّث رصيدك` : 'يُحدَّث رصيدك تلقائياً بعد الاعتماد',
      state: approved ? ('done' as const) : ('todo' as const),
    },
  ]
  return (
    <ol className="fin-steps" aria-label="حالة الطلب">
      {steps.map((s, i) => (
        <motion.li key={s.key} className={`fin-step is-${s.state}`} {...fadeUp(i + 1)}>
          <span className="fin-step-node" aria-hidden>
            {s.state === 'done' ? <CheckCircle size={22} weight="fill" /> : s.state === 'current' ? <HourglassMedium size={14} weight="fill" /> : <span className="fin-step-dot" />}
          </span>
          <div className="grow">
            <div className="t-callout w6">{s.title}</div>
            <div className="t-footnote ink-3">{s.sub}</div>
          </div>
          {s.state === 'current' && <Badge tone="orange">الآن</Badge>}
        </motion.li>
      ))}
    </ol>
  )
}

/* ================================ Sheets ================================== */

/** Receipt sheet (nav.openSheet('finReceipt', {title, id})) — an installment paid at the cashier. */
export function ReceiptSheet() {
  const { id } = useParams<{ id: string }>()
  const inst = installments().find((i) => i.id === id)
  if (!inst || !inst.paidAt || !inst.receipt) {
    return <div className="t-subhead ink-2" style={{ padding: 20 }}>لم يُعثر على الإيصال.</div>
  }
  const share = () => nav.toast({ title: 'تم تجهيز الإيصال للمشاركة', body: 'محاكاة — لا يتم إرسال أي ملف في النموذج الأولي.', tone: 'info' })
  const save = () => nav.toast({ title: 'تم حفظ الإيصال في الملفات', body: `${inst.receipt}.pdf · محاكاة`, tone: 'success' })
  return (
    <div className="fin-col" style={{ gap: 16 }}>
      <div className="fin-receipt">
        <div className="fin-receipt-head">
          <BpcLogo height={30} />
          <div className="col" style={{ gap: 0, alignItems: 'flex-end' }}>
            <span className="t-caption ink-3">رقم الإيصال</span>
            <span className="fin-mono">{inst.receipt}</span>
          </div>
        </div>
        <div className="fin-receipt-hero">
          <span className="fin-receipt-ok">
            <CheckCircle size={16} weight="fill" /> سداد مكتمل
          </span>
          <Amount value={inst.amount} size="xl" />
          <span className="t-footnote ink-3">{inst.title} — رسوم الفصل الدراسي الأول {FEE.year}</span>
        </div>
        <div className="fin-receipt-cut" aria-hidden />
        <KeyValue
          rows={[
            { label: 'اسم الطالب', value: STUDENT.fullName },
            { label: 'الرقم الجامعي', value: <span className="num">{STUDENT.id}</span> },
            { label: 'البرنامج', value: FEE.program },
            { label: 'قناة السداد', value: 'الصندوق', hint: 'القناة الرسمية المعلنة' },
            { label: 'التاريخ', value: fmtFull(inst.paidAt), hint: fmtTime(inst.paidAt) },
          ]}
        />
        <div className="fin-receipt-code">
          <Barcode value={inst.receipt} />
          <span className="fin-mono t-caption ink-3">{inst.receipt}</span>
        </div>
      </div>
      <div className="row wrap" style={{ gap: 6, justifyContent: 'center' }}>
        <DemoTag label="إيصال توضيحي — ليس مستنداً مالياً" />
      </div>
      <div className="grid-2">
        <Button variant="tinted" icon={ShareNetwork} onPress={share}>
          مشاركة
        </Button>
        <Button variant="gray" icon={DownloadSimple} onPress={save}>
          حفظ PDF
        </Button>
      </div>
    </div>
  )
}

/** Proof-tracking sheet (nav.openSheet('finProof', {title, id})). */
export function ProofSheet() {
  const { id } = useParams<{ id: string }>()
  const proofs = useProofs()
  const proof = proofs.find((p) => p.id === id)
  if (!proof) {
    return (
      <div className="col" style={{ alignItems: 'center', padding: 24, gap: 8 }}>
        <Tray size={28} className="ink-3" />
        <div className="t-subhead ink-2">لم يُعثر على الطلب — ربما أُعيد ضبط بيانات العرض.</div>
      </div>
    )
  }
  const inst = installments().find((i) => i.id === proof.installmentId)
  const approve = () => {
    const before = summarize(proofs).remaining
    approveProof(proof.id)
    const after = Math.max(0, before - proof.amount)
    nav.closeSheet()
    nav.toast({
      title: 'اعتمدت الإدارة المالية إثبات السداد',
      body: after === 0 ? 'سُدِّدت رسوم الفصل بالكامل — لا يوجد ما يمنع تنزيل جدول الفصل التالي.' : `المتبقي الآن ${fmtAmount(after)} ر.س`,
      tone: 'success',
    })
  }
  const copy = () => copyText(proof.id).then((ok) => nav.toast({ title: ok ? 'تم نسخ رقم التتبع' : proof.id, tone: ok ? 'success' : 'info' }))
  return (
    <div className="fin-col" style={{ gap: 18 }}>
      <div className="fin-track">
        <div className="col" style={{ gap: 2 }}>
          <span className="t-caption ink-3">رقم التتبع</span>
          <span className="fin-mono fin-track-no">{proof.id}</span>
        </div>
        <Button variant="gray" size="sm" icon={Copy} onPress={copy} ariaLabel="نسخ رقم التتبع">
          نسخ
        </Button>
      </div>

      <ProofTimeline proof={proof} />

      <div className="fin-subcard">
        <KeyValue
          rows={[
            { label: 'البند', value: inst ? inst.title : 'دفعة أخرى' },
            { label: 'المبلغ', value: <Amount value={proof.amount} size="sm" /> },
            { label: 'تاريخ السداد', value: fmtFull(new Date(proof.paidOn + 'T12:00:00')) },
            { label: 'طريقة السداد', value: METHOD_AR[proof.method] },
            { label: 'رقم الإيصال / المرجع', value: <span className="fin-mono">{proof.ref}</span> },
          ]}
        />
        <FilePreview file={proof.file} amount={proof.amount} />
      </div>

      {proof.status === 'review' ? (
        <div className="fin-sim">
          <div className="row" style={{ gap: 6 }}>
            <DemoTag label="للعرض التقديمي" />
          </div>
          <div className="t-footnote ink-2">في التطبيق الفعلي تعتمد الإدارة المالية الطلب من لوحة التحكم. جرّب الأثر على رصيدك:</div>
          <Button variant="filled" full icon={SealCheck} onPress={approve}>
            محاكاة اعتماد الإدارة المالية
          </Button>
        </div>
      ) : (
        <div className="row" style={{ gap: 8, justifyContent: 'center' }}>
          <CheckCircle size={18} weight="fill" className="c-green" />
          <span className="t-subhead w6 c-green">معتمد ومُحتسب في رصيدك</span>
        </div>
      )}
    </div>
  )
}

/* ------------------------------ Source line ------------------------------- */
export function SourceLine({ text, source, url }: { text?: ReactNode; source: string; url: string }) {
  return (
    <div className="fin-source">
      <OfficialTag source={source} />
      {text && <span>{text}</span>}
      <button className="fin-source-link" onClick={() => openSource(source, url)}>
        عرض المصدر
      </button>
    </div>
  )
}

export function EmptyLine({ icon: I = Clock, children }: { icon?: typeof Clock; children: ReactNode }) {
  return (
    <div className="row t-footnote ink-3" style={{ gap: 6 }}>
      <I size={15} />
      {children}
    </div>
  )
}

