import type { CSSProperties, ReactNode } from 'react'
import { motion } from 'framer-motion'
import type { Icon } from '@phosphor-icons/react'
import { Info, SealCheck, Flask, Compass } from '@phosphor-icons/react'
import logoUrl from '@/assets/bpc-logo-hd.png'
import logoWhiteUrl from '@/assets/bpc-logo-hd-white.png'
import { Pressable } from './Pressable'

export type ToneName = 'blue' | 'gold' | 'slate' | 'green' | 'red' | 'orange' | 'teal' | 'indigo'

const TONE: Record<ToneName, { fg: string; bg: string; solid: string }> = {
  blue: { fg: 'var(--tint)', bg: 'var(--tint-soft)', solid: 'var(--tint)' },
  gold: { fg: 'var(--gold)', bg: 'var(--gold-soft)', solid: 'var(--gold)' },
  slate: { fg: 'var(--slate)', bg: 'var(--slate-soft)', solid: 'var(--slate)' },
  green: { fg: 'var(--green)', bg: 'var(--green-soft)', solid: 'var(--green)' },
  red: { fg: 'var(--red)', bg: 'var(--red-soft)', solid: 'var(--red)' },
  orange: { fg: 'var(--orange)', bg: 'var(--orange-soft)', solid: 'var(--orange)' },
  teal: { fg: 'var(--teal)', bg: 'var(--teal-soft)', solid: 'var(--teal)' },
  indigo: { fg: 'var(--indigo)', bg: 'var(--indigo-soft)', solid: 'var(--indigo)' },
}
export const tone = (t: ToneName) => TONE[t]

/* -------------------------------- Icon tile ------------------------------- */
/** Rounded squircle with an icon. `solid` = white glyph on colored tile (Settings style). */
export function IconTile({ icon: I, tone: t = 'blue', size = 36, solid, weight }: { icon: Icon; tone?: ToneName; size?: number; solid?: boolean; weight?: 'regular' | 'fill' | 'bold' | 'duotone' }) {
  const c = TONE[t]
  return (
    <span
      className="icon-tile"
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.28), color: solid ? '#fff' : c.fg, background: solid ? c.solid : c.bg }}
      aria-hidden
    >
      <I size={Math.round(size * 0.56)} weight={weight ?? (solid ? 'fill' : 'duotone')} />
    </span>
  )
}

/* ---------------------------------- Badge --------------------------------- */
export function Badge({ children, tone: t = 'blue', solid, icon: I }: { children: ReactNode; tone?: ToneName; solid?: boolean; icon?: Icon }) {
  const c = TONE[t]
  return (
    <span className="badge" style={{ color: solid ? '#fff' : c.fg, background: solid ? c.solid : c.bg }}>
      {I && <I size={12} weight="bold" />}
      {children}
    </span>
  )
}

/** Live/status dot with optional pulse. */
export function StatusDot({ tone: t = 'green', pulse }: { tone?: ToneName; pulse?: boolean }) {
  return <span className={['status-dot', pulse ? 'is-pulse' : ''].join(' ')} style={{ ['--dot' as any]: TONE[t].solid }} aria-hidden />
}

/* ---------------------- Data provenance tags (important) ------------------ */
/** Data verified from the official site. `source` is shown as a hint. */
export function OfficialTag({ source = 'bpc.edu.sa', compact }: { source?: string; compact?: boolean }) {
  return (
    <span className="prov-tag prov-official" title={`مصدر رسمي: ${source}`}>
      <SealCheck size={12} weight="fill" />
      {compact ? 'رسمي' : `مصدر رسمي · ${source}`}
    </span>
  )
}
/** Illustrative demo data (not official). */
export function DemoTag({ label = 'بيانات تجريبية' }: { label?: string }) {
  return (
    <span className="prov-tag prov-demo" title="بيانات توضيحية لأغراض العرض فقط">
      <Flask size={12} weight="fill" />
      {label}
    </span>
  )
}
/** Conceptual layout (campus map / floor plans / room numbers). */
export function ConceptTag({ label = 'مخطط تصوري' }: { label?: string }) {
  return (
    <span className="prov-tag prov-concept" title="تخطيط تصوري — ليس مخططاً معمارياً رسمياً">
      <Compass size={12} weight="fill" />
      {label}
    </span>
  )
}

