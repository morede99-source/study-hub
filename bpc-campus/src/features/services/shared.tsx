import { useMemo, type ReactNode } from 'react'
import type { Icon } from '@phosphor-icons/react'
import {
  Phone,
  DeviceMobile,
  EnvelopeSimple,
  WhatsappLogo,
  Globe,
  Printer,
  Mailbox,
  XLogo,
  FacebookLogo,
  InstagramLogo,
  LinktreeLogo,
  Copy,
  ArrowSquareOut,
  PhoneCall,
  PaperPlaneTilt,
} from '@phosphor-icons/react'
import { nav, useFlag } from '@/app/store'
import { IconTile, OfficialTag, StatusDot, useNow, type ToneName } from '@/ui'
import { FLAG, SOURCES, contactById, openState, seedTickets, type Booking, type ContactEntry, type DeptLink, type Hours, type SourceKey, type Ticket } from './data'

/* ------------------------------ Clipboard / links ------------------------- */
function legacyCopy(text: string): boolean {
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

/** Copy to clipboard from a click handler; always reports the result with a toast. */
export function copyText(text: string, what = 'تم النسخ') {
  const done = () => nav.toast({ title: what, body: text, tone: 'success' })
  const fail = () => nav.toast({ title: 'تعذّر النسخ', body: 'حدّد النص واضغط عليه مطولاً لنسخه يدوياً.', tone: 'danger' })
  try {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(done, () => (legacyCopy(text) ? done() : fail()))
      return
    }
  } catch {
    /* fall through */
  }
  if (legacyCopy(text)) done()
  else fail()
}

/** Open a tel:/mailto:/https: link from a handler. */
export function openHref(href: string) {
  try {
    if (/^https?:/i.test(href)) {
      const w = window.open(href, '_blank', 'noopener,noreferrer')
      if (!w) nav.toast({ title: 'تعذّر فتح الرابط', body: href, tone: 'warning' })
      return
    }
    const a = document.createElement('a')
    a.href = href
    a.rel = 'noopener'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  } catch {
    nav.toast({ title: 'تعذّر فتح الرابط', body: href, tone: 'warning' })
  }
}

/** iOS-style confirmation before dialing / composing / leaving the app. */
export function confirmContact(c: ContactEntry, context?: string) {
  if (!c.href) return copyText(c.copy)
  const isTel = c.href.startsWith('tel:')
  const isMail = c.href.startsWith('mailto:')
  const isWa = c.href.includes('wa.me')
  const action = isTel ? 'اتصال' : isMail ? 'إنشاء رسالة' : isWa ? 'فتح واتساب' : 'فتح الرابط'
  nav.alert({
    title: c.ext ? `${c.value} · تحويلة ${c.ext}` : c.value,
    message: [context ?? c.title, isWa || (!isTel && !isMail) ? 'سيُفتح خارج التطبيق.' : ''].filter(Boolean).join('\n'),
    actions: [
      { label: 'إلغاء', style: 'cancel' },
      { label: 'نسخ', onPress: () => copyText(c.copy) },
      { label: action, style: 'primary', onPress: () => openHref(c.href!) },
    ],
  })
}

/* --------------------------------- Kinds ---------------------------------- */
export const KIND_ICON: Record<ContactEntry['kind'], Icon> = {
  phone: Phone,
  mobile: DeviceMobile,
  email: EnvelopeSimple,
  whatsapp: WhatsappLogo,
  web: Globe,
  fax: Printer,
  post: Mailbox,
  social: Globe,
}
export const KIND_TONE: Record<ContactEntry['kind'], ToneName> = {
  phone: 'green',
  mobile: 'green',
  email: 'blue',
  whatsapp: 'green',
  web: 'indigo',
  fax: 'slate',
  post: 'slate',
  social: 'slate',
}
const SOCIAL_ICON: Record<string, Icon> = { x: XLogo, facebook: FacebookLogo, instagram: InstagramLogo, linktree: LinktreeLogo }
export const contactIcon = (c: ContactEntry) => SOCIAL_ICON[c.id] ?? KIND_ICON[c.kind]

function actionIcon(c: ContactEntry): Icon {
  if (!c.href) return Copy
  if (c.href.startsWith('tel:')) return PhoneCall
  if (c.href.startsWith('mailto:')) return PaperPlaneTilt
  if (c.href.includes('wa.me')) return WhatsappLogo
  return ArrowSquareOut
}
const actionLabel = (c: ContactEntry) => (c.href?.startsWith('tel:') ? 'اتصال' : c.href?.startsWith('mailto:') ? 'مراسلة' : c.href?.includes('wa.me') ? 'واتساب' : 'فتح')

/* ------------------------------- Contact row ------------------------------ */
/**
 * A contact line: label + official tag, the value as selectable LTR text,
 * a copy button and the tel:/mailto:/wa.me link as a convenience.
 */
