import { Layer, Map, Marker, Source, useMap } from '@vis.gl/react-maplibre'
import { type Marker as MarkerInstance } from 'maplibre-gl'
import { useEffect, useMemo, useRef } from 'react'
import { MAP_STYLE_URL } from '../../../shared/config'
import { DestinationMarkers } from '../../map/components/DestinationMarkers'
import { UserAvatar } from '../../map/components/DestinationPin'
import { circlePolygon, lineString } from '../../map/lib/geojson'
import type { LatLng } from '../../map/types'
import { cameraFrame } from '../../map/lib/camera'
import type { SimMapEngine, SimMapProps } from './engine'

const ll = (p: LatLng): [number, number] => [p.lng, p.lat]

/** Simulation map on free OpenStreetMap (MapLibre + OpenFreeMap 3D buildings). */
export function SimMapOsm({ pos, first, heading, moving, avatarHeading, radius, routePoints, walkedPoints, markers, onEngine, onReady, onMapClick, onUserDrag }: SimMapProps) {
  const { sim, mini } = useMap()
  const walkerRef = useRef<MarkerInstance | null>(null)
  const miniWalkerRef = useRef<MarkerInstance | null>(null)

  useEffect(() => {
    const map = sim?.getMap()
    if (!map) return onEngine(null)
    const engine: SimMapEngine = {
      bearing: () => map.getBearing(),
      placeWalker: (p) => {
        walkerRef.current?.setLngLat(ll(p))
        miniWalkerRef.current?.setLngLat(ll(p))
      },
      firstPerson: (p, h) => {
        map.jumpTo(cameraFrame('chase', p, h))
        mini?.getMap().jumpTo({ center: ll(p), bearing: h, pitch: 0, zoom: 16.8 })
      },
      follow: (p, h) => map.jumpTo({ center: ll(p), ...(h !== undefined ? { bearing: h } : {}) }),
      jump: (p) => map.jumpTo({ center: ll(p), zoom: Math.max(map.getZoom(), 17) }),
      showMap: (mode, p, h) => map.easeTo({ ...cameraFrame(mode === '3d' ? 'chase' : 'overhead', p, h), duration: 750 }),
      rotate: (deg) => map.easeTo({ bearing: map.getBearing() + deg, duration: 300 }),
      recenter: (p) => map.easeTo({ center: ll(p), duration: 400 }),
    }
    onEngine(engine)
    return () => onEngine(null)
  }, [sim, mini, onEngine])

  const radiusShape = useMemo(() => (pos ? circlePolygon(pos, radius) : null), [pos, radius])
  const routeShape = useMemo(() => (routePoints ? lineString(routePoints) : null), [routePoints])
  const walkedShape = useMemo(() => (walkedPoints ? lineString(walkedPoints) : null), [walkedPoints])

  const overlays = (
    <>
      {radiusShape && (
        <Source type="geojson" data={radiusShape}>
          <Layer type="fill" paint={{ 'fill-color': '#7048e8', 'fill-opacity': 0.07 }} />
          <Layer type="line" paint={{ 'line-color': '#7048e8', 'line-opacity': 0.7, 'line-width': 2 }} />
        </Source>
      )}
      {routeShape && (
        <Source type="geojson" data={routeShape}>
          <Layer type="line" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-color': '#7048e8', 'line-opacity': 0.55, 'line-width': 7 }} />
        </Source>
      )}
      {walkedShape && (
        <Source type="geojson" data={walkedShape}>
          <Layer type="line" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-color': '#1c7ed6', 'line-opacity': 0.95, 'line-width': 7 }} />
        </Source>
      )}
    </>
  )

  return (
    <>
      <Map
        id="sim"
        initialViewState={pos ? { longitude: pos.lng, latitude: pos.lat, zoom: 18.4, pitch: 55, bearing: heading } : { longitude: 0, latitude: 20, zoom: 1.5 }}
        maxPitch={70}
        mapStyle={MAP_STYLE_URL}
        style={{ width: '100%', height: '100%' }}
        onClick={(e) => onMapClick({ lat: e.lngLat.lat, lng: e.lngLat.lng })}
        onDragStart={onUserDrag}
        onLoad={onReady}
      >
        {pos && (
          <>
            {overlays}
            <DestinationMarkers {...markers} />
            <Marker ref={walkerRef} longitude={pos.lng} latitude={pos.lat} anchor="center" style={{ zIndex: 10 }}>
              <div className="walker">
                <UserAvatar heading={first ? 0 : avatarHeading} moving={moving} label="Walker" />
              </div>
            </Marker>
          </>
        )}
      </Map>

      {first && pos && (
        <div className="sim-map-frame minimap" aria-label="Minimap">
          <Map
            id="mini"
            initialViewState={{ longitude: pos.lng, latitude: pos.lat, zoom: 16.3, bearing: heading }}
            mapStyle={MAP_STYLE_URL}
            style={{ width: '100%', height: '100%' }}
            interactive={false}
            attributionControl={false}
          >
            {overlays}
            <DestinationMarkers {...markers} />
            <Marker ref={miniWalkerRef} longitude={pos.lng} latitude={pos.lat} anchor="center">
              <UserAvatar heading={0} moving={moving} label="Simulated walker" />
            </Marker>
          </Map>
        </div>
      )}
    </>
  )
}
