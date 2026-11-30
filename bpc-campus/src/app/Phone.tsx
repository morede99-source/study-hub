import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { useStore } from './store'
import { useNow } from '@/ui/hooks'

export const PHONE_W = 393
export const PHONE_H = 852
const BEZEL = 13

/** Framed (desktop presentation) vs. native full-screen (real phone). */
export function useFramed() {
  const calc = () => typeof window !== 'undefined' && window.innerWidth >= 560 && window.innerHeight >= 560
  const [framed, setFramed] = useState(calc)
  useEffect(() => {
    const on = () => setFramed(calc())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return framed
}

export function usePhoneScale(framed: boolean, reserveW = 0) {
  const calc = () => {
    if (!framed) return 1
    const h = (window.innerHeight - 40) / (PHONE_H + BEZEL * 2)
    const w = (window.innerWidth - reserveW - 32) / (PHONE_W + BEZEL * 2)
    return Math.max(0.5, Math.min(1.15, h, w))
  }
  const [s, setS] = useState(calc)
  useEffect(() => {
    const on = () => setS(calc())
    on()
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [framed, reserveW])
  return s
}

/* ------------------------------- Status bar ------------------------------- */
function StatusBar() {
  const now = useNow(15000)
  const style = useStore((s) => s.statusBar)
  const light = style === 'light'
  const dark = style === 'dark'
  const t = `${now.getHours() % 12 === 0 ? 12 : now.getHours() % 12}:${String(now.getMinutes()).padStart(2, '0')}`
  return (
    <div className={['statusbar', light ? 'is-light' : '', dark ? 'is-dark' : ''].join(' ')} aria-hidden>
      <span className="sb-time">{t}</span>
      <span className="sb-icons">
        {/* signal */}
        <svg width="18" height="12" viewBox="0 0 18 12">
          <rect x="0" y="8" width="3" height="4" rx="1" fill="currentColor" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="currentColor" />
          <rect x="10" y="3" width="3" height="9" rx="1" fill="currentColor" />
          <rect x="15" y="0" width="3" height="12" rx="1" fill="currentColor" />
        </svg>
        {/* wifi */}
        <svg width="16" height="12" viewBox="0 0 16 12">
          <path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3C13.3 1.5 10.8.4 8 .4S2.7 1.5.8 3.3L2 4.6c1.6-1.5 3.7-2.4 6-2.4z" fill="currentColor" />
          <path d="M8 5.6c1.4 0 2.7.5 3.7 1.4l1.2-1.3C11.6 4.5 9.9 3.8 8 3.8s-3.6.7-4.9 1.9L4.3 7C5.3 6.1 6.6 5.6 8 5.6z" fill="currentColor" />
          <path d="M8 9c.6 0 1.1.2 1.5.6L8 11.2 6.5 9.6C6.9 9.2 7.4 9 8 9z" fill="currentColor" />
        </svg>
        {/* battery */}
        <svg width="27" height="13" viewBox="0 0 27 13">
          <rect x="0.5" y="0.5" width="23" height="12" rx="3.6" fill="none" stroke="currentColor" opacity=".4" />
          <rect x="2" y="2" width="17" height="9" rx="2.2" fill="currentColor" />
          <path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" fill="currentColor" opacity=".45" />
        </svg>
      </span>
    </div>
  )
}

/** iPhone 15 Pro–style frame (393×852 pt) scaled to fit the presentation screen. */
export function DeviceFrame({ children, scale }: { children: ReactNode; scale: number }) {
  const statusLight = useStore((s) => s.statusBar === 'light')
  return (
    <div className="device-wrap" style={{ width: (PHONE_W + BEZEL * 2) * scale, height: (PHONE_H + BEZEL * 2) * scale }}>
      <div className="device" style={{ transform: `scale(${scale})` }}>
        <span className="device-btn device-btn-action" />
        <span className="device-btn device-btn-vol1" />
        <span className="device-btn device-btn-vol2" />
        <span className="device-btn device-btn-power" />
        <div className="device-screen" id="phone-screen">
          {children}
          <StatusBar />
          <div className="dynamic-island" aria-hidden />
          <div className={['home-indicator', statusLight ? 'is-light' : ''].join(' ')} aria-hidden />
        </div>
      </div>
    </div>
  )
}

/** Unframed full-screen mode (on a real phone). Avoids double safe-area padding when the host already pads :root. */
export function NativeScreen({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    const cs = getComputedStyle(document.documentElement)
    const padTop = parseFloat(cs.paddingTop) || 0
    const padBottom = parseFloat(cs.paddingBottom) || 0
    const el = document.getElementById('phone-screen')
    if (el && (padTop > 0 || padBottom > 0)) {
      el.style.setProperty('--safe-top', '0px')
      el.style.setProperty('--safe-bottom', '0px')
    }
  }, [])
  return (
    <div className="native-screen" id="phone-screen">
      {children}
    </div>
  )
}
