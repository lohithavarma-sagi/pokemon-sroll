import { RADIUS_OPTIONS } from '../../../shared/config'
import type { Radius } from '../types'

interface Props {
  radius: Radius
  onRefresh: () => void
  onExpand: (r: Radius) => void
}

/** Shown when nothing suitable is within the radius. Never expands automatically. */
export function EmptyState({ radius, onRefresh, onExpand }: Props) {
  const next = RADIUS_OPTIONS.find((o) => o.value > radius)
  return (
    <div className="empty" role="status">
      <h3>No destinations within {radius} m</h3>
      <p>We couldn't find a public park, library or similar place this close to you right now.</p>
      <div className="empty-actions">
        <button className="btn" onClick={onRefresh}>
          Refresh
        </button>
        {next && (
          <button className="btn btn-primary" onClick={() => onExpand(next.value)}>
            Expand to {next.label}
          </button>
        )}
      </div>
      <details className="alternatives">
        <summary>Other ideas</summary>
        <ul>
          <li>Walk a short loop around your block and check again. New places may show up as you move.</li>
          <li>Try again later. Some places only appear once they're open.</li>
          {!next && <li>You're already searching the widest area. A short walk in any direction may help.</li>}
        </ul>
      </details>
    </div>
  )
}
