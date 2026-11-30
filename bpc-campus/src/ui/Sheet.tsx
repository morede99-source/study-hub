import { AnimatePresence, motion, useDragControls } from 'framer-motion'
import { useLayoutEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from '@phosphor-icons/react'
import { Pressable } from './Pressable'

/**
 * iOS-style bottom sheet (rendered inside the phone screen). Drag the grabber
 * down or tap the dimmed backdrop to dismiss.
 */
export function Sheet({ open, onClose, title, children, size = 'auto', footer }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; size?: 'auto' | 'large'; footer?: ReactNode }) {
  const drag = useDragControls()
  // Render into the phone's top layer so the sheet always sits above the tab bar and modals.
  const [host, setHost] = useState<Element | null>(null)
  useLayoutEffect(() => {
    setHost(document.querySelector('.phone-app'))
  }, [])
  const content = (
    <AnimatePresence>
      {open && (
        <div className="sheet-layer">
          <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            className={['sheet', size === 'large' ? 'sheet-large' : ''].join(' ')}
            role="dialog"
            aria-modal
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38, mass: 0.9 }}
            drag="y"
            dragListener={false}
            dragControls={drag}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.9 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 650) onClose()
            }}
          >
            <div className="sheet-grab" onPointerDown={(e) => drag.start(e)}>
              <span />
            </div>
            {title && (
              <div className="sheet-head" onPointerDown={(e) => drag.start(e)}>
                <div className="t-title3 w7 grow">{title}</div>
                <Pressable feedback="dim" className="sheet-close" onPress={onClose} aria-label="إغلاق">
                  <X size={15} weight="bold" />
                </Pressable>
              </div>
            )}
            <div className="sheet-body">{children}</div>
            {footer && <div className="sheet-footer">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
  return host ? createPortal(content, host) : content
}
