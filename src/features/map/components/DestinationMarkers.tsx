import { Marker } from '@vis.gl/react-maplibre'
import type { CSSProperties } from 'react'
import CreatureImage from '../../../components/CreatureImage'
import { CATEGORY_INFO } from '../lib/categories'
import { creatureForSpawn } from '../lib/spawnCreature'
import type { Destination, VisitStatus } from '../types'

interface Props {
  destinations: Destination[]
  statusOf: (id: string) => VisitStatus
  selectedId: string | null
  focusedId: string | null
  onMarkerClick: (id: string) => void
}

/** Custom pins: available (category colour), completed (grey + check), selected (enlarged). */
export function DestinationMarkers({ destinations, statusOf, selectedId, focusedId, onMarkerClick }: Props) {
  return (
    <>
      {destinations.map((d) => {
        const done = statusOf(d.id) === 'completed'
        const selected = d.id === selectedId
        const focusedNow = d.id === focusedId
        const cat = CATEGORY_INFO[d.category]
        const mystery = d.category === 'spawn'
        const hidden = mystery ? creatureForSpawn(d.id) : null
        return (
          <Marker
            key={d.id}
            longitude={d.location.lng}
            latitude={d.location.lat}
            anchor="bottom"
            onClick={(e) => {
              e.originalEvent.stopPropagation()
              onMarkerClick(d.id)
            }}
            style={{ zIndex: selected ? 3 : focusedNow ? 2 : done ? 0 : 1 }}
          >
            <button
              type="button"
              className={['pin', done && !mystery && 'pin-done', selected && 'pin-selected', focusedNow && 'pin-focused']
                .filter(Boolean)
                .join(' ')}
              style={{ '--pin-color': done ? '#adb5bd' : cat.color } as CSSProperties}
              aria-label={mystery ? 'Mystery Scrollie' : `${d.name} (${cat.label}${done ? ', visited' : ''})`}
              data-lat={d.location.lat}
              data-lng={d.location.lng}
            >
              {hidden ? (
                <span className="pin-mystery">
                  <CreatureImage src={hidden.image} alt="" />
                </span>
              ) : (
                <span className="pin-icon">{cat.icon}</span>
              )}
              {done && !mystery && <span className="pin-check">✓</span>}
            </button>
          </Marker>
        )
      })}
    </>
  )
}
