import { useState, type ComponentProps, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import {
  ArrowBendUpLeft,
  ArrowBendUpRight,
  ArrowUp,
  Armchair,
  Books,
  CaretLeft,
  Coffee,
  Compass,
  DoorOpen,
  Elevator,
  FirstAid,
  MapPin,
  Mosque,
  PersonSimpleWalk,
  SignOut,
  Stairs,
  Toilet,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { nav } from '@/app/store'
import { CampusMapSVG, fitViewBox, type MapPin as Pin } from '@/components/CampusMap'
import { ConceptTag, Pressable, Sheet } from '@/ui'
import { BUILDINGS, type Building, type Pt, type Tone } from '@/data/campus'
import type { NearbyItem, StepIcon } from './lib'
import { fmtMeters } from './lib'

/* --------------------------------- Glyphs -------------------------------- */
export const STEP_ICON: Record<StepIcon, Icon> = {
  walk: PersonSimpleWalk,
  door: DoorOpen,
  stairs: Stairs,
  elevator: Elevator,
  'turn-right': ArrowBendUpRight,
  'turn-left': ArrowBendUpLeft,
  straight: ArrowUp,
  pin: MapPin,
}

export const NEARBY_ICON: Record<NearbyItem['kind'], Icon> = {
  wc: Toilet,
  elevator: Elevator,
  stairs: Stairs,
  lounge: Armchair,
  lobby: DoorOpen,
  prayer: Mosque,
  cafe: Coffee,
  study: Books,
  exit: SignOut,
  clinic: FirstAid,
  library: Books,
}

const TONE_CSS: Record<Tone, string> = {
  blue: 'var(--tint)',
  gold: 'var(--gold)',
  teal: 'var(--teal)',
  green: 'var(--green)',
  indigo: 'var(--indigo)',
  orange: 'var(--orange)',
  slate: 'var(--slate)',
  red: 'var(--red)',
}
export const toneCss = (t: Tone) => TONE_CSS[t]

/** Building number badge — rounded square in the building's color. */
export function BuildingBadge({ b, size = 34 }: { b: Building; size?: number }) {
  return (
    <span className="mp-bbadge num" style={{ width: size, height: size, borderRadius: Math.round(size * 0.3), background: TONE_CSS[b.tone], fontSize: Math.round(size * 0.48) }} aria-hidden>
      {b.number}
    </span>
  )
}

/** Arabic count with correct noun form: 1 قاعة / 2 قاعتان / 3–10 قاعات / 11+ قاعة. */
export function countAr(n: number, one: string, two: string, few: string, many = one) {
  if (n === 1) return `${one} ${one.endsWith('ة') ? 'واحدة' : 'واحد'}`
  if (n === 2) return two
  if (n >= 3 && n <= 10) return `${n} ${few}`
  return `${n} ${many}`
}

/* -------------------------------- Steps ---------------------------------- */
export function StepList({ steps, accent = 'var(--tint)' }: { steps: { icon: StepIcon; text: string }[]; accent?: string }) {
  return (
    <ol className="mp-steps">
      {steps.map((s, i) => {
        const I = STEP_ICON[s.icon]
        const last = i === steps.length - 1
        return (
          <motion.li key={i} className={['mp-step', last ? 'is-last' : ''].join(' ')} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, duration: 0.3 }}>
            <span className="mp-step-icon" style={{ color: last ? 'var(--gold)' : accent, background: last ? 'var(--gold-soft)' : 'var(--tint-soft)' }}>
              <I size={19} weight="bold" />
            </span>
            <div className="mp-step-text">
              <span className="mp-step-n num">{i + 1}</span>
              {s.text}
            </div>
          </motion.li>
        )
      })}
    </ol>
  )
}

/* ------------------------------ Mini campus map --------------------------- */
export function MiniCampusMap({ route, selected, height = 190, pins, onPress, caption, focus, accessible }: { route?: Pt[]; selected?: string; height?: number; pins?: Pin[]; onPress?: () => void; caption?: ReactNode; focus?: Pt[]; accessible?: boolean }) {
  const base = focus ?? route ?? (pins?.length ? pins.map((p) => ({ x: p.x, y: p.y })) : [])
  const sb = selected ? BUILDINGS.find((b) => b.id === selected) : undefined
  const pts: Pt[] = [...base]
  if (sb) pts.push({ x: sb.fp.x, y: sb.fp.y - sb.levels * 7 - 16 }, { x: sb.fp.x + sb.fp.w + 10, y: sb.fp.y + sb.fp.d })
  if (pins?.length) pins.forEach((p) => pts.push({ x: p.x, y: p.y - 40 }))
  if (caption && pts.length) pts.push({ x: pts[0].x, y: Math.max(...pts.map((p) => p.y)) + 62 }) // room for the caption
  const vb = pts.length ? fitViewBox(pts, 34, 361 / height, 240) : undefined
  const body = (
    <>
      <CampusMapSVG viewBox={vb} route={route} selected={selected} dim={!!selected} youAreHere={!!route} labels="full" pins={pins} north={false} routeTone={accessible ? 'accessible' : 'walk'} />
      <div className="mp-mini-tag">
        <ConceptTag />
      </div>
      {caption && <div className="mp-mini-caption">{caption}</div>}
    </>
  )
  return onPress ? (
    <Pressable className="mp-mini" style={{ height }} onPress={onPress} aria-label="فتح في الخريطة">
      {body}
    </Pressable>
  ) : (
    <div className="mp-mini" style={{ height }}>
      {body}
    </div>
  )
}

