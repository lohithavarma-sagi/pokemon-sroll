import { Marker } from '@vis.gl/react-maplibre'
import type { Destination, VisitStatus } from '../types'
import { DestinationPin } from './DestinationPin'

export interface DestinationMarkersProps {
  destinations: Destination[]
  statusOf: (id: string) => VisitStatus
  selectedId: string | null
  focusedId: string | null
  onMarkerClick: (id: string) => void
}

/** OpenStreetMap (MapLibre) markers: available (category colour), completed (grey + check), selected (enlarged). */
export function DestinationMarkers({ destinations, statusOf, selectedId, focusedId, onMarkerClick }: DestinationMarkersProps) {
  return (
    <>
      {destinations.map((d) => {
        const done = statusOf(d.id) === 'completed'
        const selected = d.id === selectedId
        const focused = d.id === focusedId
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
            style={{ zIndex: selected ? 3 : focused ? 2 : done ? 0 : 1 }}
          >
            <DestinationPin destination={d} done={done} selected={selected} focused={focused} />
          </Marker>
        )
      })}
    </>
  )
}
