import { House, MapTrifold, Exam, Sparkle, UserCircle } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { motion } from 'framer-motion'
import { nav, useStore, type TabId } from './store'

const ITEMS: { tab: TabId; label: string; icon: Icon }[] = [
  { tab: 'home', label: 'الرئيسية', icon: House },
  { tab: 'map', label: 'الخريطة', icon: MapTrifold },
  { tab: 'exams', label: 'الاختبارات', icon: Exam },
  { tab: 'assistant', label: 'المساعد', icon: Sparkle },
  { tab: 'profile', label: 'حسابي', icon: UserCircle },
]

export function TabBar() {
  const active = useStore((s) => s.activeTab)
  const examBadge = useStore((s) => (s.exam.status === 'scheduled' || s.exam.status === 'checkin' ? 1 : 0))
  return (
    <nav className="tabbar" aria-label="التنقل الرئيسي">
      {ITEMS.map(({ tab, label, icon: I }) => {
        const on = tab === active
        return (
          <button key={tab} className={['tab', on ? 'is-active' : ''].join(' ')} onClick={() => nav.switchTab(tab)} aria-current={on ? 'page' : undefined} aria-label={label}>
            <motion.span className="tab-icon" animate={{ scale: on ? 1 : 0.94 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }}>
              <I size={26} weight={on ? 'fill' : 'regular'} />
              {tab === 'exams' && examBadge > 0 && <span className="tab-badge">{examBadge}</span>}
            </motion.span>
            <span className="tab-label">{label}</span>
          </button>
        )
      })}
    </nav>
  )
}
