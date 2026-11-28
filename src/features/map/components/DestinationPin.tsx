import type { CSSProperties } from 'react'
import { CATEGORY_INFO } from '../lib/categories'
import type { Destination } from '../types'

/** The pin artwork, shared by the OpenStreetMap and Google map markers so both look and animate the same. */
export function DestinationPin({
  destination: d,
  done,
  selected,
  focused,
}: {
  destination: Destination
  done: boolean
  selected: boolean
  focused: boolean
}) {
  const cat = CATEGORY_INFO[d.category]
  return (
    <button
      type="button"
      className={['pin', done && 'pin-done', selected && 'pin-selected', focused && 'pin-focused'].filter(Boolean).join(' ')}
      style={{ '--pin-color': done ? '#adb5bd' : cat.color } as CSSProperties}
      aria-label={`${d.name} (${cat.label}${done ? ', visited' : ''})`}
    >
      <span className="pin-icon">{cat.icon}</span>
      {done && <span className="pin-check">✓</span>}
    </button>
  )
}

/** The pulsing "you are here" dot, shared by both map providers. */
export function UserDot({ label = 'Your location' }: { label?: string }) {
  return (
    <div className="user-dot" aria-label={label}>
      <span className="user-dot-pulse" />
    </div>
  )
}
