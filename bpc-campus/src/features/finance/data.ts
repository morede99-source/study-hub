/* ============================================================================
   Finance — data layer.

   OFFICIAL (bpc.edu.sa, research/finance.md §A1–A3):
     Computer Engineering, academic year 1448 AH — semester fee 30,000 SAR,
     partial grant from the colleges 17,500 (58.3%), fee after grant 12,500,
     2,500 paid at registration (counted toward the semester fee), the rest in
     installments, full semester fee before the next semester's schedule is
     issued, grant continues only with regular payment. Payment channel named
     officially: the college cashier «الصندوق» with a payment receipt.

   NOT PUBLISHED (finance.md §B): bank name / account / IBAN / SADAD biller,
   number of installments and due dates, late penalties, refund policy.
   → placeholders only («بانتظار اعتماد البيانات الرسمية»).

   DEMO: the student's installment plan, payments, receipts and proof
   submissions. Dates are relative to "today" so the live demo is coherent
   (the home notice says the third installment is due in 10 days).
   ========================================================================== */
import { useMemo } from 'react'
import { setFlag, store, useFlag } from '@/app/store'
import { addDays, startOfDay } from '@/lib/time'

/* ------------------------------ Official facts ---------------------------- */
export const FIN_SRC = {
  short: 'التخصصات والرسوم 1448هـ',
  label: 'التخصصات المتاحة والرسوم الدراسية والمنح الجزئية — العام 1448هـ (PDF، ص 8)',
  url: 'https://www.bpc.edu.sa/images/academia/centers/admission/admission_department/2-AvailablemajorsLatest_ar.pdf',
}
export const TRANSFER_SRC = {
  short: 'إجراءات التحويل — ص 7',
  url: FIN_SRC.url,
}

export const FEE = {
  program: 'هندسة الحاسب',
  college: 'كلية الهندسة وتقنية المعلومات',
  year: '1448 هـ',
  semester: 30000, // «الرسوم الفصلية»
  grant: 17500, // «مبلغ المنحة الجزئية المقدمة من الكليات»
  after: 12500, // «الرسوم بعد خصم مبلغ المنحة»
  atRegistration: 2500, // «الدفعة المطلوبة عند التسجيل»
  pct: '58.3%', // «نسبة المنحة الجزئية»
}

/** Quoted exactly from S1 p.8 «ملحوظة». */
export const RULE_INSTALLMENTS = 'يسدد الطالب 2500 ريال عند التسجيل وتحسب كدفعة من الرسوم ثم يسدد باقي المبلغ على أقساط بشرط أن يسدد كامل رسوم الفصل قبل تنزيل جدول للفصل التالي.'
export const RULE_GRANT = 'يستمر الدعم المقدم من الكلية للطالب طوال فترة دراسته بشرط انتظامه في السداد، ويتوقف الدعم في حالة عدم الانتظام أو حصول الطالب على منحة من خارج الكليات.'
/** S1 p.7 (transfer students) — the only payment channel named on the site. */
export const RULE_CASHIER = 'يسدد الطالب في الصندوق رسوم التسجيل 2500 ريال.'
/** S1 p.3, admission step 7. */
export const RULE_RECEIPT = 'تسليم الملف لإدارة القبول والشهادات وإيصال السداد.'

export const PENDING = 'بانتظار اعتماد البيانات الرسمية'

/** Official contacts usable for fee questions (finance.md §C). */
export const FIN_CONTACTS = {
  admEmail: 'adm.grants@bpc.edu.sa',
  admManager: '+966 59 259 7417',
  contactSrc: 'https://www.bpc.edu.sa/ar/contact_arabic/contact_coll_college',
  admSrc: 'https://www.bpc.edu.sa/ar/centers_arabic/admission_grants_ar',
}

/* ------------------------------- Demo plan -------------------------------- */
export type InstallmentId = 'reg' | 'i1' | 'i2' | 'i3'
export interface Installment {
  id: InstallmentId
  title: string
  short: string
  amount: number
  due: Date
  /** demo: the base payment made at the cashier */
  paidAt?: Date
  receipt?: string
}

/**
 * Days the cashier is closed: the Saudi weekend (Fri/Sat) and the two fixed
 * national holidays in the official calendar (National Day 23 Sep, Founding
 * Day 22 Feb — research/calendar_rules.md A2).
 */
const isClosed = (d: Date) => d.getDay() === 5 || d.getDay() === 6 || (d.getMonth() === 8 && d.getDate() === 23) || (d.getMonth() === 1 && d.getDate() === 22)

/** A demo date `dayOffset` days from today, snapped back to the previous working day. */
const at = (dayOffset: number, h: number, m: number) => {
  let d = startOfDay(addDays(new Date(), dayOffset))
  while (isClosed(d)) d = addDays(d, -1)
  d.setHours(h, m, 0, 0)
  return d
}

/**
 * Demo installment plan for the current semester (sums to the official 12,500).
 * Computed once per session so every screen (Home, Finance, Profile, Payment)
 * shows the same dates: 9,500 paid, third installment 3,000 due in 10 days.
 */
