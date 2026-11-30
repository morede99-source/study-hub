import { BrandArc } from '@/ui'

/**
 * The assistant's identity: a softly turning orb in the logo palette
 * (blue book-stroke · gold arc · slate wordmark). `thinking` speeds it up.
 */
export function Orb({ size = 88, thinking, arc }: { size?: number; thinking?: boolean; arc?: boolean }) {
  return (
    <span className={['as-orb-wrap', arc ? 'has-arc' : ''].join(' ')} style={{ ['--s' as any]: `${size}px` }} aria-hidden>
      {arc && <BrandArc size={size + 34} stroke={2.6} color="var(--gold-bright)" style={{ position: 'absolute', top: -17, left: -17, maxWidth: 'none', opacity: 0.9 }} />}
      <span className={['as-orb', thinking ? 'is-thinking' : ''].join(' ')}>
        <span className="as-orb-core" />
        <span className="as-orb-sheen" />
      </span>
    </span>
  )
}
