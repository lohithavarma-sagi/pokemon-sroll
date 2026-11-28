import {
  AdvancedMarker,
  AdvancedMarkerAnchorPoint,
  Circle,
  Map,
  Polyline,
  RenderingType,
  useAdvancedMarkerRef,
  useMap,
} from '@vis.gl/react-google-maps'
import { useEffect, useRef } from 'react'
import { GOOGLE_MAP_ID } from '../../../shared/config'
import { DestinationMarkersGoogle } from '../../map/components/DestinationMarkersGoogle'
import { UserAvatar } from '../../map/components/DestinationPin'
import { offsetBy } from '../lib/path'
import type { SimMapEngine, SimMapProps } from './engine'

/** Google vector maps allow up to 67.5° tilt at street zoom levels: the closest thing to first person on the map. */
const FP_TILT = 67.5
const FP_ZOOM = 20.5
/** Look this far ahead so the camera sits roughly where the walker stands. */
const FP_LOOK_AHEAD_M = 22

/** Simulation map on Google Maps: same overlays, pins, walker and camera behaviour as the OpenStreetMap version. */
export function SimMapGoogle({ pos, first, heading, moving, avatarHeading, radius, routePoints, walkedPoints, markers, onEngine, onReady, onMapClick, onUserDrag }: SimMapProps) {
  const map = useMap('sim')
  const mini = useMap('mini')
  const [walkerRef, walker] = useAdvancedMarkerRef()
  const [miniWalkerRef, miniWalker] = useAdvancedMarkerRef()
  const readyFired = useRef(false)

  useEffect(() => {
    if (!map) return onEngine(null)
    const engine: SimMapEngine = {
      bearing: () => map.getHeading() ?? 0,
      placeWalker: (p) => {
        if (walker) walker.position = p
        if (miniWalker) miniWalker.position = p
      },
      firstPerson: (p, h) => {
        map.moveCamera({ center: offsetBy(p, h, FP_LOOK_AHEAD_M), heading: h, tilt: FP_TILT, zoom: FP_ZOOM })
        mini?.moveCamera({ center: p, heading: h })
      },
      follow: (p, h) => map.moveCamera(h !== undefined ? { center: p, heading: h } : { center: p }),
      jump: (p) => map.moveCamera({ center: p, zoom: Math.max(map.getZoom() ?? 18, 17) }),
      showMap: (mode, p, h) => map.moveCamera({ center: p, zoom: mode === '3d' ? 18 : 17, tilt: mode === '3d' ? 60 : 0, heading: h }),
      rotate: (deg) => map.moveCamera({ heading: ((map.getHeading() ?? 0) + deg + 360) % 360 }),
      recenter: (p) => map.panTo(p),
    }
    onEngine(engine)
    if (!readyFired.current) {
      readyFired.current = true
      onReady()
    }
    return () => onEngine(null)
  }, [map, mini, walker, miniWalker, onEngine, onReady])

  const overlays = pos && (
    <>
      <Circle center={pos} radius={radius} clickable={false} strokeColor="#7048e8" strokeOpacity={0.7} strokeWeight={2} fillColor="#7048e8" fillOpacity={0.07} />
      {routePoints && <Polyline path={routePoints} strokeColor="#7048e8" strokeOpacity={0.55} strokeWeight={7} />}
      {walkedPoints && <Polyline path={walkedPoints} strokeColor="#1c7ed6" strokeOpacity={0.95} strokeWeight={7} />}
    </>
  )

  return (
    <>
      <Map
        id="sim"
        className="map"
        mapId={GOOGLE_MAP_ID}
        renderingType={RenderingType.VECTOR}
        defaultCenter={pos ?? { lat: 20, lng: 0 }}
        defaultZoom={pos ? 18 : 2}
        defaultTilt={pos ? FP_TILT : 0}
        defaultHeading={heading}
        gestureHandling="greedy"
        disableDefaultUI={first}
        streetViewControl={false}
        mapTypeControl={false}
        fullscreenControl={false}
        clickableIcons={false}
        onClick={(e) => e.detail.latLng && onMapClick(e.detail.latLng)}
        onDragstart={onUserDrag}
      >
        {overlays}
        {pos && <DestinationMarkersGoogle {...markers} />}
        {pos && !first && (
          <AdvancedMarker ref={walkerRef} position={pos} anchorPoint={AdvancedMarkerAnchorPoint.BOTTOM} zIndex={1000} title="Simulated walker">
            <div className="walker">
              <span className="walker-label">You (simulated)</span>
              <UserAvatar heading={avatarHeading} moving={moving} label="Simulated walker" />
            </div>
          </AdvancedMarker>
        )}
      </Map>

      {first && pos && (
        <div className="sim-map-frame minimap" aria-label="Minimap">
          <Map
            id="mini"
            className="map"
            mapId={GOOGLE_MAP_ID}
            defaultCenter={pos}
            defaultZoom={16.5}
            defaultHeading={heading}
            gestureHandling="none"
            disableDefaultUI
            clickableIcons={false}
          >
            {overlays}
            <DestinationMarkersGoogle {...markers} />
            <AdvancedMarker ref={miniWalkerRef} position={pos} anchorPoint={AdvancedMarkerAnchorPoint.CENTER} title="Simulated walker">
              <UserAvatar heading={0} moving={moving} label="Simulated walker" />
            </AdvancedMarker>
          </Map>
        </div>
      )}
    </>
  )
}
