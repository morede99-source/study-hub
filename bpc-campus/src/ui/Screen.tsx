import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CaretRight, X } from '@phosphor-icons/react'
import { nav, useStore } from '@/app/store'
import { screenTitles, useRoute } from '@/app/route'
import { Pressable } from './Pressable'

export interface ScreenProps {
  /** Screen title — shown as a large title at the top, then in the compact bar on scroll. */
  title: string
  /** Label used by the back button of screens pushed on top of this one (defaults to title). */
  backTitle?: string
  /** Hide the large title (compact nav bar only), e.g. detail screens with their own hero. */
  compact?: boolean
  /** Small line under the large title (e.g. date). */
  subtitle?: ReactNode
  /** Content shown on the same line as the large title (trailing side, e.g. avatar). */
  titleAccessory?: ReactNode
  /** Buttons at the end of the nav bar (left side in RTL). */
  trailing?: ReactNode
  /** Custom back handler; default pops the stack / dismisses the modal. */
  onBack?: () => void
  /** Hide the back/close button. */
  noBack?: boolean
  /** Remove horizontal padding of the content area. */
  bleed?: boolean
  /** Keep the nav bar transparent (for hero images / full-bleed maps). */
  transparentBar?: boolean
  /** Sticky footer above the tab bar (e.g. primary action). */
  footer?: ReactNode
  /** Background token override (e.g. 'var(--surface)') */
  background?: string
  /** Disable scrolling (screen manages its own layout, e.g. full-screen map). */
  fixed?: boolean
  children?: ReactNode
  className?: string
}

/**
 * The standard screen chrome: safe area, iOS navigation bar (back button with
 * previous title, compact title that fades in on scroll), large title, scroll
 * area padded for the tab bar, optional sticky footer.
 */
export function Screen(props: ScreenProps) {
  const { title, backTitle, compact, subtitle, titleAccessory, trailing, onBack, noBack, bleed, transparentBar, footer, background, fixed, children, className } = props
  const ctx = useRoute()
  const stack = useStore((s) => (ctx.tab ? s.stacks[ctx.tab] : null))
  const scrollRef = useRef<HTMLDivElement>(null)
  const [scrolled, setScrolled] = useState(0)

  // registered during render (not in an effect) so a screen pushed in the same
  // update (deep links) can already read its predecessor's title for the back label
  screenTitles.set(ctx.route.key, backTitle ?? title)

  const isModalRoot = ctx.presentation === 'modal'
  const canBack = !noBack && (isModalRoot || ctx.depth > 0)
  const prevKey = stack && ctx.depth > 0 ? stack[ctx.depth - 1]?.key : undefined
  // like iOS: a long previous title collapses to the generic «رجوع» so it never collides with the centered title
  const prevTitle = prevKey ? screenTitles.get(prevKey) : undefined
  const backLabel = prevTitle && prevTitle.length <= 12 ? prevTitle : 'رجوع'

  const handleBack = () => {
    if (onBack) return onBack()
    if (isModalRoot) nav.dismiss()
    else nav.pop()
  }

  const showCompactTitle = compact || scrolled > 34
  const barSolid = !transparentBar && scrolled > 4
  const inTabs = ctx.presentation === 'stack'

  return (
    <div className={['screen', className].filter(Boolean).join(' ')} style={{ background: background ?? 'var(--bg)' }}>
      <header className={['navbar', barSolid ? 'is-solid' : ''].join(' ')}>
        <div className="navbar-row">
          <div className="navbar-side navbar-lead">
            {canBack &&
              (isModalRoot ? (
                <Pressable feedback="dim" className="nav-btn nav-close" onPress={handleBack} aria-label="إغلاق">
                  <X size={17} weight="bold" />
                </Pressable>
              ) : (
                <Pressable feedback="dim" className="nav-btn nav-back" onPress={handleBack} aria-label={`رجوع إلى ${backLabel}`}>
                  <CaretRight size={21} weight="bold" />
                  <span className="nav-back-label ellipsis">{backLabel}</span>
                </Pressable>
              ))}
          </div>
          <div className={['navbar-title', showCompactTitle ? 'is-visible' : ''].join(' ')}>
            <span className="ellipsis">{title}</span>
          </div>
          <div className="navbar-side navbar-trail">{trailing}</div>
        </div>
      </header>

      <div
        ref={scrollRef}
        className={['screen-scroll', fixed ? 'is-fixed' : '', inTabs ? 'has-tabbar' : '', footer ? 'has-footer' : ''].join(' ')}
        onScroll={fixed ? undefined : (e) => setScrolled((e.target as HTMLDivElement).scrollTop)}
      >
        {!compact && (
          <div className="large-title-wrap pad">
            <div className="row between" style={{ alignItems: 'flex-end' }}>
              <h1 className="t-large grow">{title}</h1>
              {titleAccessory}
            </div>
            {subtitle && <div className="large-subtitle t-subhead ink-2">{subtitle}</div>}
          </div>
        )}
        <div className={['screen-content', bleed ? '' : 'pad'].join(' ')}>{children}</div>
      </div>

      {footer && <div className={['screen-footer', inTabs ? 'above-tabbar' : ''].join(' ')}>{footer}</div>}
    </div>
  )
}
