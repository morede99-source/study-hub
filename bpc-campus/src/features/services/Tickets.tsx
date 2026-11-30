import { useState } from 'react'
import { motion } from 'framer-motion'
import type { Icon } from '@phosphor-icons/react'
import { Megaphone, Lightbulb, Star, Wrench, CheckCircle, CaretLeft, Copy, Tray, ArrowRight } from '@phosphor-icons/react'
import { useParams } from '@/app/route'
import { Badge, DemoTag, EmptyState, IconTile, ListGroup, Pressable, useNow, type ToneName } from '@/ui'
import { fmtDayMonth, fmtRelative, fmtTime } from '@/lib/time'
import { roomByCode, buildingByNumber, levelName } from '@/data/campus'
import { deptById, ticketStatus, type FbType, type Ticket, type TicketStatus } from './data'
import { copyText, useTickets } from './shared'

/* ----------------------------- Feedback meta ------------------------------ */
export const FB_META: Record<FbType, { label: string; noun: string; icon: Icon; tone: ToneName; prefix: string; submit: string; done: string; final: string; intro: string }> = {
  complaint: { label: 'شكوى', noun: 'الشكوى', icon: Megaphone, tone: 'red', prefix: 'CMP', submit: 'إرسال الشكوى', done: 'تم استلام شكواك', final: 'تم الحل', intro: 'صف المشكلة بوضوح، وسنحيلها إلى الجهة المختصة. تابع حالتها برقمها المرجعي.' },
  suggestion: { label: 'اقتراح', noun: 'الاقتراح', icon: Lightbulb, tone: 'gold', prefix: 'SUG', submit: 'إرسال الاقتراح', done: 'شكراً على اقتراحك', final: 'تمت دراسة المقترح', intro: 'فكرة تحسّن تجربة الطلاب؟ شاركنا بها، وستصل إلى الجهة المعنية للدراسة.' },
  rating: { label: 'تقييم خدمة', noun: 'التقييم', icon: Star, tone: 'indigo', prefix: 'RAT', submit: 'إرسال التقييم', done: 'شكراً لتقييمك', final: 'تمت المراجعة', intro: 'قيّم تجربتك بعد زيارة أي إدارة. تقييمك يساعد مركز الجودة على تحسين الخدمة.' },
  issue: { label: 'بلاغ عطل', noun: 'البلاغ', icon: Wrench, tone: 'orange', prefix: 'ISS', submit: 'إرسال البلاغ', done: 'تم استلام بلاغك', final: 'تم الإصلاح', intro: 'عطل في قاعة أو معمل أو مرفق؟ حدد المكان بدقة وأرفق صورة إن أمكن.' },
}

export const ISSUE_CATS: { id: string; label: string }[] = [
  { id: 'ac', label: 'التكييف' },
  { id: 'power', label: 'الكهرباء والإنارة' },
  { id: 'net', label: 'الإنترنت والشبكة' },
  { id: 'av', label: 'جهاز العرض والصوت' },
  { id: 'lab', label: 'أجهزة المعمل' },
  { id: 'clean', label: 'النظافة' },
  { id: 'furniture', label: 'الأثاث' },
  { id: 'water', label: 'المياه ودورات المياه' },
]
export const issueCatLabel = (id?: string) => ISSUE_CATS.find((c) => c.id === id)?.label

export const STATUS_META: Record<TicketStatus, { label: string; tone: ToneName }> = {
  received: { label: 'تم الاستلام', tone: 'blue' },
  review: { label: 'قيد المراجعة', tone: 'orange' },
  resolved: { label: 'مغلق', tone: 'green' },
}

export function locationText(code?: string) {
  if (!code) return undefined
  if (code.startsWith('common-')) {
    const [, b, l] = code.split('-')
    return `مبنى ${b} · ${levelName(Number(l))} · منطقة عامة`
  }
  const r = roomByCode(code)
  if (!r) return code
  const b = buildingByNumber(r.building)
  return `${r.kind === 'lecture' ? `القاعة ${r.code}` : `${r.name} · ${r.code}`} — مبنى ${b?.number} · ${levelName(r.level)}`
}

/* -------------------------------- Timeline -------------------------------- */
export interface Step {
  label: string
  sub?: string
  at?: number
  state: 'done' | 'current' | 'todo'
}

export function ticketSteps(t: Ticket, now = Date.now()): Step[] {
  const s = ticketStatus(t, now)
  const meta = FB_META[t.type]
  const dept = deptById(t.deptId)
  const routed = t.type === 'issue' ? 'المعامل والتجهيزات / التشغيل والصيانة' : dept?.short ?? 'الجهة المختصة'
  const u = t.updates ?? []
  return [
    { label: 'تم الاستلام', sub: `برقم ${t.id}`, at: t.createdAt, state: 'done' },
    {
      label: 'قيد المراجعة',
      sub: u[0]?.text ?? `يُحال إلى: ${routed}`,
      at: s === 'received' ? undefined : u[0]?.at ?? t.createdAt + 60000,
      state: s === 'received' ? 'current' : 'done',
    },
    {
      label: meta.final,
      sub: s === 'resolved' ? u[1]?.text ?? 'أُغلق الطلب' : 'المدة المتوقعة: 3 أيام عمل (تجريبي)',
      at: s === 'resolved' ? u[1]?.at : undefined,
      state: s === 'resolved' ? 'done' : s === 'review' ? 'current' : 'todo',
    },
  ]
}

