import type { ReactNode } from 'react'
import { CheckCircle, Circle, CircleHalf, Lock, Sparkle } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { nav } from '@/app/store'
import { OfficialTag, DemoTag, ConceptTag, type ToneName } from '@/ui'
import eitIcon from '@/assets/college-eit.png'
import pdIcon from '@/assets/college-pd.png'
import amsIcon from '@/assets/college-ams.png'
import artsIcon from '@/assets/college-arts.png'
import type { CollegeId, CourseStatus } from './data'

/* --------------------------------- Motion --------------------------------- */
export const fadeUp = (i = 0) => ({
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.32, delay: Math.min(i, 10) * 0.04, ease: [0.22, 1, 0.36, 1] as const },
})

/* --------------------------------- Status --------------------------------- */
export type AnyStatus = CourseStatus | 'elective' | 'locked'
export const STATUS: Record<AnyStatus, { label: string; tone: ToneName; icon: Icon; css: string }> = {
  completed: { label: 'مكتمل', tone: 'green', icon: CheckCircle, css: 'is-done' },
  'in-progress': { label: 'الحالي', tone: 'gold', icon: CircleHalf, css: 'is-now' },
  remaining: { label: 'متبقٍ', tone: 'slate', icon: Circle, css: 'is-left' },
  locked: { label: 'يتطلب متطلباً', tone: 'slate', icon: Lock, css: 'is-left' },
  elective: { label: 'اختياري', tone: 'indigo', icon: Sparkle, css: 'is-elective' },
}

/* ---------------------------- Provenance lines ---------------------------- */
/** A wrapping provenance line: tag + free-text source (tags themselves never wrap). */
export function Source({ kind = 'official', children, label }: { kind?: 'official' | 'demo' | 'concept'; children?: ReactNode; label?: string }) {
  return (
    <div className="ac-source">
      {kind === 'official' ? <OfficialTag compact /> : kind === 'demo' ? <DemoTag label={label} /> : <ConceptTag label={label} />}
      {children && <span>{children}</span>}
    </div>
  )
}

/** Shows the source document URL in an iOS alert (no navigation away from the demo). */
export function showSource(title: string, url: string) {
  nav.alert({ title, message: url.replace(/^https?:\/\//, ''), actions: [{ label: 'تم', style: 'primary' }] })
}

/* ------------------------------ College icons ----------------------------- */
const COLLEGE_ICON: Record<CollegeId, string> = { eit: eitIcon, pd: pdIcon, ams: amsIcon, arts: artsIcon }
/** Official college glyph (white artwork) on a brand-tinted squircle. */
export function CollegeIcon({ id, size = 44 }: { id: CollegeId; size?: number }) {
  return (
    <span className={`ac-college-icon is-${id}`} style={{ width: size, height: size, borderRadius: Math.round(size * 0.28) }} aria-hidden>
      <img src={COLLEGE_ICON[id]} alt="" width={Math.round(size * 0.68)} height={Math.round(size * 0.68)} draggable={false} />
    </span>
  )
}

/* ------------------------------- Stat tile -------------------------------- */
export function Stat({ value, label, sub, tone }: { value: ReactNode; label: ReactNode; sub?: ReactNode; tone?: 'gold' | 'tint' | 'green' | 'ink' }) {
  return (
    <div className="ac-stat">
      <div className={['ac-stat-value num', tone ? `is-${tone}` : ''].join(' ')}>{value}</div>
      <div className="ac-stat-label">{label}</div>
      {sub && <div className="ac-stat-sub">{sub}</div>}
    </div>
  )
}

/** A percentage that always reads «95%» inside Arabic text (isolated LTR run). */
export function Pct({ v, className }: { v: number; className?: string }) {
  return <span className={['num ltr', className].filter(Boolean).join(' ')}>{v}%</span>
}

/** Small code pill (Western digits, LTR). */
export function Code({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return <span className={['ac-code en', muted ? 'is-muted' : ''].join(' ')}>{children}</span>
}

/** "ساعة/ساعتان/ساعات" for credit hours. */
export function hoursAr(n: number) {
  if (n === 1) return 'ساعة واحدة'
  if (n === 2) return 'ساعتان'
  if (n >= 3 && n <= 10) return `${n} ساعات`
  return `${n} ساعة`
}
