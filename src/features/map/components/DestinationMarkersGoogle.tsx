import { AdvancedMarker, AdvancedMarkerAnchorPoint } from '@vis.gl/react-google-maps'
import type { DestinationMarkersProps } from './DestinationMarkers'
import { DestinationPin } from './DestinationPin'

/** Google Maps markers: the same pin artwork and animations as the OpenStreetMap version. */
export function DestinationMarkersGoogle({ destinations, statusOf, selectedId, focusedId, onMarkerClick }: DestinationMarkersProps) {
  return (
    <>
      {destinations.map((d) => {
        const done = statusOf(d.id) === 'completed'
        const selected = d.id === selectedId
        const focused = d.id === focusedId
        return (
          <AdvancedMarker
            key={d.id}
            position={d.location}
            anchorPoint={AdvancedMarkerAnchorPoint.BOTTOM}
            onClick={() => onMarkerClick(d.id)}
            zIndex={selected ? 900 : focused ? 800 : done ? 1 : 10}
            title={d.name}
          >
            <DestinationPin destination={d} done={done} selected={selected} focused={focused} />
          </AdvancedMarker>
        )
      })}
    </>
  )
}
