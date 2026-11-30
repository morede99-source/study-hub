import './lib/demoClock'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import './styles/fonts.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/ui.css'
import './styles/shell.css'
import './styles/components.css'
import './styles/features.css'
import { App } from './app/App'
import { nav, store, type TabId } from './app/store'

/* Deep links for presenters & automated checks (ignored when absent):
   ?intro=0                       skip the opening animation
   ?theme=dark|light              force a theme
   ?go=map:room&p={"code":"2111"} open tab:screen with JSON params
   ?present=examSession&p={...}   open a full-screen modal                  */
function applyQuery() {
  const q = new URLSearchParams(window.location.search)
  if (q.get('intro') === '0') store.set({ introDone: true })
  const theme = q.get('theme')
  if (theme === 'dark' || theme === 'light') store.set({ theme })
  let params: Record<string, any> | undefined
  try {
    params = q.get('p') ? JSON.parse(q.get('p')!) : undefined
  } catch {
    params = undefined
  }
  const go = q.get('go')
  if (go) {
    const [tab, screen] = go.split(':') as [TabId, string | undefined]
    nav.go(tab, screen, params)
  }
  const present = q.get('present')
  if (present) nav.present(present, params)
}
applyQuery()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </StrictMode>,
)