export function Timeline({ steps }: { steps: Step[] }) {
  return (
    <ol className="svc-timeline">
      {steps.map((st, i) => (
        <motion.li key={i} className={`svc-tl-step is-${st.state}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.04 }}>
          <span className="svc-tl-dot" aria-hidden>
            {st.state === 'done' ? <CheckCircle size={22} weight="fill" /> : <span className="svc-tl-ring" />}
          </span>
          <div className="svc-tl-body">
            <div className="row between" style={{ alignItems: 'baseline' }}>
              <span className="t-subhead w6">{st.label}</span>
              {st.at && (
                <span className="t-caption ink-3 num">
                  {fmtDayMonth(new Date(st.at))} · {fmtTime(new Date(st.at))}
                </span>
              )}
            </div>
            {st.sub && <div className="t-footnote ink-2">{st.sub}</div>}
          </div>
        </motion.li>
      ))}
    </ol>
  )
}

/* ------------------------------ Ticket detail ----------------------------- */
export function TicketDetail({ t }: { t: Ticket }) {
  const now = useNow(15000)
  const meta = FB_META[t.type]
  const s = ticketStatus(t, now.getTime())
  const dept = deptById(t.deptId)
  return (
    <div className="svc-stack" style={{ gap: 14 }}>
      <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
        <IconTile icon={meta.icon} tone={meta.tone} size={44} />
        <div className="grow">
          <div className="t-headline">{t.title}</div>
          <div className="row wrap" style={{ gap: 6, marginTop: 4 }}>
            <Badge tone={STATUS_META[s].tone}>{STATUS_META[s].label}</Badge>
            <span className="t-caption ink-3">{meta.label}</span>
            {t.demo && <DemoTag label="سجل تجريبي" />}
          </div>
        </div>
      </div>
      <button type="button" className="svc-ref" onClick={() => copyText(t.id, 'تم نسخ الرقم المرجعي')} aria-label="نسخ الرقم المرجعي">
        <span className="t-caption ink-3">الرقم المرجعي</span>
        <span className="en num w7">{t.id}</span>
        <Copy size={16} weight="bold" />
      </button>
      <div className="svc-panel">
        <Timeline steps={ticketSteps(t, now.getTime())} />
      </div>
      {(t.body || t.room || dept || t.rating) && (
        <div className="svc-panel svc-stack" style={{ gap: 8 }}>
          {dept && (
            <div className="row between t-footnote">
              <span className="ink-3">الجهة</span>
              <span className="w6">{dept.short}</span>
            </div>
          )}
          {t.room && (
            <div className="row between t-footnote" style={{ alignItems: 'flex-start' }}>
              <span className="ink-3 nowrap">الموقع</span>
              <span className="w6" style={{ textAlign: 'end' }}>{locationText(t.room)}</span>
            </div>
          )}
          {t.rating ? (
            <div className="row between t-footnote">
              <span className="ink-3">التقييم</span>
              <span className="row" style={{ gap: 2, color: 'var(--gold)' }}>
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} size={15} weight={i < t.rating! ? 'fill' : 'regular'} />
                ))}
              </span>
            </div>
          ) : null}
          {t.body && <div className="t-footnote ink-2" style={{ whiteSpace: 'pre-wrap' }}>{t.body}</div>}
        </div>
      )}
    </div>
  )
}

/* --------------------------- «بلاغاتي» sheet ------------------------------ */
export function TicketsSheet() {
  const { open } = useParams<{ open?: string }>()
  const tickets = useTickets()
  const now = useNow(15000).getTime()
  const [sel, setSel] = useState<string | undefined>(open)
  const t = tickets.find((x) => x.id === sel)
  if (t)
    return (
      <div className="svc-stack" style={{ gap: 12 }}>
        <Pressable feedback="dim" className="link-btn row" style={{ gap: 4, alignSelf: 'flex-start' }} onPress={() => setSel(undefined)}>
          <ArrowRight size={16} weight="bold" />
          كل البلاغات
        </Pressable>
        <TicketDetail t={t} />
      </div>
    )
  if (!tickets.length) return <EmptyState icon={Tray} title="لا توجد بلاغات" message="ستظهر هنا الشكاوى والمقترحات والبلاغات التي ترسلها." />
  const active = tickets.filter((x) => ticketStatus(x, now) !== 'resolved')
  const closed = tickets.filter((x) => ticketStatus(x, now) === 'resolved')
  const Row = ({ x }: { x: Ticket }) => {
    const m = FB_META[x.type]
    const s = ticketStatus(x, now)
    return (
      <Pressable feedback="none" className="list-row is-pressable" onPress={() => setSel(x.id)}>
        <IconTile icon={m.icon} tone={m.tone} size={30} />
        <div className="list-row-main">
          <div className="list-row-text">
            <div className="list-row-title clamp-2">{x.title}</div>
            <div className="list-row-sub">
              <span className="en num">{x.id}</span> · {fmtRelative(new Date(x.createdAt), new Date(now))}
            </div>
          </div>
          <Badge tone={STATUS_META[s].tone}>{STATUS_META[s].label}</Badge>
          <CaretLeft className="list-row-chev" size={15} weight="bold" />
        </div>
      </Pressable>
    )
  }
  return (
    <div className="svc-stack" style={{ gap: 18 }}>
      {active.length > 0 && (
        <ListGroup header={`قيد المتابعة · ${active.length}`}>
          {active.map((x) => (
            <Row key={x.id} x={x} />
          ))}
        </ListGroup>
      )}
      {closed.length > 0 && (
        <ListGroup header="مغلقة">
          {closed.map((x) => (
            <Row key={x.id} x={x} />
          ))}
        </ListGroup>
      )}
    </div>
  )
}
