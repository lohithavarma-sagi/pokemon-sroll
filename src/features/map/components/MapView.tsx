import { Layer, Map, Source, useMap } from '@vis.gl/react-maplibre'
import maplibregl from 'maplibre-gl'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import AvatarPreview from '../../avatar/AvatarPreview'
import { useGame } from '../../../hooks/useGame'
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
  const { game } = useGame()
  const { current: map } = useMap()
  const markerRef = useRef<maplibregl.Marker | null>(null)
  const facingRef = useRef<HTMLDivElement | null>(null)
  const [avatarHost, setAvatarHost] = useState<HTMLDivElement | null>(null)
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
    element.className = 'you-stack'
    const avatar = document.createElement('div')
    avatar.className = 'you-avatar'
    const dot = document.createElement('div')
    dot.className = 'blue-dot'
    dot.setAttribute('aria-label', 'Your location')
    const beam = document.createElement('span')
    beam.className = 'blue-dot__beam'
    const core = document.createElement('span')
    core.className = 'blue-dot__core'
    dot.append(beam, core)
    element.append(avatar, dot)
    facingRef.current = element
    setAvatarHost(avatar)
    const marker = new maplibregl.Marker({ element, anchor: 'bottom' }).setLngLat([user.lng, user.lat]).addTo(map.getMap())
    markerRef.current = marker
    return () => {
      marker.remove()
      markerRef.current = null
      facingRef.current = null
      setAvatarHost(null)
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
    const turn = `rotate(${markerFacing(view, heading)}deg)`
    const avatar = node.querySelector<HTMLElement>('.you-avatar')
    const beam = node.querySelector<HTMLElement>('.blue-dot__beam')
    if (avatar) avatar.style.transform = `translateX(-50%) ${turn}`
    if (beam) beam.style.transform = `translateX(-50%) ${turn}`
    node.classList.toggle('is-moving', moving)
  }, [view, heading, moving])

  useGlide(user, (point) => {
    markerRef.current?.setLngLat([point.lng, point.lat])
    const node = facingRef.current
    if (node) {
      const turn = `rotate(${markerFacing(viewRef.current, headingRef.current)}deg)`
      const avatar = node.querySelector<HTMLElement>('.you-avatar')
      const beam = node.querySelector<HTMLElement>('.blue-dot__beam')
      if (avatar) avatar.style.transform = `translateX(-50%) ${turn}`
      if (beam) beam.style.transform = `translateX(-50%) ${turn}`
    }
    if (followRef.current && !settling.current) {
      map?.jumpTo(cameraFrame(viewRef.current, point, headingRef.current))
    }
  })

  return avatarHost ? createPortal(<AvatarPreview avatar={game.avatar} size={108} cameraView="portrait" />, avatarHost) : null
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
