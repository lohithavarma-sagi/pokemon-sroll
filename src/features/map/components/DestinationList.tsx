import { CATEGORY_INFO } from '../lib/categories'
import { formatDistanceWithWalk } from '../lib/distance'
import type { Destination, VisitStatus } from '../types'

interface Props {
  destinations: Destination[]
  statusOf: (id: string) => VisitStatus
  selectedId: string | null
  focusedId: string | null
  onFocus: (id: string) => void
}

/** Keyboard- and screen-reader-friendly list matching the map markers. */
export function DestinationList({ destinations, statusOf, selectedId, focusedId, onFocus }: Props) {
  return (
    <ol className="dest-list" aria-label="Nearby destinations, closest first">
      {destinations.map((d) => {
        const cat = CATEGORY_INFO[d.category]
        const done = statusOf(d.id) === 'completed'
        return (
          <li key={d.id}>
            <button
              className={['dest-item', focusedId === d.id && 'focused', done && 'done'].filter(Boolean).join(' ')}
              onClick={() => onFocus(d.id)}
              aria-current={focusedId === d.id ? 'true' : undefined}
            >
              <span className="dest-item-icon" aria-hidden="true">
                {cat.icon}
              </span>
              <span className="dest-item-main">
                <span className="dest-item-name">{d.category === 'spawn' ? 'Mystery Scrollie' : d.name}</span>
                <span className="muted small">
                  {d.category === 'spawn' ? 'Hidden nearby' : cat.label} · {formatDistanceWithWalk(d.distanceM)}
                </span>
              </span>
              {selectedId === d.id && <span className="badge badge-selected">Selected</span>}
              {done && d.category !== 'spawn' && <span className="badge badge-done">✓</span>}
            </button>
          </li>
        )
      })}
    </ol>
  )
}
