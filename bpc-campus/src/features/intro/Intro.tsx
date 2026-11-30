import { motion } from 'framer-motion'
import { useEffect } from 'react'
import { nav } from '@/app/store'
import { BpcLogo } from '@/ui'

/** Placeholder intro — replaced by the animated campus introduction. */
export function Intro() {
  useEffect(() => {
    const id = window.setTimeout(() => nav.finishIntro(), 1200)
    return () => window.clearTimeout(id)
  }, [])
  return (
    <motion.div style={{ position: 'absolute', inset: 0, zIndex: 300, display: 'grid', placeItems: 'center', background: 'var(--bg)' }} exit={{ opacity: 0 }}>
      <BpcLogo height={70} />
    </motion.div>
  )
}
