import { useEffect, useMemo, useState, type ReactNode } from 'react'
import QRCode from 'qrcode'
import { ArrowSquareOut, Compass, Flask, SealCheck } from '@phosphor-icons/react'
import { nav, store } from '@/app/store'
import { Pressable } from '@/ui'

/* ============================================================================
   Shared bits for the extras feature (prefix: xt-).
   ========================================================================== */

/** Staggered entrance for blocks on a screen (≤ 40ms stagger, y: 8 → 0). */
export const fadeUp = (i = 0) => ({
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.32, delay: Math.min(i, 8) * 0.04, ease: [0.22, 1, 0.36, 1] as const },
})

/** Light status bar while a dark presentation is mounted. */
export function useLightStatusBar() {
  useEffect(() => {
    store.set({ statusBar: 'light' })
    return () => store.set({ statusBar: 'auto' })
  }, [])
}

/* --------------------------------- QR code -------------------------------- */
const qrCache = new Map<string, string>()
/** Real, scannable QR (rendered locally by the `qrcode` package). Colour = currentColor. */
export function QR({ text, size = 120, className }: { text: string; size?: number; className?: string }) {
  const [svg, setSvg] = useState<string | null>(() => qrCache.get(text) ?? null)
  useEffect(() => {
    if (qrCache.has(text)) return setSvg(qrCache.get(text)!)
    let alive = true
    QRCode.toString(text, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#0000' } })
      .then((s) => {
        const out = s
          .replace(/stroke="#000000"/g, 'stroke="currentColor"')
          .replace(/fill="#000000"/g, 'fill="currentColor"')
          .replace(/<path fill="#0000"[^>]*\/>/g, '')
          .replace('<svg ', '<svg width="100%" height="100%" ')
        qrCache.set(text, out)
        if (alive) setSvg(out)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [text])
  return (
    <span className={['xt-qr', className].filter(Boolean).join(' ')} style={{ width: size, height: size }} role="img" aria-label="رمز QR">
      {svg ? <span className="xt-qr-svg" dangerouslySetInnerHTML={{ __html: svg }} /> : null}
    </span>
  )
}

/* ------------------------------ Code 39 barcode --------------------------- */
// n = narrow, w = wide; 9 elements: bar space bar space bar space bar space bar
const C39: Record<string, string> = {
  '0': 'nnnwwnwnn',
  '1': 'wnnwnnnnw',
  '2': 'nnwwnnnnw',
  '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn',
  '6': 'nnwwwnnnn',
  '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn',
  '9': 'nnwwnnwnn',
  '*': 'nwnnwnwnn',
}
/** Code 39 barcode for digits (library borrower number). Colour = currentColor. */
export function Barcode39({ value, height = 46 }: { value: string; height?: number }) {
  const { rects, width } = useMemo(() => {
    const chars = `*${value.replace(/\D/g, '')}*`.split('')
    const out: { x: number; w: number }[] = []
    let x = 0
    chars.forEach((ch, ci) => {
      const p = C39[ch]
      if (!p) return
      for (let i = 0; i < 9; i++) {
        const w = p[i] === 'w' ? 3 : 1
        if (i % 2 === 0) out.push({ x, w })
        x += w
      }
      if (ci < chars.length - 1) x += 1 // inter-character gap
    })
    return { rects: out, width: x }
  }, [value])
  return (
    <svg className="xt-barcode" viewBox={`0 0 ${width} 40`} preserveAspectRatio="none" style={{ height, width: '100%' }} role="img" aria-label={`باركود ${value}`}>
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={0} width={r.w} height={40} fill="currentColor" />
      ))}
    </svg>
  )
}

/* --------------------------- Provenance on dark --------------------------- */
/** Provenance chip for dark/coloured surfaces (passes, the ID card). */
export function PassTag({ kind, children }: { kind: 'official' | 'demo' | 'concept'; children: ReactNode }) {
  const I = kind === 'official' ? SealCheck : kind === 'demo' ? Flask : Compass
  return (
    <span className={`xt-passtag is-${kind}`}>
      <I size={11} weight="fill" />
      {children}
    </span>
  )
}

/* ------------------------------ External link ----------------------------- */
async function copyText(t: string) {
  try {
    await navigator.clipboard.writeText(t)
    return true
  } catch {
    return false
  }
}
/** Opens an official external link (confirmation first — the prototype never calls networks itself). */
export function openLink(label: string, url: string) {
  nav.alert({
    title: label,
    message: url.replace(/([/_.-])/g, '$1​'),
    actions: [
      { label: 'إغلاق', style: 'cancel' },
      {
        label: 'فتح الرابط',
        style: 'primary',
        onPress: () => {
          const w = window.open(url, '_blank', 'noopener')
          if (!w) copyText(url).then((ok) => nav.toast({ title: ok ? 'تم نسخ الرابط' : 'تعذّر فتح الرابط', body: url, tone: ok ? 'success' : 'warning' }))
        },
      },
    ],
  })
}

/** A quiet «المصدر» line under an official block. */
export function SourceLine({ label, url }: { label: string; url: string }) {
  return (
    <Pressable feedback="dim" className="xt-source" onPress={() => openLink('المصدر الرسمي', url)}>
      <SealCheck size={13} weight="fill" />
      <span className="ellipsis">المصدر: {label}</span>
      <ArrowSquareOut size={13} weight="bold" />
    </Pressable>
  )
}

/* -------------------------------- Date badge ------------------------------ */
const MONTH_SHORT = new Intl.DateTimeFormat('ar-SA-u-nu-latn-ca-gregory', { month: 'short' })
const WEEKDAY_SHORT = new Intl.DateTimeFormat('ar-SA-u-nu-latn-ca-gregory', { weekday: 'short' })
export function DateBadge({ date, tone = 'blue', size = 'md' }: { date: Date; tone?: string; size?: 'md' | 'lg' }) {
  return (
    <span className={`xt-datebadge is-${size}`} style={{ ['--db' as any]: `var(--${tone === 'blue' ? 'tint' : tone})` }} aria-hidden>
      <span className="xt-datebadge-m">{MONTH_SHORT.format(date)}</span>
      <span className="xt-datebadge-d num">{date.getDate()}</span>
      <span className="xt-datebadge-w">{WEEKDAY_SHORT.format(date)}</span>
    </span>
  )
}

/** Small numbered stepper used for room bookings. */
export function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="xt-stepper" role="group" aria-label={label}>
      <button aria-label="إنقاص" disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>
        −
      </button>
      <span className="num">{value}</span>
      <button aria-label="زيادة" disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>
        +
      </button>
    </div>
  )
}
