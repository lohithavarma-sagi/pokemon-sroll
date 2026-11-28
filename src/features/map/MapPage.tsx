import { APIProvider } from '@vis.gl/react-google-maps'
import { MapProvider } from '@vis.gl/react-maplibre'
import { GOOGLE_MAPS_API_KEY, MAP_PROVIDER } from '../../shared/config'
import { useState } from 'react'
import { DestinationPanel } from './components/DestinationPanel'
import { LocationPermissionGate } from './components/LocationPermissionGate'
import { MapView } from './components/MapView'
import { MapViewGoogle } from './components/MapViewGoogle'
import { RadiusSelector } from './components/RadiusSelector'
import { VisitNotice } from './components/VisitNotice'
import { useArrival, type ArrivalHandler } from './hooks/useArrival'
import { useMovement } from './hooks/useLiveLocation'
import { useGeolocation, useGeoPermission } from './hooks/useGeolocation'
import { useNearbyDestinations } from './hooks/useNearbyDestinations'
import { useRadius } from './hooks/useRadius'
import { useDestinationView } from './hooks/useDestinationView'
import { usePlacesProvider, useStepFree } from './hooks/usePlacesProvider'
import './map.css'

export interface MapPageProps {
  /** Called once per verified arrival, with the position that confirmed it. */
  onArrived?: ArrivalHandler
}

export function MapPage({ onArrived }: MapPageProps = {}) {
  // Google Maps when a key is configured (see MAP_PROVIDER), otherwise free OpenStreetMap.
  return MAP_PROVIDER === 'google' ? (
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY} libraries={['marker']}>
      <MapExperience onArrived={onArrived} />
    </APIProvider>
  ) : (
    <MapProvider>
      <MapExperience onArrived={onArrived} />
    </MapProvider>
  )
}

const ActiveMapView = MAP_PROVIDER === 'google' ? MapViewGoogle : MapView

function MapExperience({ onArrived }: MapPageProps) {
  const permission = useGeoPermission()
  const [locationAttempt, setLocationAttempt] = useState(0)
  // Already granted → start immediately without showing the explainer.
  const geo = useGeolocation(locationAttempt > 0 || permission === 'granted', locationAttempt)

  const [radius, setRadius] = useRadius()
  const [stepFree, setStepFree] = useStepFree()
  const provider = usePlacesProvider(stepFree)
  const { status, error, destinations, refresh } = useNearbyDestinations({
    provider,
    coords: geo.coords,
    radiusM: radius,
  })
  const { visits, statusOf, shown } = useDestinationView(destinations, geo.coords)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [recenterSignal, setRecenterSignal] = useState(0)
  const [follow, setFollow] = useState(true)
  const { heading, moving } = useMovement(geo.coords, geo.heading)
  const { progress, arrived, dismissArrived } = useArrival(geo.coords, geo.accuracy, visits, onArrived)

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
        notice={<VisitNotice progress={progress} arrived={arrived} onDismiss={dismissArrived} />}
      />
    </div>
  )
}
