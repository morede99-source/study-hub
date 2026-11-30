import type { ReactNode } from 'react'
import { CaretLeft } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { Pressable } from './Pressable'
import { IconTile, type ToneName } from './display'

/** iOS inset-grouped list section. */
export function ListGroup({ header, footer, children, action }: { header?: ReactNode; footer?: ReactNode; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="list-section">
      {(header || action) && (
        <div className="list-header row between">
          <span>{header}</span>
          {action}
        </div>
      )}
      <div className="list-group">{children}</div>
      {footer && <div className="list-footer">{footer}</div>}
    </section>
  )
}

export interface ListRowProps {
  icon?: Icon
  tone?: ToneName
  /** custom leading element instead of an icon tile */
  leading?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  /** value text on the trailing side */
  value?: ReactNode
  /** custom trailing element (toggle, badge…) */
  accessory?: ReactNode
  chevron?: boolean
  destructive?: boolean
  onPress?: () => void
  /** multiline subtitle (no clamp) */
  wrap?: boolean
}

export function ListRow({ icon, tone = 'blue', leading, title, subtitle, value, accessory, chevron, destructive, onPress, wrap }: ListRowProps) {
  const body = (
    <>
      {leading ?? (icon ? <IconTile icon={icon} tone={tone} size={30} /> : null)}
      <div className="list-row-main">
        <div className="list-row-text">
          <div className={['list-row-title', destructive ? 'c-red' : ''].join(' ')}>{title}</div>
          {subtitle && <div className={['list-row-sub', wrap ? '' : 'clamp-2'].join(' ')}>{subtitle}</div>}
        </div>
        {value != null && <div className="list-row-value">{value}</div>}
        {accessory}
        {(chevron ?? !!onPress) && <CaretLeft className="list-row-chev" size={15} weight="bold" />}
      </div>
    </>
  )
  return onPress ? (
    <Pressable feedback="none" className="list-row is-pressable" onPress={onPress}>
      {body}
    </Pressable>
  ) : (
    <div className="list-row">{body}</div>
  )
}

/** Section title with optional trailing action ("عرض الكل"). */
export function SectionHeader({ title, action, onAction, sub }: { title: ReactNode; action?: string; onAction?: () => void; sub?: ReactNode }) {
  return (
    <div className="section-header">
      <div className="grow">
        <h2 className="t-title3 w7">{title}</h2>
        {sub && <div className="t-footnote ink-3">{sub}</div>}
      </div>
      {action && (
        <Pressable feedback="dim" className="link-btn" onPress={onAction}>
          {action}
        </Pressable>
      )}
    </div>
  )
}

/** Label / value pairs (used in detail screens). */
export function KeyValue({ rows }: { rows: { label: ReactNode; value: ReactNode; hint?: ReactNode }[] }) {
  return (
    <div className="kv">
      {rows.map((r, i) => (
        <div className="kv-row" key={i}>
          <span className="kv-label">{r.label}</span>
          <span className="kv-value">
            {r.value}
            {r.hint && <span className="kv-hint">{r.hint}</span>}
          </span>
        </div>
      ))}
    </div>
  )
}
