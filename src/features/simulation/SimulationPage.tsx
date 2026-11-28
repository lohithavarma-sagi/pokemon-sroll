import { APIProvider } from '@vis.gl/react-google-maps'
import { MapProvider } from '@vis.gl/react-maplibre'
import { useCallback, useEffect, useRef, useState } from 'react'
import { GOOGLE_MAPS_API_KEY, MAP_PROVIDER } from '../../shared/config'
import { cancelVisit, markCompleted } from '../../shared/storage/visitStore'
import { DestinationPanel } from '../map/components/DestinationPanel'
import { LocationPermissionGate } from '../map/components/LocationPermissionGate'
import { RadiusSelector } from '../map/components/RadiusSelector'
import { useDestinationView } from '../map/hooks/useDestinationView'
import { useGeolocation, useGeoPermission } from '../map/hooks/useGeolocation'
import { useNearbyDestinations } from '../map/hooks/useNearbyDestinations'
import { usePlacesProvider, useStepFree } from '../map/hooks/usePlacesProvider'
import { useRadius } from '../map/hooks/useRadius'
import { isWithinArrivalRadius } from '../map/lib/arrival'
import { distanceMeters, formatDistance } from '../map/lib/distance'
import type { Destination, LatLng } from '../map/types'
import { CollectionDrawer, ReelPlayer, RewardModal } from './components/Overlays'
import { bearingDeg, buildPath, headingDelta, offsetBy, pointAlong, walkedPart, type Path } from './lib/path'
import type { Species } from './lib/scrollies'
import { addWalked, consumeReel, grantVisitReward, useRewards } from './rewards'
import type { SimMapEngine } from './maps/engine'
import { SimMapGoogle } from './maps/SimMapGoogle'
import { SimMapOsm } from './maps/SimMapOsm'
import { computeWalkingRoute, type WalkingRoute } from './services/routes'
import 'maplibre-gl/dist/maplibre-gl.css'
import '../map/map.css'
import './simulation.css'

/** Real average walking pace, ~4.8 km/h. */
const WALK_MPS = 80 / 60
/** Simulated GPS accuracy fed to the arrival check. */
const SIM_ACCURACY_M = 8
const SPEEDS = [1, 5, 10, 25]
const DAILY_GOAL_M = 2000
/** Turn speed for A/D in first person, degrees per second. */
const TURN_DPS = 90

type ViewMode = 'first' | '3d' | '2d'
type Dir = 'up' | 'down' | 'left' | 'right'
const KEY_TO_DIR: Record<string, Dir> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
}
const VIEW_LABELS: [ViewMode, string][] = [
  ['first', 'First person'],
  ['3d', '3D map'],
  ['2d', '2D'],
]

const axis = (keys: Set<Dir>, pos: Dir, neg: Dir) => (keys.has(pos) ? 1 : 0) - (keys.has(neg) ? 1 : 0)

function useLatest<T>(value: T) {
  const ref = useRef(value)
  ref.current = value
  return ref
}

interface ActiveWalk {
  path: Path
  traveled: number
  destId: string
  ended: boolean
}

interface WalkInfo {
  destId: string
  name: string
  route: WalkingRoute | null
  path: Path | null
}

/** Google Maps when a key is configured (see MAP_PROVIDER), otherwise free OpenStreetMap. */
const ActiveSimMap = MAP_PROVIDER === 'google' ? SimMapGoogle : SimMapOsm

export function SimulationPage() {
  return MAP_PROVIDER === 'google' ? (
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY} libraries={['marker']}>
      <Simulation />
    </APIProvider>
  ) : (
    <MapProvider>
      <Simulation />
    </MapProvider>
  )
}