/** Inline information banner. */
export function Notice({ children, tone: t = 'blue', icon: I = Info, title }: { children: ReactNode; tone?: ToneName; icon?: Icon; title?: ReactNode }) {
  const c = TONE[t]
  return (
    <div className="notice" style={{ background: c.bg, ['--notice-fg' as any]: c.fg }}>
      <I size={18} weight="fill" style={{ color: c.fg, flex: '0 0 auto', marginTop: 2 }} />
      <div className="grow">
        {title && <div className="t-subhead w6" style={{ color: 'var(--ink)' }}>{title}</div>}
        <div className="t-footnote ink-2">{children}</div>
      </div>
    </div>
  )
}

/* ------------------------------- Progress bar ----------------------------- */
export function ProgressBar({ value, tone: t = 'blue', height = 8, track = 'var(--fill-2)', delay = 0 }: { value: number; tone?: ToneName; height?: number; track?: string; delay?: number }) {
  const v = Math.max(0, Math.min(1, value))
  return (
    <div className="progress" style={{ height, background: track }} role="progressbar" aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className="progress-fill" style={{ background: TONE[t].solid }} initial={{ width: 0 }} animate={{ width: `${v * 100}%` }} transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }} />
    </div>
  )
}

/* ---------------------------------- Rings --------------------------------- */
/** Single progress ring (Fitness-style). Gold by default — the logo's arc. */
export function Ring({ value, size = 64, stroke = 8, color = 'var(--gold-bright)', track, children, delay = 0 }: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode; delay?: number }) {
  const r = (size - stroke) / 2
  const C = 2 * Math.PI * r
  const v = Math.max(0.0001, Math.min(1, value))
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track ?? 'var(--fill-2)'} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={C}
          initial={{ strokeDashoffset: C }}
          animate={{ strokeDashoffset: C * (1 - v) }}
          transition={{ duration: 1.1, delay, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      {children && <div className="ring-center">{children}</div>}
    </div>
  )
}

/** Three concentric rings in the three logo colors (gold · blue · slate/teal). */
export function ActivityRings({ values, size = 120, stroke = 12, colors = ['var(--gold-bright)', 'var(--tint)', 'var(--teal)'] }: { values: [number, number, number]; size?: number; stroke?: number; colors?: [string, string, string] }) {
  const gap = 2.5
  return (
    <div className="ring" style={{ width: size, height: size }}>
      {values.map((v, i) => {
        const s = size - i * 2 * (stroke + gap)
        return (
          <div key={i} style={{ position: 'absolute', inset: i * (stroke + gap) }}>
            <Ring value={v} size={s} stroke={stroke} color={colors[i]} track={`color-mix(in srgb, ${colors[i]} 18%, transparent)`} delay={0.15 * i} />
          </div>
        )
      })}
    </div>
  )
}

/* ---------------------------------- Avatar -------------------------------- */
export function Avatar({ name, size = 40, ring }: { name: string; size?: number; ring?: boolean }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join(' ')
  return (
    <span className={['avatar', ring ? 'avatar-ring' : ''].join(' ')} style={{ width: size, height: size, fontSize: size * 0.36 }} aria-hidden>
      {initials}
    </span>
  )
}

/* -------------------------------- Empty state ----------------------------- */
export function EmptyState({ icon: I, title, message, action }: { icon: Icon; title: string; message?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <I size={30} weight="duotone" />
      </span>
      <div className="t-headline">{title}</div>
      {message && <div className="t-subhead ink-2" style={{ maxWidth: 280 }}>{message}</div>}
      {action}
    </div>
  )
}

/* --------------------------------- Skeleton ------------------------------- */
export function Skeleton({ h = 16, w = '100%', r = 8, style }: { h?: number; w?: number | string; r?: number; style?: CSSProperties }) {
  return <span className="skeleton" style={{ height: h, width: w, borderRadius: r, ...style }} aria-hidden />
}

/* ----------------------------------- Card --------------------------------- */
export function Card({ children, onPress, className, style, padded = true }: { children: ReactNode; onPress?: () => void; className?: string; style?: CSSProperties; padded?: boolean }) {
  const cls = ['card', padded ? 'card-pad' : '', className].filter(Boolean).join(' ')
  return onPress ? (
    <Pressable className={cls} style={style} onPress={onPress}>
      {children}
    </Pressable>
  ) : (
    <div className={cls} style={style}>
      {children}
    </div>
  )
}

