import { APIProvider, useMapsLibrary } from '@vis.gl/react-google-maps'
import { useCallback, useMemo, useState } from 'react'
import { DEFAULT_RADIUS, GOOGLE_MAPS_API_KEY, RADIUS_OPTIONS } from '../../shared/config'
import { cancelVisit, setSelected, startVisit } from '../../shared/storage/visitStore'
import { DestinationCard } from './components/DestinationCard'
import { DestinationList } from './components/DestinationList'
import { EmptyState } from './components/EmptyState'
import { LocationPermissionGate } from './components/LocationPermissionGate'
import { MapView } from './components/MapView'
import { RadiusSelector } from './components/RadiusSelector'
import { useGeolocation, useGeoPermission } from './hooks/useGeolocation'
import { useNearbyDestinations } from './hooks/useNearbyDestinations'
import { useVisitStore } from './hooks/useVisitStore'
import { distanceMeters, formatDistance } from './lib/distance'
import { createGooglePlacesProvider } from './services/placesProvider'
import type { Destination, Radius, VisitStatus } from './types'
import './map.css'

const RADIUS_KEY = 'scrollies:radius'

function loadRadius(): Radius {
  try {
    const v = Number(localStorage.getItem(RADIUS_KEY))
    return RADIUS_OPTIONS.some((o) => o.value === v) ? (v as Radius) : DEFAULT_RADIUS
  } catch {
    return DEFAULT_RADIUS
  }
}

export function MapPage() {
  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <div className="gate" role="alert">
        <h2>Map not configured</h2>
        <p>
          Set <code>VITE_GOOGLE_MAPS_API_KEY</code> in <code>.env.local</code> and restart the dev server. See{' '}
          <code>src/features/map/README.md</code> for setup.
        </p>
      </div>
    )
  }
  return (
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY} libraries={['places', 'marker']}>
      <MapExperience />
    </APIProvider>
  )
}

function MapExperience() {
  const permission = useGeoPermission()
  const [locationAttempt, setLocationAttempt] = useState(0)
  // Already granted → start immediately without showing the explainer.
  const geo = useGeolocation(locationAttempt > 0 || permission === 'granted', locationAttempt)

  const [radius, setRadiusState] = useState<Radius>(loadRadius)
  const setRadius = useCallback((r: Radius) => {
    setRadiusState(r)
    try {
      localStorage.setItem(RADIUS_KEY, String(r))
    } catch {
      /* ignore */
    }
  }, [])

  const placesLib = useMapsLibrary('places')
  const provider = useMemo(() => (placesLib ? createGooglePlacesProvider(placesLib) : null), [placesLib])
  const { status, error, destinations, refresh } = useNearbyDestinations({
    provider,
    coords: geo.coords,
    radiusM: radius,
  })

  const visits = useVisitStore()
  const statusOf = useCallback(
    (id: string): VisitStatus => (visits.completed[id] ? 'completed' : 'available'),
    [visits],
  )
  const selected = visits.selected
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [recenterSignal, setRecenterSignal] = useState(0)

  // Keep the selected destination on the map even if it's no longer in the latest results.
  const shown: Destination[] = useMemo(() => {
    if (!selected || destinations.some((d) => d.id === selected.id)) return destinations
    const distanceM = geo.coords ? distanceMeters(geo.coords, selected.location) : selected.distanceM
    return [...destinations, { ...selected, distanceM }]
  }, [destinations, selected, geo.coords])

  const focused = shown.find((d) => d.id === focusedId) ?? null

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
        <MapView
          user={geo.coords}
          accuracy={geo.accuracy}
          radius={radius}
          destinations={shown}
          statusOf={statusOf}
          selectedId={selected?.id ?? null}
          focusedId={focusedId}
          onMarkerClick={setFocusedId}
          recenterSignal={recenterSignal}
        />
        <div className="map-toolbar">
          <RadiusSelector value={radius} onChange={setRadius} />
          <button className="icon-btn floating" onClick={() => setRecenterSignal((n) => n + 1)} aria-label="Recenter on me">
            ◎
          </button>
        </div>
        {status === 'loading' && <div className="map-loading">Searching nearby…</div>}
      </div>

      <aside className="panel" aria-label="Destinations">
        {selected && (
          <button className="selected-banner" onClick={() => setFocusedId(selected.id)}>
            <span className="muted small">{visits.activeVisit ? 'Visit in progress' : 'Selected destination'}</span>
            <strong>{selected.name}</strong>
            <span className="small">
              {formatDistance(geo.coords ? distanceMeters(geo.coords, selected.location) : selected.distanceM)} away
            </span>
          </button>
        )}

        {focused ? (
          <DestinationCard
            destination={focused}
            status={statusOf(focused.id)}
            origin={geo.coords}
            isSelected={selected?.id === focused.id}
            isVisitActive={visits.activeVisit?.placeId === focused.id}
            onSelect={() => setSelected(focused)}
            onStartVisit={() => startVisit(focused)}
            onCancelVisit={cancelVisit}
            onClose={() => setFocusedId(null)}
          />
        ) : status === 'error' ? (
          <div className="empty" role="alert">
            <h3>Couldn't load destinations</h3>
            <p className="muted small">{error}</p>
            <button className="btn btn-primary" onClick={refresh}>
              Try again
            </button>
          </div>
        ) : status === 'ready' && destinations.length === 0 ? (
          <EmptyState radius={radius} onRefresh={refresh} onExpand={setRadius} />
        ) : status === 'loading' && destinations.length === 0 ? (
          <div className="skeleton-list" aria-busy="true" aria-label="Loading destinations">
            <div className="skeleton" />
            <div className="skeleton" />
            <div className="skeleton" />
          </div>
        ) : (
          <>
            <div className="panel-head">
              <h2>
                {destinations.length} place{destinations.length === 1 ? '' : 's'} within {radius} m
              </h2>
              <button className="btn btn-small" onClick={refresh} disabled={status === 'loading'}>
                Refresh
              </button>
            </div>
            <DestinationList
              destinations={destinations}
              statusOf={statusOf}
              selectedId={selected?.id ?? null}
              focusedId={focusedId}
              onFocus={setFocusedId}
            />
          </>
        )}
      </aside>
    </div>
  )
}
