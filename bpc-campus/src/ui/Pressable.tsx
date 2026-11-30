import { motion, type HTMLMotionProps } from 'framer-motion'
import { forwardRef, type CSSProperties, type ReactNode } from 'react'

type Props = Omit<HTMLMotionProps<'button'>, 'onClick' | 'children' | 'style'> & {
  style?: CSSProperties
  onPress?: () => void
  children?: ReactNode
  /** tap feedback: 'scale' (cards), 'dim' (rows/links), 'none' */
  feedback?: 'scale' | 'dim' | 'none'
  disabled?: boolean
}

/** Every tappable surface goes through this: consistent, subtle iOS-like press feedback. */
export const Pressable = forwardRef<HTMLButtonElement, Props>(function Pressable(
  { onPress, children, feedback = 'scale', disabled, className, style, ...rest },
  ref,
) {
  const tap = feedback === 'scale' ? { scale: 0.975 } : feedback === 'dim' ? { opacity: 0.55 } : undefined
  return (
    <motion.button
      ref={ref}
      type="button"
      className={['pressable', className].filter(Boolean).join(' ')}
      style={style as any}
      whileTap={disabled ? undefined : tap}
      transition={{ type: 'spring', stiffness: 600, damping: 34 }}
      onClick={disabled ? undefined : onPress}
      disabled={disabled}
      {...rest}
    >
      {children}
    </motion.button>
  )
})
