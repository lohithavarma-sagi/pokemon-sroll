import { Layer, Map, Source, useMap } from '@vis.gl/react-maplibre'
import maplibregl from 'maplibre-gl'
import { useEffect, useMemo, useRef } from 'react'
import { MAP_STYLE_URL } from '../../../shared/config'
import { useGlide } from '../hooks/useLiveLocation'
import { cameraFrame, markerFacing, type MapCameraView } from '../lib/camera'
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
  view?: MapCameraView
  heading?: number | null
  moving?: boolean
}

/** Glides the trainer onto each accepted GPS fix and eases the camera when the view changes. */
function LiveUser({
  user,
  follow,
  view,
  heading,
  moving,
  recenterSignal,
}: {
  user: LatLng
  follow: boolean
  view: MapCameraView
  heading: number | null
  moving: boolean
  recenterSignal: number
}) {
  const { current: map } = useMap()
  const markerRef = useRef<maplibregl.Marker | null>(null)
  const facingRef = useRef<HTMLDivElement | null>(null)
  const followRef = useRef(follow)
  const viewRef = useRef(view)
  const headingRef = useRef(heading)
  const settling = useRef(false)
  followRef.current = follow
  viewRef.current = view
  headingRef.current = heading

  useEffect(() => {
    if (!map) return
    const element = document.createElement('div')
    element.className = 'walker-marker'
    element.setAttribute('aria-label', 'Your trainer')
    const facing = document.createElement('div')
    facing.className = 'walker-marker__facing'
    const body = document.createElement('div')
    body.className = 'walker-marker__body'
    facing.append(body)
    element.append(facing)
    facingRef.current = facing
    const marker = new maplibregl.Marker({ element, anchor: 'center' }).setLngLat([user.lng, user.lat]).addTo(map.getMap())
    markerRef.current = marker
    return () => {
      marker.remove()
      markerRef.current = null
      facingRef.current = null
    }
    // Created once; later fixes move it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map])

  useEffect(() => {
    if (!map) return
    settling.current = true
    const frame = cameraFrame(view, user, heading)
    map.easeTo({ ...frame, duration: 750 })
    const timer = window.setTimeout(() => {
      settling.current = false
    }, 780)
    return () => window.clearTimeout(timer)
    // Live GPS updates must not restart this ease.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, view, recenterSignal])

  useEffect(() => {
    const node = facingRef.current
    if (!node) return
    node.style.transform = `rotate(${markerFacing(view, heading)}deg)`
    node.classList.toggle('is-moving', moving)
  }, [view, heading, moving])

  useGlide(user, (point) => {
    markerRef.current?.setLngLat([point.lng, point.lat])
    const node = facingRef.current
    if (node) node.style.transform = `rotate(${markerFacing(viewRef.current, headingRef.current)}deg)`
    if (followRef.current && !settling.current) {
      map?.jumpTo(cameraFrame(viewRef.current, point, headingRef.current))
    }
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
  view = 'chase',
  heading = null,
  moving = false,
}: Props) {
  const focused = destinations.find((d) => d.id === focusedId)?.location ?? null
  const opening = cameraFrame(view, user, heading)
  const radiusShape = useMemo(() => circlePolygon(user, radius), [user, radius])
  const accuracyShape = useMemo(
    () => (accuracy && accuracy > 10 ? circlePolygon(user, accuracy, 48) : null),
    [user, accuracy],
  )

  return (
    <Map
      initialViewState={{
        longitude: opening.center[0],
        latitude: opening.center[1],
        zoom: opening.zoom,
        pitch: opening.pitch,
        bearing: opening.bearing,
        padding: opening.padding,
      }}
      maxPitch={70}
      mapStyle={MAP_STYLE_URL}
      style={{ width: '100%', height: '100%' }}
      onDragStart={onUserPan}
    >
      <LiveUser user={user} follow={follow} view={view} heading={heading} moving={moving} recenterSignal={recenterSignal} />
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