/* ------------------------- Brand motif: the gold arc ---------------------- */
/** The open arc from the BPC logo, used as a quiet decoration on passes. */
export function BrandArc({ size = 160, stroke = 10, color = 'rgba(214,178,108,.55)', style }: { size?: number; stroke?: number; color?: string; style?: CSSProperties }) {
  const r = size / 2 - stroke
  const c = size / 2
  // arc from ~200° to ~-25° (opening at lower right), like the logo
  const a0 = (200 * Math.PI) / 180
  const a1 = (-25 * Math.PI) / 180
  const p = (a: number) => `${c + r * Math.cos(a)} ${c - r * Math.sin(a)}`
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={style} aria-hidden>
      <path d={`M ${p(a0)} A ${r} ${r} 0 1 1 ${p(a1)}`} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" />
    </svg>
  )
}

/** The open-book stroke from the logo. */
export function BookStroke({ width = 220, color = 'rgba(255,255,255,.25)', stroke = 5, style }: { width?: number; color?: string; stroke?: number; style?: CSSProperties }) {
  const h = width * 0.16
  return (
    <svg width={width} height={h} viewBox={`0 0 ${width} ${h}`} style={style} aria-hidden>
      <path d={`M 2 ${h * 0.35} Q ${width * 0.28} ${h * 0.05} ${width * 0.5} ${h * 0.9} Q ${width * 0.72} ${h * 0.05} ${width - 2} ${h * 0.35}`} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" />
    </svg>
  )
}

/* ------------------------------ Wallet-style pass ------------------------- */
export function Pass({ children, tone: t = 'blue', onPress, className, style, arc = true }: { children: ReactNode; tone?: 'blue' | 'slate' | 'gold' | 'night'; onPress?: () => void; className?: string; style?: CSSProperties; arc?: boolean }) {
  const inner = (
    <>
      {arc && <BrandArc size={230} stroke={9} color={t === 'gold' ? 'rgba(255,255,255,.28)' : 'rgba(222,186,116,.72)'} style={{ position: 'absolute', insetInlineEnd: -84, top: -96, pointerEvents: 'none', opacity: 0.85 }} />}
      <div style={{ position: 'relative' }}>{children}</div>
    </>
  )
  const cls = ['pass', `pass-${t}`, className].filter(Boolean).join(' ')
  return onPress ? (
    <Pressable className={cls} style={style} onPress={onPress}>
      {inner}
    </Pressable>
  ) : (
    <div className={cls} style={style}>
      {inner}
    </div>
  )
}

/* ---------------------------------- Logo ---------------------------------- */
/**
 * The official Buraydah Colleges logo (HD artwork published on sis.bpc.edu.sa).
 * `mono` forces the official white version (for dark/colored grounds).
 * By default the logo adapts: colour in light theme, white in dark theme. Pass adaptive={false} to always show colour.
 */
export function BpcLogo({ height = 40, mono, adaptive = true, style }: { height?: number; mono?: boolean; adaptive?: boolean; style?: CSSProperties }) {
  const common = { height, style: { height, width: 'auto', ...style }, draggable: false, alt: 'كليات بريدة — Buraydah Colleges' }
  if (mono) return <img src={logoWhiteUrl} {...common} />
  if (!adaptive) return <img src={logoUrl} {...common} />
  return (
    <span className="bpc-logo is-adaptive" style={{ display: 'inline-flex' }}>
      <img src={logoUrl} className="on-light" {...common} />
      <img src={logoWhiteUrl} className="on-dark" {...common} aria-hidden />
    </span>
  )
}
export { logoUrl, logoWhiteUrl }

/* ------------------------------- Typing dots ------------------------------ */
export function TypingDots() {
  return (
    <span className="typing" aria-label="يكتب…">
      <i />
      <i />
      <i />
    </span>
  )
}

/* -------------------------------- Divider --------------------------------- */
export const Divider = ({ inset = 0 }: { inset?: number }) => <div className="divider" style={{ marginInlineStart: inset }} />
