import { useId, useRef, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { MagnifyingGlass, XCircle } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { Pressable } from './Pressable'

/* --------------------------------- Button --------------------------------- */
export interface ButtonProps {
  children?: ReactNode
  onPress?: () => void
  variant?: 'filled' | 'tinted' | 'gray' | 'plain' | 'destructive' | 'gold' | 'glass'
  size?: 'lg' | 'md' | 'sm'
  icon?: Icon
  iconEnd?: Icon
  full?: boolean
  disabled?: boolean
  loading?: boolean
  className?: string
  ariaLabel?: string
}
export function Button({ children, onPress, variant = 'filled', size = 'md', icon: I, iconEnd: IE, full, disabled, loading, className, ariaLabel }: ButtonProps) {
  const iconSize = size === 'lg' ? 20 : size === 'md' ? 18 : 15
  return (
    <Pressable
      className={['btn', `btn-${variant}`, `btn-${size}`, full ? 'btn-full' : '', className].filter(Boolean).join(' ')}
      onPress={onPress}
      disabled={disabled || loading}
      aria-label={ariaLabel}
      aria-busy={loading || undefined}
    >
      {loading ? <span className="spinner" aria-hidden /> : I ? <I size={iconSize} weight="bold" /> : null}
      {children && <span>{children}</span>}
      {IE && !loading && <IE size={iconSize} weight="bold" />}
    </Pressable>
  )
}

/** Round icon-only button used in nav bars and floating map controls. */
export function IconButton({ icon: I, onPress, label, variant = 'plain', size = 34, badge }: { icon: Icon; onPress?: () => void; label: string; variant?: 'plain' | 'filled' | 'glass' | 'tinted'; size?: number; badge?: number | boolean }) {
  return (
    <Pressable className={['icon-btn', `icon-btn-${variant}`].join(' ')} onPress={onPress} aria-label={label} style={{ width: size, height: size }}>
      <I size={Math.round(size * 0.58)} weight={variant === 'filled' ? 'fill' : 'regular'} />
      {badge ? <span className="icon-badge">{typeof badge === 'number' ? badge : ''}</span> : null}
    </Pressable>
  )
}

/* ---------------------------- Segmented control --------------------------- */
export function SegmentedControl<T extends string>({ options, value, onChange, size = 'md' }: { options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; size?: 'md' | 'sm' }) {
  const id = useId()
  return (
    <div className={['segmented', size === 'sm' ? 'segmented-sm' : ''].join(' ')} role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={o.value === value} className={['segment', o.value === value ? 'is-active' : ''].join(' ')} onClick={() => onChange(o.value)}>
          {o.value === value && <motion.span layoutId={`seg-${id}`} className="segment-thumb" transition={{ type: 'spring', stiffness: 520, damping: 40 }} />}
          <span className="segment-label">{o.label}</span>
        </button>
      ))}
    </div>
  )
}

/* ---------------------------------- Chip ---------------------------------- */
export function Chip({ children, selected, onPress, icon: I, tone }: { children: ReactNode; selected?: boolean; onPress?: () => void; icon?: Icon; tone?: 'default' | 'gold' }) {
  return (
    <Pressable feedback="scale" className={['chip', selected ? 'is-selected' : '', tone === 'gold' ? 'chip-gold' : ''].join(' ')} onPress={onPress} aria-pressed={selected}>
      {I && <I size={15} weight={selected ? 'fill' : 'regular'} />}
      <span>{children}</span>
    </Pressable>
  )
}

/* --------------------------------- Toggle --------------------------------- */
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label} className={['toggle', checked ? 'is-on' : ''].join(' ')} onClick={() => onChange(!checked)}>
      <motion.span className="toggle-knob" layout transition={{ type: 'spring', stiffness: 700, damping: 40 }} />
    </button>
  )
}

/* ------------------------------- Search field ----------------------------- */
export function SearchField({ value, onChange, placeholder = 'ابحث', autoFocus, onSubmit, onFocus, onCancel, showCancel, id }: { value: string; onChange: (v: string) => void; placeholder?: string; autoFocus?: boolean; onSubmit?: (v: string) => void; onFocus?: () => void; onCancel?: () => void; showCancel?: boolean; id?: string }) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <div className="search-row">
      <label className="search-field">
        <MagnifyingGlass size={17} weight="bold" className="search-icon" />
        <input
          id={id}
          ref={ref}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoFocus={autoFocus}
          onFocus={onFocus}
          enterKeyHint="search"
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSubmit?.(value)
          }}
          aria-label={placeholder}
        />
        {value && (
          <button
            className="search-clear"
            aria-label="مسح"
            onClick={() => {
              onChange('')
              ref.current?.focus()
            }}
          >
            <XCircle size={18} weight="fill" />
          </button>
        )}
      </label>
      {showCancel && (
        <Pressable feedback="dim" className="link-btn search-cancel" onPress={onCancel}>
          إلغاء
        </Pressable>
      )}
    </div>
  )
}

/* ---------------------------------- Field --------------------------------- */
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}
