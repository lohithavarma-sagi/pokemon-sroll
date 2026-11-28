import { APIProvider } from '@vis.gl/react-google-maps'
import { MapProvider } from '@vis.gl/react-maplibre'
import { GOOGLE_MAPS_API_KEY, MAP_PROVIDER } from '../../shared/config'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { DestinationPanel } from './components/DestinationPanel'
import { LocationPermissionGate } from './components/LocationPermissionGate'
import { MapView, type MapViewExtras } from './components/MapView'
import { MapViewGoogle } from './components/MapViewGoogle'
import { RadiusSelector } from './components/RadiusSelector'
import { VisitNotice } from './components/VisitNotice'
import { useArrival, type ArrivalHandler } from './hooks/useArrival'
import { useMovement } from './hooks/useLiveLocation'
import { useGeolocation, useGeoPermission, type GeoState } from './hooks/useGeolocation'
import { useNearbyDestinations } from './hooks/useNearbyDestinations'
import { useRadius } from './hooks/useRadius'
import { useDestinationView } from './hooks/useDestinationView'
import { useStepFree } from './hooks/usePlacesProvider'
import { useWalkingDistances } from '../navigation/useWalkingDistances'
import { useFilteredLocation } from '../navigation/useFilteredLocation'
import { createCheckpointProvider } from '../navigation/checkpointProvider'
import { useCuratedCheckpoints } from '../navigation/checkpointCurator'
import { useNearbySpawns } from '../navigation/useNearbySpawns'
import { useVisitStore } from './hooks/useVisitStore'
import type { LocationFix } from '../navigation/types'
import './map.css'

/**
 * Optional hooks for the host app (Pokémon Scroll). Without them the page
 * behaves exactly as the stand-alone map feature.
 */
export interface MapPageProps extends MapViewExtras {
  /** Called once per verified arrival, with the position that confirmed it. */
  onArrived?: ArrivalHandler
  /** Every location reading from the single geolocation watch (shared with walk tracking). */
  onFix?: (fix: LocationFix) => void
  /** Demo-walk readings; replaces device GPS only while set. */
  locationOverride?: GeoState | null
  /** Drawn on top of the map (navigation HUD, view toggle). */
  overlay?: ReactNode
  /** Shown at the top of the side/bottom panel. */
  panelTop?: ReactNode
  /** Increment to recentre and resume following. */
  recenterRequest?: number
}

export function MapPage(props: MapPageProps = {}) {
  // Google Maps when a key is configured (see MAP_PROVIDER), otherwise free OpenStreetMap.
  return MAP_PROVIDER === 'google' ? (
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY} libraries={['marker']}>
      <MapExperience {...props} />
    </APIProvider>
  ) : (
    <MapProvider>
      <MapExperience {...props} />
    </MapProvider>
  )
}

const ActiveMapView = MAP_PROVIDER === 'google' ? MapViewGoogle : MapView

function MapExperience({ onArrived, onFix, locationOverride, overlay, panelTop, recenterRequest, viewMode, route, renderUser, renderMarker }: MapPageProps) {
  const permission = useGeoPermission()
  const [locationAttempt, setLocationAttempt] = useState(0)
  // Already granted → start immediately without showing the explainer.
  const deviceGeo = useGeolocation(locationAttempt > 0 || permission === 'granted', locationAttempt)
  // Drift and spike filtering for real GPS; the demo walk is already clean.
  const filteredGeo = useFilteredLocation(deviceGeo)
  const geo = locationOverride ?? filteredGeo
  const simulated = Boolean(locationOverride)

  const [radius, setRadius] = useRadius()
  const [stepFree, setStepFree] = useStepFree()
  // Real public places first, walkway spawns as a top-up (see checkpointProvider).
  const provider = useMemo(() => createCheckpointProvider(stepFree), [stepFree])
  const { status, error, destinations: nearby, refresh } = useNearbyDestinations({
    provider,
    coords: geo.coords,
    radiusM: radius,
  })
  // Rank by real walking distance rather than straight-line distance.
  const walkable = useWalkingDistances(nearby, geo.coords)
  // Optional Gemini curation (via the select-checkpoints Edge Function); only reorders real places.
  const curated = useCuratedCheckpoints(walkable, geo.coords, radius)
  // Always at least three fresh Scrollies within 50 m; collected ones are replaced with new ones.
  const store = useVisitStore()
  const close = useNearbySpawns(geo.coords, store.completed, store.selected?.id ?? null, stepFree)
  const destinations = useMemo(() => [...close, ...curated.filter((d) => !close.some((c) => c.id === d.id))], [close, curated])
  const { visits, statusOf, shown } = useDestinationView(destinations, geo.coords)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [recenterSignal, setRecenterSignal] = useState(0)
  const [follow, setFollow] = useState(true)
  const { heading, moving } = useMovement(geo.coords, geo.heading)
  const { progress, arrived, dismissArrived } = useArrival(geo.coords, geo.accuracy, visits, onArrived)

  // Share every reading with the host (one watch for map, navigation and walk tracking).
  const lat = geo.coords?.lat
  const lng = geo.coords?.lng
  useEffect(() => {
    if (lat === undefined || lng === undefined || !onFix) return
    onFix({ coords: { lat, lng }, accuracy: geo.accuracy, heading: geo.heading, timestamp: Date.now(), simulated })
  }, [lat, lng, geo.accuracy]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!recenterRequest) return
    setFollow(true)
    setRecenterSignal((n) => n + 1)
  }, [recenterRequest])

  if (!geo.coords) {
    return (
      <LocationPermissionGate
        permission={permission}
        status={geo.status}
        error={geo.error}
        onEnable={() => setLocationAttempt((n) => n + 1)}
      />
    )
  }

  return (
    <div className="map-page">
      <div className="map-wrap">
        <ActiveMapView
          user={geo.coords}
          accuracy={geo.accuracy}
          radius={radius}
          destinations={shown}
          statusOf={statusOf}
          selectedId={visits.selected?.id ?? null}
          focusedId={focusedId}
          onMarkerClick={setFocusedId}
          recenterSignal={recenterSignal}
          heading={heading}
          moving={moving}
          follow={follow}
          onUserPan={() => setFollow(false)}
          viewMode={viewMode}
          route={route}
          renderUser={renderUser}
          renderMarker={renderMarker}
        />
        <div className="map-toolbar">
          <RadiusSelector value={radius} onChange={setRadius} />
          <button
            className={follow ? 'icon-btn floating following' : 'icon-btn floating'}
            onClick={() => {
              setFollow(true)
              setRecenterSignal((n) => n + 1)
            }}
            aria-label={follow ? 'Following you' : 'Follow me again'}
            aria-pressed={follow}
            title={follow ? 'Following you' : 'Follow me again'}
          >
            ◎
          </button>
        </div>
        {status === 'loading' && <div className="map-loading">Searching nearby…</div>}
        {overlay}
      </div>

      <DestinationPanel
        origin={geo.coords}
        radius={radius}
        onRadiusChange={setRadius}
        status={status}
        error={error}
        destinations={destinations}
        shown={shown}
        refresh={refresh}
        visits={visits}
        statusOf={statusOf}
        focusedId={focusedId}
        onFocus={setFocusedId}
        stepFree={stepFree}
        onStepFreeChange={setStepFree}
        notice={
          <>
            {panelTop}
            <VisitNotice progress={progress} arrived={arrived} onDismiss={dismissArrived} />
          </>
        }
      />
    </div>
  )
}
