import { AdvancedMarker, AdvancedMarkerAnchorPoint, Circle, Map, useAdvancedMarkerRef, useMap } from '@vis.gl/react-google-maps'
import { useEffect, useRef, useState } from 'react'
import { useGlide } from '../hooks/useLiveLocation'
import { GOOGLE_MAP_ID } from '../../../shared/config'
import type { LatLng, Radius } from '../types'
import { DestinationMarkersGoogle } from './DestinationMarkersGoogle'
import { UserAvatar } from './DestinationPin'
import type { MapViewProps } from './MapView'

const ZOOM_FOR_RADIUS: Record<Radius, number> = { 100: 18, 250: 17, 500: 16 }

/** Fits the view to the user + search radius when the radius changes or on "recenter". */
function ViewController({ user, radius, recenterSignal }: Pick<MapViewProps, 'user' | 'radius' | 'recenterSignal'>) {
  const map = useMap()
  useEffect(() => {
    if (!map) return
    map.panTo(user)
    map.setZoom(ZOOM_FOR_RADIUS[radius])
    // Intentionally not depending on `user`: following every GPS update would fight the user's panning.
  }, [map, radius, recenterSignal]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

/** "You": glides to each new GPS fix; the camera glides along while following. */
function LiveUser({ user, heading, moving, follow }: Pick<MapViewProps, 'user' | 'heading' | 'moving' | 'follow'>) {
  const [initial] = useState(user)
  const [markerRef, marker] = useAdvancedMarkerRef()
  const map = useMap()
  const followRef = useRef(follow)
  followRef.current = follow
  useGlide(user, (p) => {
    if (marker) marker.position = p
    if (followRef.current) map?.moveCamera({ center: p })
  })
  return (
    <AdvancedMarker ref={markerRef} position={initial} anchorPoint={AdvancedMarkerAnchorPoint.CENTER} zIndex={1000} title="You are here">
      <UserAvatar heading={heading} moving={moving} />
    </AdvancedMarker>
  )
}

/** Pans to a destination when it's focused from the list. */
function FocusController({ target }: { target: LatLng | null }) {
  const map = useMap()
  useEffect(() => {
    if (map && target && !map.getBounds()?.contains(target)) map.panTo(target)
  }, [map, target])
  return null
}

/** The /map view on Google Maps: same radius, pins, pulsing dot and behaviour as the OpenStreetMap version. */
export function MapViewGoogle({
  user,
  accuracy,
  radius,
  destinations,
  statusOf,
  selectedId,
  focusedId,
  onMarkerClick,
  recenterSignal,
  heading,
  moving,
  follow,
  onUserPan,
}: MapViewProps) {
  const focused = destinations.find((d) => d.id === focusedId)?.location ?? null
  return (
    <Map
      className="map"
      mapId={GOOGLE_MAP_ID}
      defaultCenter={user}
      defaultZoom={ZOOM_FOR_RADIUS[radius]}
      gestureHandling="greedy"
      streetViewControl={false}
      mapTypeControl={false}
      fullscreenControl={false}
      clickableIcons={false}
      onDragstart={onUserPan}
    >
      <ViewController user={user} radius={radius} recenterSignal={recenterSignal} />
      <FocusController target={focused} />
      <Circle
        center={user}
        radius={radius}
        clickable={false}
        strokeColor="#7048e8"
        strokeOpacity={0.6}
        strokeWeight={2}
        fillColor="#7048e8"
        fillOpacity={0.07}
      />
      {accuracy !== null && accuracy > 10 && (
        <Circle center={user} radius={accuracy} clickable={false} strokeOpacity={0} fillColor="#1c7ed6" fillOpacity={0.12} />
      )}
      <LiveUser user={user} heading={heading} moving={moving} follow={follow} />
      <DestinationMarkersGoogle
        destinations={destinations}
        statusOf={statusOf}
        selectedId={selectedId}
        focusedId={focusedId}
        onMarkerClick={onMarkerClick}
      />
    </Map>
  )
}
