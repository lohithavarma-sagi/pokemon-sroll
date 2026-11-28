import { MapProvider } from '@vis.gl/react-maplibre'
import { useEffect, useRef, useState } from 'react'
import { useGame } from '../../hooks/useGame'
import { CatchBook } from './components/CatchBook'
import { DestinationPanel } from './components/DestinationPanel'
import { LocationPermissionGate } from './components/LocationPermissionGate'
import { MapView } from './components/MapView'
import { RadiusSelector } from './components/RadiusSelector'
import { StepReadout } from './components/StepReadout'
import { TrackingControls } from './components/TrackingControls'
import { VisitNotice } from './components/VisitNotice'
import { useArrival, type ArrivalHandler } from './hooks/useArrival'
import { checkArrival } from './lib/arrival'
import { markSpawnCaught, readCaughtSpawns } from './lib/caughtSpawns'
import { creatureForSpawn } from './lib/spawnCreature'
import type { Destination } from './types'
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
  const { game, collectCreature, grantReelPass } = useGame()
  const tracking = useTracking()
  const [caughtIds, setCaughtIds] = useState(readCaughtSpawns)
  const [encounter, setEncounter] = useState<Destination | null>(null)
  const [reelUnlocked, setReelUnlocked] = useState(false)
  const steps = useStepTracker(tracking.enabled)
  const [follow, setFollow] = useState(true)
  const [view, setView] = useState<MapCameraView>('chase')
  const [recenterSignal, setRecenterSignal] = useState(0)

  const [radius, setRadius] = useRadius()
  const [stepFree, setStepFree] = useStepFree()
  const provider = usePlacesProvider(stepFree)
  const position = tracking.fix?.position ?? null
  const nearby = useNearbyDestinations({
    provider,
    coords: position,
    radiusM: radius,
  })
  const caught = new Set(caughtIds)
  const destinations = nearby.destinations.filter((place) => !caught.has(place.id))
  const { status, error, refresh } = nearby
  const { visits, statusOf, shown } = useDestinationView(destinations, position)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const { progress, arrived, dismissArrived } = useArrival(position, tracking.fix?.accuracy ?? null, visits, onArrived)
  const prompted = useRef<string | null>(null)
  const accuracy = tracking.fix?.accuracy ?? null

  useEffect(() => {
    if (!position) return
    const near = destinations.find(
      (place) => place.category === 'spawn' && checkArrival(position, accuracy, place.location).arrived,
    )
    if (!near) {
      prompted.current = null
      return
    }
    if (prompted.current === near.id) return
    prompted.current = near.id
    setReelUnlocked(false)
    setEncounter(near)
    void grantReelPass(near.id).then(setReelUnlocked)
  }, [position, accuracy, destinations, grantReelPass])

  async function collect() {
    if (!encounter || !position) throw new Error('Walk closer before catching.')
    const check = checkArrival(position, accuracy, encounter.location)
    if (!check.arrived) throw new Error('You are not close enough to catch this Scrollie.')
    const creature = creatureForSpawn(encounter.id)
    await collectCreature(creature.id)
    setCaughtIds(markSpawnCaught(encounter.id))
  }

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
      {encounter && (
        <CatchBook
          creature={creatureForSpawn(encounter.id)}
          passes={game.reelPasses}
          reelUnlocked={reelUnlocked}
          place="A hidden spot nearby"
          onCatch={collect}
          onClose={() => setEncounter(null)}
        />
      )}
    </div>
  )
}
