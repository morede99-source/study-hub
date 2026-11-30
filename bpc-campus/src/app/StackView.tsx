import { AnimatePresence, motion } from 'framer-motion'
import { memo, useMemo } from 'react'
import { Warning } from '@phosphor-icons/react'
import { useStore, type Route, type TabId } from './store'
import { RouteContext, type RouteCtx } from './route'
import { screens } from './registry'
import { Screen, EmptyState } from '@/ui'

const EASE = [0.32, 0.72, 0, 1] as const

function Missing() {
  return (
    <Screen title="غير متوفر">
      <EmptyState icon={Warning} title="هذه الشاشة غير متوفرة" message="لم يتم ربط هذه الشاشة في النموذج الأولي." />
    </Screen>
  )
}

const Body = memo(function Body({ name }: { name: string }) {
  const Comp = screens[name] ?? Missing
  return <Comp />
})

function StackItem({ route, index, top, tab }: { route: Route; index: number; top: number; tab: TabId }) {
  const isTop = index === top
  const ctx = useMemo<RouteCtx>(() => ({ route, tab, depth: index, isTop, presentation: 'stack' }), [route, tab, index, isTop])
  return (
    <motion.div
      className="stack-item"
      // RTL: a pushed screen enters from the left; the screen below shifts right (parallax)
      initial={index === 0 ? false : { x: '-100%' }}
      animate={{ x: isTop ? '0%' : '30%' }}
      exit={{ x: '-100%', transition: { duration: 0.36, ease: EASE } }}
      transition={{ duration: 0.44, ease: EASE }}
      style={{ zIndex: index + 1, visibility: index < top - 1 ? 'hidden' : 'visible', pointerEvents: isTop ? 'auto' : 'none' }}
      aria-hidden={!isTop}
    >
      <RouteContext.Provider value={ctx}>
        <Body name={route.name} />
      </RouteContext.Provider>
      <motion.div className="stack-dim" initial={false} animate={{ opacity: isTop ? 0 : 1 }} transition={{ duration: 0.4, ease: EASE }} />
    </motion.div>
  )
}

export function StackView({ tab }: { tab: TabId }) {
  const stack = useStore((s) => s.stacks[tab])
  const active = useStore((s) => s.activeTab === tab)
  const epoch = useStore((s) => s.epochs[tab])
  const top = stack.length - 1
  return (
    // keyed by epoch: a deep link that replaces the stack remounts it cleanly (no stale exit animations)
    <div key={epoch} className={['nav-stack', active ? 'is-active' : '', epoch ? 'is-fresh' : ''].join(' ')} style={{ display: active ? 'block' : 'none' }}>
      <AnimatePresence initial={false}>
        {stack.map((r, i) => (
          <StackItem key={r.key} route={r} index={i} top={top} tab={tab} />
        ))}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------- Modal host ------------------------------- */
function ModalItem({ route, index, count }: { route: Route; index: number; count: number }) {
  const ctx = useMemo<RouteCtx>(() => ({ route, tab: null, depth: 0, isTop: index === count - 1, presentation: 'modal' }), [route, index, count])
  return (
    <motion.div
      className="modal-item"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 280, damping: 34, mass: 0.95 }}
      style={{ zIndex: 60 + index }}
    >
      <RouteContext.Provider value={ctx}>
        <Body name={route.name} />
      </RouteContext.Provider>
    </motion.div>
  )
}

export function ModalHost() {
  const modals = useStore((s) => s.modals)
  return (
    <AnimatePresence>
      {modals.map((m, i) => (
        <ModalItem key={m.key} route={m} index={i} count={modals.length} />
      ))}
    </AnimatePresence>
  )
}
