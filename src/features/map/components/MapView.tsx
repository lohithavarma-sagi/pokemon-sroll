import { Layer, Map, Marker, Source, useMap } from '@vis.gl/react-maplibre'
import { useEffect, useMemo } from 'react'
import { MAP_STYLE_URL } from '../../../shared/config'
import { circlePolygon } from '../lib/geojson'
import type { Destination, LatLng, Radius, VisitStatus } from '../types'
import { DestinationMarkers } from './DestinationMarkers'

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

const ZOOM_FOR_RADIUS: Record<Radius, number> = { 100: 17.4, 250: 16.3, 500: 15.3 }

/** Fits the view to the user + search radius when the radius changes or on "recenter". */
function ViewController({ user, radius, recenterSignal }: Pick<Props, 'user' | 'radius' | 'recenterSignal'>) {
  const { current: map } = useMap()
  useEffect(() => {
    map?.easeTo({ center: [user.lng, user.lat], zoom: ZOOM_FOR_RADIUS[radius], duration: 600 })
    // Intentionally not depending on `user`: following every GPS update would fight the user's panning.
  }, [map, radius, recenterSignal]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

/** Pans to a destination when it's focused from the list. */
function FocusController({ target }: { target: LatLng | null }) {
  const { current: map } = useMap()
  useEffect(() => {
    if (map && target && !map.getBounds().contains([target.lng, target.lat])) map.panTo([target.lng, target.lat])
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
  const radiusShape = useMemo(() => circlePolygon(user, radius), [user, radius])
  const accuracyShape = useMemo(
    () => (accuracy && accuracy > 10 ? circlePolygon(user, accuracy, 48) : null),
    [user, accuracy],
  )

  return (
    <Map
      initialViewState={{ longitude: user.lng, latitude: user.lat, zoom: ZOOM_FOR_RADIUS[radius] }}
      mapStyle={MAP_STYLE_URL}
      style={{ width: '100%', height: '100%' }}
    >
      <ViewController user={user} radius={radius} recenterSignal={recenterSignal} />
      <FocusController target={focused} />

      <Source id="radius" type="geojson" data={radiusShape}>
        <Layer id="radius-fill" type="fill" paint={{ 'fill-color': '#7048e8', 'fill-opacity': 0.07 }} />
        <Layer id="radius-line" type="line" paint={{ 'line-color': '#7048e8', 'line-opacity': 0.6, 'line-width': 2 }} />
      </Source>
      {accuracyShape && (
        <Source id="accuracy" type="geojson" data={accuracyShape}>
          <Layer id="accuracy-fill" type="fill" paint={{ 'fill-color': '#1c7ed6', 'fill-opacity': 0.12 }} />
        </Source>
      )}

      <Marker longitude={user.lng} latitude={user.lat} anchor="center" style={{ zIndex: 5 }}>
        <div className="user-dot" aria-label="Your location">
          <span className="user-dot-pulse" />
        </div>
      </Marker>

      <DestinationMarkers
        destinations={destinations}
        statusOf={statusOf}
        selectedId={selectedId}
        focusedId={focusedId}
        onMarkerClick={onMarkerClick}
      />
    </Map>
  )
}