function Simulation() {
  const permission = useGeoPermission()
  const [attempt, setAttempt] = useState(0)
  const geo = useGeolocation(attempt > 0 || permission === 'granted', attempt)

  // The walker's simulated position. Seeded from the real location (or a clicked point), then moved by the sim.
  const [pos, setPos] = useState<LatLng | null>(null)
  const posRef = useRef<LatLng | null>(null)
  const [manualStart, setManualStart] = useState(false)
  useEffect(() => {
    if (geo.coords && !posRef.current) {
      posRef.current = geo.coords
      setPos(geo.coords)
    }
  }, [geo.coords])

  const [radius, setRadius] = useRadius()
  const [stepFree, setStepFree] = useStepFree()
  const provider = usePlacesProvider(stepFree)
  const { status, error, destinations, refresh } = useNearbyDestinations({ provider, coords: pos, radiusM: radius })
  const { visits, statusOf, shown } = useDestinationView(destinations, pos)
  const visitsRef = useLatest(visits)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const rewards = useRewards()

  const [speed, setSpeed] = useState(10)
  const speedRef = useLatest(speed)
  const [follow, setFollow] = useState(true)
  const followRef = useLatest(follow)
  const [view, setViewState] = useState<ViewMode>('first')
  const effectiveView: ViewMode = pos ? view : '2d'
  const viewRef = useLatest(effectiveView)
  const [pickMode, setPickMode] = useState(false)
  const pickModeRef = useLatest(pickMode || (manualStart && !pos))

  const walkRef = useRef<ActiveWalk | null>(null)
  const [walk, setWalk] = useState<WalkInfo | null>(null)
  const [progress, setProgress] = useState(0)
  const arrivedRef = useRef<{ dest: Destination; distance: number } | null>(null)
  const [reward, setReward] = useState<{ placeName: string; species: Species; arrivalM: number } | null>(null)
  const [reelOpen, setReelOpen] = useState(false)
  const [collectionOpen, setCollectionOpen] = useState(false)
  const keysRef = useRef(new Set<Dir>())
  /** Direction the walker faces (first person) — separate from the map bearing so 3D/2D keep their own. */
  const headingRef = useRef(0)
  const [heading, setHeading] = useState(0)
  /** Main map's rotation at the last commit, so the avatar's beam points the right way on a rotated map. */
  const [mapBearing, setMapBearing] = useState(0)

  /** The active map (OpenStreetMap or Google), driven through one small interface. */
  const engineRef = useRef<SimMapEngine | null>(null)
  const onEngine = useCallback((e: SimMapEngine | null) => {
    engineRef.current = e
  }, [])

  /** Places the camera at eye height on the walker, looking along `headingRef`. */
  const applyFirstPerson = useCallback((p: LatLng) => engineRef.current?.firstPerson(p, headingRef.current), [])
  const onMapReady = useCallback(() => {
    if (posRef.current && viewRef.current === 'first') applyFirstPerson(posRef.current)
  }, [viewRef, applyFirstPerson])

  /** Finish the visit: mark complete (shared store) and grant the demo reward. */
  const complete = useCallback(() => {
    const a = arrivedRef.current
    if (!a) return
    arrivedRef.current = null
    walkRef.current = null
    setWalk(null)
    markCompleted(a.dest)
    const species = grantVisitReward(a.dest.name)
    setReward({ placeName: a.dest.name, species, arrivalM: a.distance })
    setFocusedId(null)
  }, [])

  /** Run the arrival check against the walker's current position. */
  const checkArrival = useCallback(
    (p: LatLng, allowComplete: boolean) => {
      const { selected, activeVisit } = visitsRef.current
      if (!selected || !activeVisit || activeVisit.placeId !== selected.id) return
      if (!arrivedRef.current && isWithinArrivalRadius(p, selected.location, SIM_ACCURACY_M)) {
        arrivedRef.current = { dest: selected, distance: distanceMeters(p, selected.location) }
      }
      if (arrivedRef.current && allowComplete) complete()
    },
    [visitsRef, complete],
  )
  const checkArrivalRef = useLatest(checkArrival)

  // Arrival while walking manually (auto-walks complete when the route ends).
  useEffect(() => {
    if (pos) checkArrival(pos, !walkRef.current || walkRef.current.ended)
  }, [pos, checkArrival])

  // Start walking the OSM walking route when a visit starts; stop when it's cancelled or completed.
  const activePlaceId = visits.activeVisit?.placeId ?? null
  const selected = visits.selected
  useEffect(() => {
    if (!activePlaceId) {
      walkRef.current = null
      setWalk(null)
      arrivedRef.current = null
      return
    }
    if (!selected || selected.id !== activePlaceId || !posRef.current) return
    if (walkRef.current?.destId === activePlaceId) return
    let cancelled = false
    setWalk({ destId: selected.id, name: selected.name, route: null, path: null })
    computeWalkingRoute(posRef.current, selected.location).then((route) => {
      if (cancelled) return
      const path = buildPath(route.path)
      walkRef.current = { path, traveled: 0, destId: selected.id, ended: false }
      setProgress(0)
      setWalk({ destId: selected.id, name: selected.name, route, path })
      setFollow(true)
    })
    return () => {
      cancelled = true
    }
  }, [activePlaceId, selected])

  // Keyboard walking.
  useEffect(() => {
    const isField = (t: EventTarget | null) =>
      t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))
    const down = (e: KeyboardEvent) => {
      const dir = KEY_TO_DIR[e.code]
      if (!dir || isField(e.target)) return
      e.preventDefault()
      keysRef.current.add(dir)
    }
    const up = (e: KeyboardEvent) => {
      const dir = KEY_TO_DIR[e.code]
      if (dir) keysRef.current.delete(dir)
    }
    const clear = () => keysRef.current.clear()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
    }
  }, [])

  // Animation loop: move the walker, steer the cameras, commit position ~4x/second.
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    let lastCommit = 0
    let walkedAcc = 0
    const tick = (t: number) => {
      const dt = Math.min(0.1, (t - last) / 1000)
      last = t
      const engine = engineRef.current
      const first = viewRef.current === 'first'
      const p0 = posRef.current
      const w = walkRef.current
      const keys = keysRef.current
      const step = WALK_MPS * speedRef.current * dt
      let moved = false
      let turned = false
      let targetHeading: number | null = null

      if (p0 && w && !w.ended) {
        // Auto-walk along the walking route.
        w.traveled = Math.min(w.path.total, w.traveled + step)
        const a = pointAlong(w.path, w.traveled)
        walkedAcc += distanceMeters(p0, a.point)
        posRef.current = a.point
        targetHeading = a.bearing
        moved = true
      } else if (p0 && !w && first) {
        // First person: W/S walk where you're facing, A/D turn.
        const turn = axis(keys, 'right', 'left')
        if (turn) {
          headingRef.current = (headingRef.current + turn * TURN_DPS * dt + 360) % 360
          turned = true
        }
        const fwd = axis(keys, 'up', 'down')
        if (fwd) {
          const h = headingRef.current
          posRef.current = offsetBy(p0, fwd > 0 ? h : (h + 180) % 360, step)
          walkedAcc += step
          moved = true
        }
      } else if (p0 && !w && engine) {
        // Map views: arrows move relative to the map's bearing.
        const x = axis(keys, 'right', 'left')
        const y = axis(keys, 'up', 'down')
        if (x || y) {
          const rel = (Math.atan2(x, y) * 180) / Math.PI
          posRef.current = offsetBy(p0, (engine.bearing() + rel + 360) % 360, step)
          walkedAcc += step
          moved = true
        }
      }
      const p = posRef.current

      if (targetHeading !== null) {
        headingRef.current =
          (headingRef.current + headingDelta(headingRef.current, targetHeading) * Math.min(1, dt * 3) + 360) % 360
        turned = true
      }

      if (moved && p) engine?.placeWalker(p)
      if (p && engine && (moved || turned)) {
        if (first) engine.firstPerson(p, headingRef.current)
        else if (followRef.current) engine.follow(p, targetHeading !== null ? headingRef.current : undefined)
      }

      const justEnded = !!w && !w.ended && w.traveled >= w.path.total
      if (((moved || turned) && t - lastCommit > 250) || justEnded) {
        lastCommit = t
        if (p) setPos({ ...p })
        setHeading(headingRef.current)
        setMapBearing(engine?.bearing() ?? 0)
        if (w) setProgress(w.traveled)
        if (walkedAcc > 0) {
          addWalked(walkedAcc)
          walkedAcc = 0
        }
      }
      if (justEnded && w && p) {
        w.ended = true
        checkArrivalRef.current(p, true)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [speedRef, followRef, viewRef, checkArrivalRef])

  /** Teleport the walker (start point picking / back to real location). */
  const placeWalker = useCallback(
    (p: LatLng) => {
      if (visitsRef.current.activeVisit) cancelVisit()
      walkRef.current = null
      setWalk(null)
      posRef.current = p
      engineRef.current?.placeWalker(p)
      setPos(p)
      setPickMode(false)
      if (viewRef.current === 'first') applyFirstPerson(p)
      else engineRef.current?.jump(p)
    },
    [visitsRef, viewRef, applyFirstPerson],
  )

  const onMapClick = useCallback(
    (p: LatLng) => {
      if (pickModeRef.current) placeWalker(p)
    },
    [pickModeRef, placeWalker],
  )

  const setView = (mode: ViewMode) => {
    setViewState(mode)
    setFollow(true)
    const engine = engineRef.current
    const p = posRef.current
    if (!engine || !p) return
    if (mode === 'first') {
      headingRef.current = engine.bearing()
      setHeading(headingRef.current)
      applyFirstPerson(p)
    } else {
      engine.showMap(mode, p, headingRef.current)
    }
  }
  const rotate = (deg: number) => {
    if (effectiveView === 'first' && posRef.current) {
      headingRef.current = (headingRef.current + deg + 360) % 360
      setHeading(headingRef.current)
      applyFirstPerson(posRef.current)
    } else {
      engineRef.current?.rotate(deg)
    }
  }
  const recenter = () => {
    setFollow(true)
    if (posRef.current) engineRef.current?.recenter(posRef.current)
  }


  // ----- Before we have a starting point -----
  if (!pos && !manualStart) {
    return (
      <div className="sim-gate">
        <LocationPermissionGate
          permission={permission}
          status={geo.status}
          error={geo.error}
          onEnable={() => setAttempt((n) => n + 1)}
        />
        <p className="sim-gate-alt">
          <button className="btn" onClick={() => setManualStart(true)}>
            Pick a start point on the map instead
          </button>
        </p>
      </div>
    )
  }

  const first = effectiveView === 'first'
  const remaining = walk?.path ? Math.max(0, walk.path.total - progress) : null
  const goalPct = Math.min(100, (rewards.walkedM / DAILY_GOAL_M) * 100)
  // Compass target in first person: the selected destination, else the focused one.
  const target = selected ?? shown.find((d) => d.id === focusedId) ?? null
  const targetRel = target && pos ? headingDelta(heading, bearingDeg(pos, target.location)) : 0

  return (
    <div className={first ? 'map-page sim-page fp' : 'map-page sim-page'}>
      <div className="map-wrap">
        <ActiveSimMap
          pos={pos}
          first={first}
          heading={heading}
          moving={!!walk?.path}
          avatarHeading={(heading - mapBearing + 360) % 360}
          radius={radius}
          routePoints={walk?.path ? walk.path.points : null}
          walkedPoints={walk?.path ? walkedPart(walk.path, progress) : null}
          markers={{
            destinations: shown,
            statusOf,
            selectedId: selected?.id ?? null,
            focusedId,
            onMarkerClick: setFocusedId,
          }}
          onEngine={onEngine}
          onReady={onMapReady}
          onMapClick={onMapClick}
          onUserDrag={() => setFollow(false)}
        />

        {/* Top: radius + rewards */}
        <div className="map-toolbar sim-toolbar">
          <RadiusSelector value={radius} onChange={setRadius} disabled={!pos} />
          <div className="sim-stats">
            <button
              className="stat"
              onClick={() => consumeReel() && setReelOpen(true)}
              disabled={rewards.reels === 0}
              title={rewards.reels ? 'Watch an unlocked Reel' : 'Visit a destination to unlock a Reel'}
            >
              <span className="stat-num">{rewards.reels}</span> Reel{rewards.reels === 1 ? '' : 's'}
            </button>
            <button className="stat" onClick={() => setCollectionOpen(true)}>
              <span className="stat-num">{rewards.scrollies.length}</span> Scrollies
            </button>
            <div className="stat stat-goal" title={`Daily goal: ${formatDistance(DAILY_GOAL_M)}`}>
              <span>
                <span className="stat-num">{formatDistance(rewards.walkedM)}</span> / {formatDistance(DAILY_GOAL_M)}
              </span>
              <span className="goal-bar">
                <span style={{ width: `${goalPct}%` }} />
              </span>
            </div>
          </div>
        </div>

        {/* Status banners */}
        {!pos && <div className="sim-banner">Zoom in and click a street to drop your walker.</div>}
        {pickMode && pos && <div className="sim-banner">Click the map to move your walker there.</div>}
        {walk ? (
          <div className="sim-banner walking" role="status">
            {walk.path && remaining !== null ? (
              <>
                Walking to <strong>{walk.name}</strong> · {formatDistance(remaining)} left
                <span className="muted small">
                  {walk.route?.approximate
                    ? ' · straight-line estimate (walking route unavailable)'
                    : ` · walking route, ${formatDistance(walk.route?.distanceM ?? walk.path.total)}`}
                </span>
              </>
            ) : (
              <>Getting walking directions to {walk.name}…</>
            )}
          </div>
        ) : (
          first &&
          target &&
          pos && (
            <div className="sim-banner compass" role="status">
              <span className="compass-arrow" style={{ transform: `rotate(${targetRel}deg)` }} aria-hidden="true">
                ▲
              </span>
              <span>
                <strong>{target.name}</strong> · {formatDistance(distanceMeters(pos, target.location))}
                <span className="muted small">
                  {Math.abs(targetRel) < 20 ? ' · straight ahead' : targetRel > 0 ? ' · to your right' : ' · to your left'}
                </span>
              </span>
            </div>
          )
        )}
        {status === 'loading' && <div className="map-loading">Searching nearby…</div>}

        {/* Simulation controls */}
        {pos && (
          <div className="sim-controls" aria-label="Simulation controls">
            <div className="sim-row">
              <span className="sim-label">View</span>
              <div className="seg" role="radiogroup" aria-label="Camera view">
                {VIEW_LABELS.map(([mode, label]) => (
                  <button
                    key={mode}
                    role="radio"
                    aria-checked={view === mode}
                    className={view === mode ? 'active' : ''}
                    onClick={() => setView(mode)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="sim-row">
              <span className="sim-label">Speed</span>
              <div className="seg" role="radiogroup" aria-label="Walking speed">
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    role="radio"
                    aria-checked={speed === s}
                    className={speed === s ? 'active' : ''}
                    onClick={() => setSpeed(s)}
                  >
                    {s}×
                  </button>
                ))}
              </div>
              <button className="ctl" onClick={() => rotate(-45)} aria-label="Turn left">
                ⟲
              </button>
              <button className="ctl" onClick={() => rotate(45)} aria-label="Turn right">
                ⟳
              </button>
              {!first && (
                <button
                  className={follow ? 'ctl active' : 'ctl'}
                  onClick={recenter}
                  aria-pressed={follow}
                  title="Follow the walker"
                >
                  ◎
                </button>
              )}
            </div>
            <div className="sim-row">
              <button
                className={pickMode ? 'btn btn-small btn-primary' : 'btn btn-small'}
                onClick={() => {
                  if (!pickMode && first) setView('2d')
                  setPickMode((v) => !v)
                }}
              >
                {pickMode ? 'Cancel' : 'Move walker…'}
              </button>
              {geo.coords && (
                <button className="btn btn-small" onClick={() => placeWalker(geo.coords!)}>
                  Back to my location
                </button>
              )}
            </div>
            <p className="sim-hint">
              {first ? (
                <>
                  <kbd>W</kbd>
                  <kbd>S</kbd> walk · <kbd>A</kbd>
                  <kbd>D</kbd> turn.
                </>
              ) : (
                <>
                  Walk with <kbd>W</kbd>
                  <kbd>A</kbd>
                  <kbd>S</kbd>
                  <kbd>D</kbd> or arrow keys.
                </>
              )}{' '}
              Pick a spawn, then <strong>Select</strong> → <strong>Start visit</strong> to auto-walk there.
            </p>
          </div>
        )}
      </div>

      {pos ? (
        <DestinationPanel
          origin={pos}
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
        />
      ) : (
        <aside className="panel">
          <h2>Choose where to start</h2>
          <p className="muted">Zoom in and click a street to drop your walker. Scrollies will spawn around you.</p>
        </aside>
      )}

      {reward && (
        <RewardModal
          placeName={reward.placeName}
          species={reward.species}
          arrivalM={reward.arrivalM}
          onClose={() => setReward(null)}
          onWatchReel={() => {
            setReward(null)
            if (consumeReel()) setReelOpen(true)
          }}
        />
      )}
      {reelOpen && <ReelPlayer onClose={() => setReelOpen(false)} />}
      {collectionOpen && <CollectionDrawer items={rewards.scrollies} onClose={() => setCollectionOpen(false)} />}
    </div>
  )
}