/* ------------------------------ Quick actions ----------------------------- */
export interface QuickAction {
  icon: Icon
  label: string
  sub?: string
  onPress: () => void
  primary?: boolean
}
export function ActionRow({ actions }: { actions: QuickAction[] }) {
  return (
    <div className="mp-actions" style={{ gridTemplateColumns: `repeat(${actions.length}, 1fr)` }}>
      {actions.map((a) => (
        <Pressable key={a.label} className={['mp-action', a.primary ? 'is-primary' : ''].join(' ')} onPress={a.onPress} aria-label={a.label}>
          <a.icon size={21} weight={a.primary ? 'fill' : 'regular'} />
          <span className="mp-action-label">{a.label}</span>
          {a.sub && <span className="mp-action-sub num">{a.sub}</span>}
        </Pressable>
      ))}
    </div>
  )
}

/* ---------------------------------- Stats --------------------------------- */
export function StatStrip({ items }: { items: { label: string; value: ReactNode; hint?: ReactNode }[] }) {
  return (
    <div className="mp-stats">
      {items.map((it, i) => (
        <div key={i} className="mp-stat">
          <span className="mp-stat-label">{it.label}</span>
          <span className="mp-stat-value num">{it.value}</span>
          {it.hint && <span className="mp-stat-hint">{it.hint}</span>}
        </div>
      ))}
    </div>
  )
}

/* ------------------------------ Nearby list ------------------------------- */
export function NearbyGrid({ items, onPress }: { items: NearbyItem[]; onPress?: (it: NearbyItem) => void }) {
  return (
    <div className="mp-nearby">
      {items.map((it) => {
        const I = NEARBY_ICON[it.kind]
        const tone = it.kind === 'exit' ? 'var(--green)' : it.kind === 'elevator' ? 'var(--tint)' : it.kind === 'prayer' ? 'var(--green)' : it.kind === 'cafe' ? 'var(--orange)' : 'var(--slate)'
        return (
          <Pressable key={it.id} className="mp-nearby-item" onPress={() => onPress?.(it)} aria-label={it.title}>
            <span className="mp-nearby-icon" style={{ color: tone, background: `color-mix(in srgb, ${tone} 13%, transparent)` }}>
              <I size={19} weight="duotone" />
            </span>
            <span className="mp-nearby-title">{it.title}</span>
            <span className="mp-nearby-m num">{fmtMeters(it.meters)}</span>
          </Pressable>
        )
      })}
    </div>
  )
}

/* ------------------------------ Concept note ------------------------------ */
export function ConceptNote({ children }: { children?: ReactNode }) {
  return (
    <p className="mp-concept-note">
      <Compass size={13} weight="fill" />
      <span>{children ?? 'تخطيط تصوري لأغراض العرض — ليس مخططاً معمارياً رسمياً.'}</span>
    </p>
  )
}

/* ------------------------------ Context banner ---------------------------- */
export function ContextBanner({ icon: I, title, detail, tone = 'gold', onPress }: { icon: Icon; title: string; detail?: string; tone?: 'gold' | 'blue'; onPress?: () => void }) {
  const color = tone === 'gold' ? 'var(--gold)' : 'var(--tint)'
  return (
    <Pressable className={['mp-ctx', `is-${tone}`].join(' ')} onPress={onPress} aria-label={title}>
      <span className="mp-ctx-icon" style={{ color }}>
        <I size={22} weight="fill" />
      </span>
      <span className="grow">
        <span className="mp-ctx-title">{title}</span>
        {detail && <span className="mp-ctx-detail">{detail}</span>}
      </span>
      {onPress && <CaretLeft size={15} weight="bold" className="ink-3" />}
    </Pressable>
  )
}

/** Simulated share action (prototype). */
export function shareLocation(what: string) {
  nav.toast({ title: 'تم نسخ رابط الموقع', body: `${what} — يمكن لزميلك فتحه في BPC CAMPUS (محاكاة).`, tone: 'success' })
}

/** Small hook: a toggle that animates a number (e.g. depth). */
export function useToggle(initial = false) {
  const [v, setV] = useState(initial)
  return [v, () => setV((x) => !x), setV] as const
}

/**
 * The shared <Sheet> rendered at phone level (portal) so it covers the tab bar —
 * a Sheet rendered inside a stack screen would sit underneath the tab bar.
 */
export function PhoneSheet(props: ComponentProps<typeof Sheet>) {
  const host = typeof document !== 'undefined' ? document.querySelector('.phone-app') : null
  return host ? createPortal(<Sheet {...props} />, host) : <Sheet {...props} />
}