export function ContactRow({ c, showTitle, highlight }: { c: ContactEntry; showTitle?: boolean; highlight?: boolean }) {
  const I = contactIcon(c)
  const A = actionIcon(c)
  return (
    <div className={['list-row', 'svc-contact', highlight ? 'is-flash' : ''].join(' ')} id={`contact-${c.id}`}>
      <IconTile icon={I} tone={KIND_TONE[c.kind]} size={30} />
      <div className="list-row-main">
        <div className="list-row-text">
          <div className="svc-contact-label">
            <span className={showTitle ? 'svc-contact-title' : ''}>{showTitle ? c.title : c.label ?? c.title}</span>
            <OfficialTag compact source={SOURCES[c.source].label} />
          </div>
          <div className={['svc-contact-value', c.kind === 'web' || c.kind === 'social' || c.kind === 'email' ? 'is-text' : ''].join(' ')}>
            <span className="ltr svc-selectable num">{c.value}</span>
            {c.ext && (
              <span className="svc-ext">
                تحويلة <span className="num">{c.ext}</span>
              </span>
            )}
          </div>
          {c.note && <div className="svc-contact-note">{c.note}</div>}
        </div>
        <div className="svc-contact-actions">
          <button type="button" className="svc-round" aria-label={`نسخ ${c.title}`} onClick={() => copyText(c.copy)}>
            <Copy size={17} weight="bold" />
          </button>
          {c.href && (
            <a
              className="svc-round is-primary"
              href={c.href}
              target={c.href.startsWith('http') ? '_blank' : undefined}
              rel="noopener noreferrer"
              aria-label={`${actionLabel(c)}: ${c.title}`}
            >
              <A size={17} weight="fill" />
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

/** `owner`: the department name — rows whose title differs from it show their own title. */
export function ContactRows({ ids, showTitle, owner }: { ids: string[]; showTitle?: boolean; owner?: string }) {
  return (
    <>
      {ids.map((id) => {
        const c = contactById(id)
        return c ? <ContactRow key={id} c={c} showTitle={showTitle || (owner != null && c.title !== owner)} /> : null
      })}
    </>
  )
}

/* ------------------------------- Open status ------------------------------ */
export function useOpenState(h: Hours) {
  const now = useNow(30000)
  return useMemo(() => openState(h, now), [h, now])
}

export function OpenStatus({ hours, detail, size = 'sm' }: { hours: Hours; detail?: boolean; size?: 'sm' | 'md' }) {
  const s = useOpenState(hours)
  const tone = s.open ? (s.soon ? 'orange' : 'green') : 'red'
  return (
    <span className={['svc-status', `is-${tone}`, size === 'md' ? 'is-md' : ''].join(' ')}>
      <StatusDot tone={tone} pulse={s.open && size === 'md'} />
      <span>{s.open ? (s.soon ? 'يغلق قريباً' : 'مفتوح') : 'مغلق'}</span>
      {detail && s.detail && <span className="svc-status-detail">· {s.detail}</span>}
    </span>
  )
}

/* ---------------------------------- Sources ------------------------------- */
export function Src({ k, compact }: { k: SourceKey; compact?: boolean }) {
  return <OfficialTag compact={compact} source={SOURCES[k].label} />
}

export function SourceList({ keys, title = 'المصادر الرسمية' }: { keys: SourceKey[]; title?: string }) {
  const uniq = [...new Set(keys)]
  if (!uniq.length) return null
  return (
    <div className="svc-sources">
      <div className="svc-sources-title">{title}</div>
      {uniq.map((k) => (
        <a key={k} className="svc-source" href={SOURCES[k].url} target="_blank" rel="noopener noreferrer">
          <span className="svc-source-label">{SOURCES[k].label}</span>
          <span className="svc-source-url en ellipsis">{SOURCES[k].url.replace(/^https?:\/\/(www\.)?/, '')}</span>
        </a>
      ))}
    </div>
  )
}

/* -------------------------------- Navigation ------------------------------ */
export function runLink(l: DeptLink) {
  if (l.href) return openHref(l.href)
  if (l.sheet) return nav.openSheet(l.screen, { title: l.label, ...(l.params ?? {}) })
  if (l.present) return nav.present(l.screen, l.params)
  if (l.tab) return nav.go(l.tab, l.screen, l.params)
  nav.push(l.screen, l.params)
}

export function askAssistant(q: string) {
  nav.go('assistant', 'assistant', { ask: q, _n: Date.now() })
}

/* --------------------------------- Flags ---------------------------------- */
export function useBookings(): Booking[] {
  return useFlag<Booking[]>(FLAG.bookings, [])
}
const SEEDS = seedTickets()
export function useTickets(): Ticket[] {
  const mine = useFlag<Ticket[]>(FLAG.tickets, [])
  return useMemo(() => [...mine, ...SEEDS].sort((a, b) => b.createdAt - a.createdAt), [mine])
}

/* ------------------------------ Small layout ------------------------------ */
export function Bullets({ items, tone = 'var(--tint)' }: { items: ReactNode[]; tone?: string }) {
  return (
    <ul className="svc-bullets">
      {items.map((t, i) => (
        <li key={i}>
          <span className="svc-bullet-dot" style={{ background: tone }} aria-hidden />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  )
}