let planCache: Installment[] | null = null
export function installments(): Installment[] {
  if (!planCache)
    planCache = [
      { id: 'reg', title: 'دفعة التسجيل', short: 'التسجيل', amount: FEE.atRegistration, due: at(-99, 9, 0), paidAt: at(-99, 9, 42), receipt: 'RC-1448-01742' },
      { id: 'i1', title: 'القسط الأول', short: 'القسط 1', amount: 3500, due: at(-66, 12, 0), paidAt: at(-68, 10, 15), receipt: 'RC-1448-04318' },
      { id: 'i2', title: 'القسط الثاني', short: 'القسط 2', amount: 3500, due: at(-28, 12, 0), paidAt: at(-29, 11, 5), receipt: 'RC-1448-07905' },
      { id: 'i3', title: 'القسط الثالث', short: 'القسط 3', amount: 3000, due: at(10, 12, 0) },
    ]
  return planCache
}

/* --------------------------- Proof submissions ---------------------------- */
export type ProofMethod = 'cashier' | 'transfer' | 'other'
export const METHOD_AR: Record<ProofMethod, string> = {
  cashier: 'الصندوق',
  transfer: 'تحويل بنكي',
  other: 'أخرى',
}
export interface ProofFile {
  kind: 'image' | 'pdf' | 'sample'
  name: string
  size?: number
  url?: string // object URL (session only)
}
export interface Proof {
  id: string // tracking number
  installmentId?: InstallmentId
  amount: number
  paidOn: string // yyyy-mm-dd
  ref: string
  method: ProofMethod
  file: ProofFile
  note?: string
  submittedAt: number
  status: 'review' | 'approved'
  approvedAt?: number
}

export const PROOFS_FLAG = 'fin.proofs'
export const useProofs = () => useFlag<Proof[]>(PROOFS_FLAG, [])
export const getProofs = (): Proof[] => store.get().flags[PROOFS_FLAG] ?? []

export function addProof(p: Proof) {
  setFlag(PROOFS_FLAG, [p, ...getProofs()])
}
export function approveProof(id: string) {
  setFlag(
    PROOFS_FLAG,
    getProofs().map((p) => (p.id === id ? { ...p, status: 'approved', approvedAt: Date.now() } : p)),
  )
}
export function newTrackingNo() {
  const n = Math.floor(10000 + Math.random() * 89999)
  return `FIN-48-${n}`
}

/* -------------------------------- Summary --------------------------------- */
export type InstStatus = 'paid' | 'review' | 'partial' | 'due' | 'overdue' | 'upcoming'
export interface InstallmentState extends Installment {
  status: InstStatus
  covered: number
  /** proof that covers this installment (approved or in review) */
  proof?: Proof
}
export interface FinanceSummary {
  items: InstallmentState[]
  paid: number
  remaining: number
  pending: number // amounts in proofs under review
  pct: number
  next?: InstallmentState
  inReview: Proof[]
  settled: boolean
}

export function summarize(proofs: Proof[], now = new Date()): FinanceSummary {
  const base = installments()
  const basePaid = base.filter((i) => i.paidAt).reduce((s, i) => s + i.amount, 0)
  const approved = proofs.filter((p) => p.status === 'approved').reduce((s, p) => s + p.amount, 0)
  const inReview = proofs.filter((p) => p.status === 'review')
  const paid = Math.min(FEE.after, basePaid + approved)
  const remaining = Math.max(0, FEE.after - paid)
  const pending = Math.min(remaining, inReview.reduce((s, p) => s + p.amount, 0))

  let pool = paid
  let firstOpen = true
  const items: InstallmentState[] = base.map((i) => {
    const covered = Math.min(i.amount, pool)
    pool -= covered
    const proof = proofs.find((p) => p.installmentId === i.id)
    let status: InstStatus
    if (covered >= i.amount) status = 'paid'
    else if (proof && proof.status === 'review') status = 'review'
    else if (covered > 0) status = 'partial'
    else if (i.due.getTime() < now.getTime()) status = 'overdue'
    else status = firstOpen ? 'due' : 'upcoming'
    if (status !== 'paid') firstOpen = false
    return { ...i, covered, status, proof }
  })
  const next = items.find((i) => i.status !== 'paid')
  return { items, paid, remaining, pending, pct: paid / FEE.after, next, inReview, settled: remaining === 0 }
}

export function useFinance(): FinanceSummary {
  const proofs = useProofs()
  return useMemo(() => summarize(proofs), [proofs])
}

/* --------------------------------- Helpers -------------------------------- */
export const fmtAmount = (n: number) => new Intl.NumberFormat('en-US').format(Math.round(n))
export const daysUntil = (d: Date, from = new Date()) => Math.ceil((startOfDay(d).getTime() - startOfDay(from).getTime()) / 86400000)

export function daysLabel(n: number) {
  if (n === 0) return 'اليوم'
  if (n === 1) return 'غداً'
  if (n === 2) return 'بعد يومين'
  if (n >= 3 && n <= 10) return `بعد ${n} أيام`
  return `بعد ${n} يوماً`
}
export function daysUnit(n: number) {
  return n === 1 ? 'يوم' : n === 2 ? 'يومان' : n >= 3 && n <= 10 ? 'أيام' : 'يوماً'
}

export function fmtBytes(n?: number) {
  if (!n) return ''
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

/** Copy to clipboard with a graceful fallback (the prototype has no native share sheet). */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
