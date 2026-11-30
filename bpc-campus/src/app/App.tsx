import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { TABS, useStore, type TabId } from './store'
import { StackView, ModalHost } from './StackView'
import { SheetHost, AlertHost, ToastHost } from './Hosts'
import { TabBar } from './TabBar'
import { DeviceFrame, NativeScreen, useFramed, usePhoneScale } from './Phone'
import { PresenterPanel } from './Presenter'
import { Intro } from '@/features/intro/Intro'

/** A theme chosen by the host page (e.g. the artifact viewer sets <html data-theme>) before the app starts. */
const HOST_THEME = typeof document !== 'undefined' ? document.documentElement.getAttribute('data-theme') : null

/** Applies the theme preference to <html data-theme>. 'system' restores the host's choice (or follows the OS). */
function useThemeAttr() {
  const theme = useStore((s) => s.theme)
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'system') {
      if (HOST_THEME === 'light' || HOST_THEME === 'dark') root.setAttribute('data-theme', HOST_THEME)
      else root.removeAttribute('data-theme')
    } else root.setAttribute('data-theme', theme)
  }, [theme])
}

function useWide() {
  const calc = () => typeof window !== 'undefined' && window.innerWidth >= 1000
  const [wide, setWide] = useState(calc)
  useEffect(() => {
    const on = () => setWide(calc())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return wide
}

/** Everything that lives inside the phone screen. */
function PhoneApp() {
  const active = useStore((s) => s.activeTab)
  const introDone = useStore((s) => s.introDone)
  const introRun = useStore((s) => s.introRun)
  const [visited, setVisited] = useState<Set<TabId>>(() => new Set<TabId>(['home']))
  useEffect(() => {
    setVisited((v) => (v.has(active) ? v : new Set(v).add(active)))
  }, [active])

  return (
    <div className="phone-app">
      <motion.div className="tabs-layer" initial={false} animate={{ opacity: introDone ? 1 : 0, scale: introDone ? 1 : 0.985 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
        {TABS.map((t) => (visited.has(t) ? <StackView key={t} tab={t} /> : null))}
        <TabBar />
      </motion.div>
      <ModalHost />
      <SheetHost />
      <AlertHost />
      <ToastHost />
      <AnimatePresence>{!introDone && <Intro key={`intro-${introRun}`} />}</AnimatePresence>
    </div>
  )
}

export function App() {
  useThemeAttr()
  const framed = useFramed()
  const wide = useWide()
  const [panelOpen, setPanelOpen] = useState(true)
  const showPanel = framed && wide && panelOpen
  const scale = usePhoneScale(framed, showPanel ? 380 : 0)

  if (!framed) {
    return (
      <NativeScreen>
        <PhoneApp />
      </NativeScreen>
    )
  }
  return (
    <div className="stage">
      <div className="stage-glow" aria-hidden />
      {showPanel && <PresenterPanel />}
      <main className="stage-phone">
        <DeviceFrame scale={scale}>
          <PhoneApp />
        </DeviceFrame>
      </main>
      {framed && wide && (
        <button className="panel-toggle" onClick={() => setPanelOpen((v) => !v)} aria-label={panelOpen ? 'إخفاء لوحة العرض' : 'إظهار لوحة العرض'}>
          {panelOpen ? 'إخفاء لوحة العرض' : 'لوحة العرض'}
        </button>
      )}
    </div>
  )
}
