import { AnimatePresence, motion } from 'framer-motion'
import { useMemo } from 'react'
import { BellRinging, CheckCircle, Info, Warning, WarningOctagon } from '@phosphor-icons/react'
import { nav, store, useStore } from './store'
import { RouteContext, type RouteCtx } from './route'
import { screens } from './registry'
import { Sheet } from '@/ui'

/* ------------------------------- Sheet host ------------------------------- */
export function SheetHost() {
  const sheet = useStore((s) => s.sheet)
  const ctx = useMemo<RouteCtx | null>(() => (sheet ? { route: sheet, tab: null, depth: 0, isTop: true, presentation: 'sheet' } : null), [sheet])
  const Comp = sheet ? screens[sheet.name] : null
  return (
    <Sheet open={!!sheet} onClose={nav.closeSheet} title={sheet?.params?.title}>
      {ctx && Comp && (
        <RouteContext.Provider value={ctx}>
          <Comp />
        </RouteContext.Provider>
      )}
    </Sheet>
  )
}

/* ------------------------------- Alert host ------------------------------- */
export function AlertHost() {
  const alert = useStore((s) => s.alert)
  return (
    <AnimatePresence>
      {alert && (
        <div className="alert-layer" role="alertdialog" aria-modal aria-label={alert.title}>
          <motion.div className="alert-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div className="alert" initial={{ opacity: 0, scale: 1.12 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ type: 'spring', stiffness: 520, damping: 36 }}>
            <div className="alert-text">
              <div className="alert-title">{alert.title}</div>
              {alert.message && <div className="alert-message">{alert.message}</div>}
            </div>
            <div className={['alert-actions', alert.actions.length === 2 ? 'is-row' : ''].join(' ')}>
              {alert.actions.map((a, i) => (
                <button
                  key={i}
                  className={['alert-btn', a.style ? `is-${a.style}` : ''].join(' ')}
                  onClick={() => {
                    nav.closeAlert()
                    a.onPress?.()
                  }}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

/* ------------------------------- Toast host ------------------------------- */
const TOAST_ICON = { default: BellRinging, success: CheckCircle, warning: Warning, danger: WarningOctagon, info: Info }
const TOAST_COLOR = { default: 'var(--tint)', success: 'var(--green)', warning: 'var(--orange)', danger: 'var(--red)', info: 'var(--tint)' }

export function ToastHost() {
  const toasts = useStore((s) => s.toasts)
  return (
    <div className="toast-layer" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => {
          const tone = t.tone ?? 'default'
          const I = TOAST_ICON[tone]
          return (
            <motion.div
              key={t.id}
              layout
              className="toast"
              initial={{ opacity: 0, y: -40, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -30, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              onClick={() => store.set((s) => ({ toasts: s.toasts.filter((x) => x.id !== t.id) }))}
            >
              <span className="toast-icon" style={{ color: TOAST_COLOR[tone] }}>
                <I size={22} weight="fill" />
              </span>
              <div className="grow">
                <div className="toast-title">{t.title}</div>
                {t.body && <div className="toast-body">{t.body}</div>}
              </div>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
