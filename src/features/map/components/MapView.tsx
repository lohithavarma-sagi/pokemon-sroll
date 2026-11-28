import { Layer, Map, Marker, Source, useMap } from '@vis.gl/react-maplibre'
import type { Map as MapInstance, Marker as MarkerInstance, PaddingOptions } from 'maplibre-gl'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useGlide } from '../hooks/useLiveLocation'
import { MAP_STYLE_URL } from '../../../shared/config'
import { circlePolygon } from '../lib/geojson'
import type { Destination, LatLng, Radius, VisitStatus } from '../types'
import type { ViewMode } from '../../navigation/types'
import { DestinationMarkers, type DestinationMarkersProps } from './DestinationMarkers'
import { UserAvatar } from './DestinationPin'

/** Optional additions used by the host app; the map works without them. */
export interface MapViewExtras {
  /** Camera style. Defaults to the classic overhead map. */
  viewMode?: ViewMode
  /** Walking route to draw, as [lng, lat] pairs. */
  route?: [number, number][] | null
  /** Custom player marker (e.g. the customised trainer). */
  renderUser?: (state: { heading: number | null; moving: boolean }) => ReactNode
  /** Custom checkpoint marker art. */
  renderMarker?: DestinationMarkersProps['renderMarker']
}

export interface MapViewProps extends MapViewExtras {
  user: LatLng
  accuracy: number | null
  radius: Radius
  destinations: Destination[]
  statusOf: (id: string) => VisitStatus
  selectedId: string | null
  focusedId: string | null
  onMarkerClick: (id: string) => void
  recenterSignal: number
  /** Direction of travel (degrees) and whether the user is walking right now. */
  heading: number | null
  moving: boolean
  /** Keep the camera on the user as they move. */
  follow: boolean
  /** The user dragged the map (stop following). */
  onUserPan: () => void
}

const ZOOM_FOR_RADIUS: Record<Radius, number> = { 100: 17.4, 250: 16.3, 500: 15.3 }

/** Atmospheric sky and distance haze, visible when the camera tilts towards the horizon. */
const SKY = {
  'sky-color': '#cfe3ee',
  'horizon-color': '#fff1dd',
  'fog-color': '#f6efe4',
  'sky-horizon-blend': 0.6,
  'horizon-fog-blend': 0.7,
  'fog-ground-blend': 0.75,
}

/** Camera per view mode. Third/first person place the player low on screen, looking ahead. */
function cameraFor(mode: ViewMode, radius: Radius, map: MapInstance) {
  const h = map.getContainer().clientHeight
  const none: PaddingOptions = { top: 0, bottom: 0, left: 0, right: 0 }
  // On short (phone) maps, keep the player above the navigation card.
  const short = h < 640
  if (mode === 'third') return { zoom: 17.9, pitch: 70, padding: { ...none, top: Math.round(h * (short ? 0.3 : 0.48)) } }
  if (mode === 'first') return { zoom: 18.6, pitch: 78, padding: { ...none, top: Math.round(h * (short ? 0.36 : 0.62)) } }
  return { zoom: ZOOM_FOR_RADIUS[radius], pitch: 0, bearing: 0, padding: none }
}

/** Shortest-way blend between two compass angles. */
function blendBearing(from: number, to: number, k: number) {
  const delta = ((((to - from) % 360) + 540) % 360) - 180
  return from + delta * k
}

/** Fits the view to the user + search radius when the radius, view mode or "recenter" changes. */
function ViewController({ user, radius, recenterSignal, viewMode = 'overhead', heading }: Pick<MapViewProps, 'user' | 'radius' | 'recenterSignal' | 'viewMode' | 'heading'>) {
  const { current: map } = useMap()
  useEffect(() => {
    if (!map) return
    const camera = cameraFor(viewMode, radius, map.getMap())
    const bearing = viewMode === 'overhead' ? 0 : (heading ?? map.getBearing())
    map.easeTo({ center: [user.lng, user.lat], bearing, ...camera, duration: 700 })
    // Intentionally not depending on `user`/`heading`: following every GPS update would fight the user's panning.
  }, [map, radius, recenterSignal, viewMode]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

/** "You": glides to each new GPS fix; the camera glides along while following. */
function LiveUser({ user, heading, moving, follow, viewMode = 'overhead', renderUser }: Pick<MapViewProps, 'user' | 'heading' | 'moving' | 'follow' | 'viewMode' | 'renderUser'>) {
  // The marker is positioned imperatively by the glide, so it only takes its initial position from props.
  const [initial] = useState(user)
  const markerRef = useRef<MarkerInstance | null>(null)
  const { current: map } = useMap()
  const followRef = useRef(follow)
  followRef.current = follow
  const steerRef = useRef({ viewMode, heading })
  steerRef.current = { viewMode, heading }
  useGlide(user, (p) => {
    markerRef.current?.setLngLat([p.lng, p.lat])
    // Let a camera transition (view-mode change, recenter) finish; jumping mid-ease would cancel its tilt.
    if (!followRef.current || !map || map.getMap().isEasing()) return
    const { viewMode: mode, heading: target } = steerRef.current
    // Heading-up in the perspective views: turn the camera smoothly towards the direction of travel.
    const bearing = mode !== 'overhead' && target !== null ? blendBearing(map.getBearing(), target, 0.18) : undefined
    map.jumpTo({ center: [p.lng, p.lat], ...(bearing !== undefined ? { bearing } : {}) })
  })
  return (
    <Marker ref={markerRef} longitude={initial.lng} latitude={initial.lat} anchor={renderUser ? 'bottom' : 'center'} style={{ zIndex: 5 }}>
      {renderUser ? renderUser({ heading, moving }) : <UserAvatar heading={heading} moving={moving} />}
    </Marker>
  )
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
  heading,
  moving,
  follow,
  onUserPan,
  viewMode = 'overhead',
  route,
  renderUser,
  renderMarker,
}: MapViewProps) {
  const focused = destinations.find((d) => d.id === focusedId)?.location ?? null
  const radiusShape = useMemo(() => circlePolygon(user, radius), [user, radius])
  const accuracyShape = useMemo(
    () => (accuracy && accuracy > 10 ? circlePolygon(user, accuracy, 48) : null),
    [user, accuracy],
  )
  const routeShape = useMemo(
    () =>
      route && route.length > 1
        ? { type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: route } }
        : null,
    [route],
  )

  return (
    <Map
      initialViewState={{ longitude: user.lng, latitude: user.lat, zoom: ZOOM_FOR_RADIUS[radius] }}
      mapStyle={MAP_STYLE_URL}
      style={{ width: '100%', height: '100%' }}
      maxPitch={80}
      sky={SKY}
      dragRotate={false}
      pitchWithRotate={false}
      onDragStart={onUserPan}
    >
      <ViewController user={user} radius={radius} recenterSignal={recenterSignal} viewMode={viewMode} heading={heading} />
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
      {routeShape && (
        <Source id="walk-route" type="geojson" data={routeShape}>
          <Layer
            id="walk-route-casing"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': '#3a2a22', 'line-width': 10, 'line-opacity': 0.85 }}
          />
          <Layer
            id="walk-route-line"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': '#6eb4de', 'line-width': 6 }}
          />
        </Source>
      )}

      <LiveUser user={user} heading={heading} moving={moving} follow={follow} viewMode={viewMode} renderUser={renderUser} />

      <DestinationMarkers
        destinations={destinations}
        statusOf={statusOf}
        selectedId={selectedId}
        focusedId={focusedId}
        onMarkerClick={onMarkerClick}
        renderMarker={renderMarker}
      />
    </Map>
  )
}
