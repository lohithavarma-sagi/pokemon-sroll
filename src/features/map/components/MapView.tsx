import { Layer, Map, Source, useMap } from '@vis.gl/react-maplibre'
import maplibregl from 'maplibre-gl'
import { useEffect, useMemo, useRef } from 'react'
import { MAP_STYLE_URL } from '../../../shared/config'
import { useGlide } from '../hooks/useLiveLocation'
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
  /** While true, the camera stays on the live GPS fix. Dragging the map turns this off. */
  follow?: boolean
  onUserPan?: () => void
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

/** Glides the "you" marker onto each GPS fix, and the camera with it while following. */
function LiveUser({ user, follow }: { user: LatLng; follow: boolean }) {
  const { current: map } = useMap()
  const markerRef = useRef<maplibregl.Marker | null>(null)
  const followRef = useRef(follow)
  followRef.current = follow

  useEffect(() => {
    if (!map) return
    const element = document.createElement('div')
    element.className = 'user-dot'
    element.setAttribute('aria-label', 'Your location')
    const pulse = document.createElement('span')
    pulse.className = 'user-dot-pulse'
    element.append(pulse)
    const marker = new maplibregl.Marker({ element, anchor: 'center' })
      .setLngLat([user.lng, user.lat])
      .addTo(map.getMap())
    markerRef.current = marker
    return () => {
      marker.remove()
      markerRef.current = null
    }
    // The marker is created once; later fixes move it through the glide.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map])

  useGlide(user, (point) => {
    markerRef.current?.setLngLat([point.lng, point.lat])
    if (followRef.current) map?.jumpTo({ center: [point.lng, point.lat] })
  })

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
  follow = true,
  onUserPan,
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
      onDragStart={onUserPan}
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

      <LiveUser user={user} follow={follow} />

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
