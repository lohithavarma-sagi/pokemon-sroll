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

/**
 * "You": a little person in a blue disc, with a beam showing the direction of travel
 * and a walking bob while moving. Shared by both map providers and the simulation.
 */
export function UserAvatar({ heading, moving, label = 'You' }: { heading: number | null; moving: boolean; label?: string }) {
  return (
    <div className={moving ? 'avatar moving' : 'avatar'} role="img" aria-label={label}>
      {heading !== null && <span className="avatar-beam" style={{ transform: `rotate(${heading}deg)` }} />}
      <span className="avatar-pulse" />
      <span className="avatar-disc">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <circle cx="12" cy="6.5" r="3.6" fill="#fff" />
          <path d="M5.5 21c0-4.2 2.9-7.4 6.5-7.4s6.5 3.2 6.5 7.4z" fill="#fff" />
        </svg>
      </span>
    </div>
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
