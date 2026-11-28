import { MapProvider } from '@vis.gl/react-maplibre'
import { useState } from 'react'
import { DestinationPanel } from './components/DestinationPanel'
import { LocationPermissionGate } from './components/LocationPermissionGate'
import { MapView } from './components/MapView'
import { RadiusSelector } from './components/RadiusSelector'
import { StepReadout } from './components/StepReadout'
import { TrackingControls } from './components/TrackingControls'
import { VisitNotice } from './components/VisitNotice'
import { useArrival, type ArrivalHandler } from './hooks/useArrival'
import { useNearbyDestinations } from './hooks/useNearbyDestinations'
import { useRadius } from './hooks/useRadius'
import { useDestinationView } from './hooks/useDestinationView'
import { usePlacesProvider, useStepFree } from './hooks/usePlacesProvider'
import { useStepTracker } from './hooks/useStepTracker'
import { useTracking } from './hooks/useTracking'
import type { MapCameraView } from './lib/camera'
import './map.css'

export interface MapPageProps {
  /** Called once per verified arrival, with the position that confirmed it. */
  onArrived?: ArrivalHandler
}

export function MapPage({ onArrived }: MapPageProps = {}) {
  return (
    <MapProvider>
      <MapExperience onArrived={onArrived} />
    </MapProvider>
  )
}

function MapExperience({ onArrived }: MapPageProps) {
  const tracking = useTracking()
  const steps = useStepTracker(tracking.enabled)
  const [follow, setFollow] = useState(true)
  const [view, setView] = useState<MapCameraView>('chase')
  const [recenterSignal, setRecenterSignal] = useState(0)

  const [radius, setRadius] = useRadius()
  const [stepFree, setStepFree] = useStepFree()
  const provider = usePlacesProvider(stepFree)
  const position = tracking.fix?.position ?? null
  const { status, error, destinations, refresh } = useNearbyDestinations({
    provider,
    coords: position,
    radiusM: radius,
  })
  const { visits, statusOf, shown } = useDestinationView(destinations, position)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const { progress, arrived, dismissArrived } = useArrival(position, tracking.fix?.accuracy ?? null, visits, onArrived)

  async function start() {
    await steps.allowMotion()
    tracking.enable()
  }

  if (!tracking.enabled || !position) {
    return (
      <div className="map-page map-page--gate">
        <TrackingControls
          status={tracking.status}
          error={tracking.error}
          accuracy={null}
          enabled={tracking.enabled}
          view={view}
          onView={setView}
          onEnable={() => void start()}
          onDisable={tracking.disable}
        />
        <LocationPermissionGate
          permission={tracking.status === 'denied' ? 'denied' : 'prompt'}
          status={tracking.status === 'locating' ? 'locating' : tracking.status === 'denied' ? 'denied' : tracking.status === 'unavailable' || tracking.status === 'stale' ? 'unavailable' : 'idle'}
          error={tracking.error}
          onEnable={() => void start()}
        />
      </div>
    )
  }

  return (
    <div className="map-page">
      <div className="map-wrap">
        <MapView
          user={position}
          accuracy={tracking.fix?.accuracy ?? null}
          radius={radius}
          destinations={shown}
          statusOf={statusOf}
          selectedId={visits.selected?.id ?? null}
          focusedId={focusedId}
          onMarkerClick={setFocusedId}
          recenterSignal={recenterSignal}
          follow={follow}
          onUserPan={() => setFollow(false)}
          view={view}
          heading={tracking.fix?.heading ?? null}
          moving={tracking.fix?.moving ?? false}
        />
        <div className="map-toolbar">
          <RadiusSelector value={radius} onChange={setRadius} />
          <button
            className="icon-btn floating"
            onClick={() => {
              setFollow(true)
              setRecenterSignal((n) => n + 1)
            }}
            aria-label="Recenter on me"
            aria-pressed={follow}
          >
            ◎
          </button>
        </div>
        <div className="map-tracking">
          <TrackingControls
            status={tracking.status}
            error={tracking.error}
            accuracy={tracking.fix?.accuracy ?? null}
            enabled={tracking.enabled}
            view={view}
            onView={(next) => {
              setView(next)
              setFollow(true)
              setRecenterSignal((n) => n + 1)
            }}
            onEnable={() => void start()}
            onDisable={tracking.disable}
          />
        </div>
        {status === 'loading' && <div className="map-loading">Searching nearby…</div>}
      </div>

      <DestinationPanel
        origin={position}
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
            <StepReadout
              steps={steps.steps}
              strideKm={steps.strideKm}
              strideM={steps.strideM}
              gpsMetres={tracking.gpsMetres}
              motion={steps.motion}
              tracking={tracking.enabled}
            />
            <VisitNotice progress={progress} arrived={arrived} onDismiss={dismissArrived} />
          </>
        }
      />
    </div>
  )
}
