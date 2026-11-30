import { useId } from 'react'
import { motion } from 'framer-motion'
import arcColor from './logo-arc.png'
import bookColor from './logo-book.png'
import wordColor from './logo-word.png'
import arcWhite from './logo-arc-white.png'
import bookWhite from './logo-book-white.png'
import wordWhite from './logo-word-white.png'

/* ============================================================================
   The OFFICIAL Buraydah Colleges logo, revealed in place.
   logo-*.png are pixel-exact layers cut from the official HD artwork
   (src/assets/bpc-logo-hd*.png, published on sis.bpc.edu.sa): gold arc,
   blue open-book stroke and the slate wordmark. Nothing is redrawn — the
   animated masks only decide WHEN each part of the real logo becomes visible:
     1. the arc draws along its own curve,
     2. the book opens from its spine outwards,
     3. the wordmark is wiped in right-to-left (Arabic reading direction).
   ========================================================================== */

export const LOGO_W = 720
export const LOGO_H = 290

// Centre-line of the gold arc (fitted to the artwork: c = 132.7,130.9 · r = 125.5)
const ARC = (() => {
  const cx = 132.7
  const cy = 130.9
  const r = 125.5
  const p = (deg: number) => {
    const a = (deg * Math.PI) / 180
    return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy - r * Math.sin(a)).toFixed(1)}`
  }
  return `M ${p(-132)} A ${r} ${r} 0 1 1 ${p(-4)}`
})()
// Book: each wing traced from the crossing tail at the spine out to its tip
const BOOK_L = 'M 446 300 L 400 253 Q 372 228 330 224 Q 260 210 210 214 Q 140 216 74 232'
const BOOK_R = 'M 358 300 L 404 253 Q 432 228 474 224 Q 544 210 594 214 Q 664 216 728 230'

const EASE_DRAW = [0.6, 0.05, 0.25, 1] as const

export interface LogoTiming {
  arc: number
  book: number
  word: number
}

export function LogoMark({ white, t, instant, decorative }: { white: boolean; t: LogoTiming; instant?: boolean; decorative?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const m = (k: string) => `in-${uid}-${k}`
  const set = white ? { arc: arcWhite, book: bookWhite, word: wordWhite } : { arc: arcColor, book: bookColor, word: wordColor }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const draw = (delay: number, duration: number): Record<string, any> =>
    instant
      ? { initial: false as const, animate: { pathLength: 1 } }
      : {
          initial: { pathLength: 0, opacity: 0 },
          animate: { pathLength: 1, opacity: 1 },
          transition: { pathLength: { delay, duration, ease: EASE_DRAW }, opacity: { delay, duration: 0.01 } },
        }
  return (
    <svg viewBox={`0 0 ${LOGO_W} ${LOGO_H}`} className="in-logo-svg" {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': 'كليات بريدة — Buraydah Colleges' })}>
      <defs>
        <mask id={m('arc')} maskUnits="userSpaceOnUse" x="0" y="0" width={LOGO_W} height={LOGO_H}>
          <motion.path d={ARC} fill="none" stroke="white" strokeWidth={42} {...draw(t.arc, 0.95)} />
        </mask>
        <mask id={m('book')} maskUnits="userSpaceOnUse" x="0" y="0" width={LOGO_W} height={LOGO_H}>
          <motion.path d={BOOK_L} fill="none" stroke="white" strokeWidth={40} strokeLinejoin="round" {...draw(t.book, 0.8)} />
          <motion.path d={BOOK_R} fill="none" stroke="white" strokeWidth={40} strokeLinejoin="round" {...draw(t.book, 0.8)} />
        </mask>
        <linearGradient id={m('wg')} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="black" />
          <stop offset="0.14" stopColor="white" />
          <stop offset="1" stopColor="white" />
        </linearGradient>
        <mask id={m('word')} maskUnits="userSpaceOnUse" x="0" y="0" width={LOGO_W} height={LOGO_H}>
          <motion.rect
            x={LOGO_W}
            y={0}
            width={1000}
            height={LOGO_H}
            fill={`url(#${m('wg')})`}
            initial={{ x: instant ? -1000 : 0 }}
            animate={{ x: -1000 }}
            transition={instant ? { duration: 0 } : { delay: t.word, duration: 0.75, ease: [0.45, 0, 0.2, 1] }}
          />
        </mask>
      </defs>
      <image href={set.arc} width={LOGO_W} height={LOGO_H} mask={`url(#${m('arc')})`} />
      <image href={set.book} width={LOGO_W} height={LOGO_H} mask={`url(#${m('book')})`} />
      <image href={set.word} width={LOGO_W} height={LOGO_H} mask={`url(#${m('word')})`} />
    </svg>
  )
}
