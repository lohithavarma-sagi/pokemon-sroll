import { AdvancedMarker, Circle, Map, useMap } from '@vis.gl/react-google-maps'
import { useEffect, type CSSProperties } from 'react'
import { GOOGLE_MAP_ID } from '../../../shared/config'
import { CATEGORY_INFO } from '../lib/categories'
import type { Destination, LatLng, Radius, VisitStatus } from '../types'

interface Props {
  user: LatLng
  accuracy: number | null
  radius: Radius
  destinations: Destination[]
  statusOf: (id: string) => VisitStatus
  selectedId: string | null
  focusedId: string | null
  onMarkerClick: (id: string) => void
  recenterSignal: number
}

const ZOOM_FOR_RADIUS: Record<Radius, number> = { 100: 18, 250: 17, 500: 16 }

/** Fits the view to the user + search radius when the radius changes or on "recenter". */
function ViewController({ user, radius, recenterSignal }: Pick<Props, 'user' | 'radius' | 'recenterSignal'>) {
  const map = useMap()
  useEffect(() => {
    if (!map) return
    map.panTo(user)
    map.setZoom(ZOOM_FOR_RADIUS[radius])
    // Intentionally not depending on `user`: following every GPS update would fight the user's panning.
  }, [map, radius, recenterSignal]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

/** Pans to a destination when it's focused from the list. */
function FocusController({ target }: { target: LatLng | null }) {
  const map = useMap()
  useEffect(() => {
    if (map && target && !map.getBounds()?.contains(target)) map.panTo(target)
  }, [map, target])
  return null
}

export function MapView({
  user,
  accuracy,
  radius,
  destinations,
  statusOf,
  selectedId,
  focusedId,
  onMarkerClick,
  recenterSignal,
}: Props) {
  const focused = destinations.find((d) => d.id === focusedId)?.location ?? null
  return (
    <Map
      className="map"
      mapId={GOOGLE_MAP_ID}
      defaultCenter={user}
      defaultZoom={ZOOM_FOR_RADIUS[radius]}
      gestureHandling="greedy"
      disableDefaultUI={false}
      streetViewControl={false}
      mapTypeControl={false}
      fullscreenControl={false}
      clickableIcons={false}
    >
      <ViewController user={user} radius={radius} recenterSignal={recenterSignal} />
      <FocusController target={focused} />

      {/* Search radius */}
      <Circle
        center={user}
        radius={radius}
        clickable={false}
        strokeColor="#7048e8"
        strokeOpacity={0.6}
        strokeWeight={2}
        fillColor="#7048e8"
        fillOpacity={0.06}
      />

      {/* GPS accuracy */}
      {accuracy !== null && accuracy > 10 && (
        <Circle
          center={user}
          radius={accuracy}
          clickable={false}
          strokeOpacity={0}
          fillColor="#1c7ed6"
          fillOpacity={0.12}
        />
      )}

      <AdvancedMarker position={user} title="You are here" zIndex={1000}>
        <div className="user-dot" aria-label="Your location">
          <span className="user-dot-pulse" />
        </div>
      </AdvancedMarker>

      {destinations.map((d) => {
        const done = statusOf(d.id) === 'completed'
        const selected = d.id === selectedId
        const focusedNow = d.id === focusedId
        const cat = CATEGORY_INFO[d.category]
        return (
          <AdvancedMarker
            key={d.id}
            position={d.location}
            title={`${d.name} (${cat.label}${done ? ', visited' : ''})`}
            onClick={() => onMarkerClick(d.id)}
            zIndex={selected ? 900 : focusedNow ? 800 : done ? 1 : 10}
          >
            <div
              className={['pin', done && 'pin-done', selected && 'pin-selected', focusedNow && 'pin-focused']
                .filter(Boolean)
                .join(' ')}
              style={{ '--pin-color': done ? '#adb5bd' : cat.color } as CSSProperties}
            >
              <span className="pin-icon">{cat.icon}</span>
              {done && <span className="pin-check">✓</span>}
            </div>
          </AdvancedMarker>
        )
      })}
    </Map>
  )
}
