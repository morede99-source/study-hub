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

/** Official PDF on bpc.edu.sa: show the link, open it in a new browser tab, or copy it. */
export function openDoc(title: string, url: string) {
  nav.alert({
    title,
    message: `ملف رسمي منشور على موقع الكليات:\n${url.replace(/^https?:\/\//, '')}`,
    actions: [
      { label: 'إغلاق', style: 'cancel' },
      {
        label: 'نسخ الرابط',
        onPress: () => {
          try {
            void navigator.clipboard?.writeText(url)
            nav.toast({ title: 'نُسخ رابط الملف', tone: 'success' })
          } catch {
            nav.toast({ title: 'تعذّر النسخ', body: url, tone: 'info' })
          }
        },
      },
      {
        label: 'فتح الملف',
        style: 'primary',
        onPress: () => {
          try {
            window.open(url, '_blank', 'noopener')
          } catch {
            /* popup blocked — the link is still shown above */
          }
        },
      },
    ],
  })
}

/* ------------------------------ Arabic counting ---------------------------- */
type Forms = [one: string, two: string, few: string, many: string]
/** Noun agreeing with a number displayed separately (stat tiles): 1, 2, 3–10, 11+. */
export function nounFor(n: number, [one, two, few, many]: Forms) {
  const r = Math.abs(n) % 100
  if (n === 1) return one
  if (n === 2) return two
  if (n === 0 || (r >= 3 && r <= 10)) return few
  return many
}
export const F_COURSE: Forms = ['مقرر', 'مقرران', 'مقررات', 'مقرراً']
export const F_PROGRAM: Forms = ['برنامج', 'برنامجان', 'برامج', 'برنامجاً']
export const F_LECTURE: Forms = ['محاضرة', 'محاضرتان', 'محاضرات', 'محاضرة']
export const F_EXAM: Forms = ['اختبار', 'اختباران', 'اختبارات', 'اختباراً']
export const F_ABSENCE: Forms = ['غياب', 'غيابان', 'غيابات', 'غياباً']
export const F_DAY: Forms = ['يوم', 'يومان', 'أيام', 'يوماً']
export const F_HOUR: Forms = ['ساعة', 'ساعتان', 'ساعات', 'ساعة']
export const F_MINUTE: Forms = ['دقيقة', 'دقيقتان', 'دقائق', 'دقيقة']

/** Calendar-day distance: «اليوم» · «غداً» · «بعد يومين» · «بعد 3 أيام» · «بعد 11 يوماً» (and «منذ …» for the past). */
export function daysAway(target: Date, now = new Date()) {
  const a = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime()
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const d = Math.round((a - b) / 864e5)
  if (d === 0) return 'اليوم'
  if (d === 1) return 'غداً'
  if (d === -1) return 'أمس'
  const n = Math.abs(d)
  const phrase = n === 2 ? 'يومين' : `${n} ${nounFor(n, F_DAY)}`
  return d > 0 ? `بعد ${phrase}` : `منذ ${phrase}`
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
