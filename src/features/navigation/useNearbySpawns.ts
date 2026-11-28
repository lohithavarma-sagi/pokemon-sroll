import { useEffect, useMemo, useRef, useState } from 'react'
import { distanceMeters } from '../map/lib/distance'
import {
  SPAWN_TYPE,
  createOsmWalkwaySource,
  isNight,
  isWalkwayAllowed,
  snapToWalkways,
  type Walkway,
} from '../map/services/spawnProvider'
import type { Destination, LatLng } from '../map/types'

/** Always keep at least this many uncollected Scrollies close by. */
export const NEARBY_MIN_COUNT = 3
/** "Close by" means within this many metres of the player. */
export const NEARBY_MAX_M = 50
/** New spawns appear at least this far away, so collecting one still needs a short walk. */
export const NEARBY_MIN_M = 30
/** Top-ups count only spawns this close, leaving room for GPS jitter before 50 m. */
const COUNT_M = 44
const SPAWN_MIN_M = 32
const SPAWN_MAX_M = 42
/** Spawns closer together than this would look like one. */
const SPACING_M = 15
const SNAP_M = 15
/** Walkways are fetched around the player and re-fetched after moving this far. */
const WALKWAY_RADIUS_M = 120
const WALKWAY_REFRESH_M = 60
const WALKWAY_TIMEOUT_MS = 8000
const ATTEMPTS = 60
const STORAGE_KEY = 'scrollies:nearby-spawns'
const M_PER_DEG_LAT = 111_320

interface WalkwayState {
  /** Where the latest fetch was made from. */
  center: LatLng
  /** The latest walkway data that loaded (kept while a refresh is in flight); null if none loaded. */
  ways: Walkway[] | null
  /** At least one fetch has finished (loaded or failed). Before that, new spawns wait. */
  settled: boolean
}

let counter = 0
const newId = () => `near:${Date.now().toString(36)}:${(counter++).toString(36)}`

/** Pure: the point `meters` away from `from` in direction `bearingRad` (0 = north). */
export function offsetPoint(from: LatLng, meters: number, bearingRad: number): LatLng {
  return {
    lat: from.lat + (meters * Math.cos(bearingRad)) / M_PER_DEG_LAT,
    lng: from.lng + (meters * Math.sin(bearingRad)) / (M_PER_DEG_LAT * Math.cos((from.lat * Math.PI) / 180)),
  }
}

function makeSpawn(location: LatLng, player: LatLng, where: string | undefined, onWalkway: boolean): Destination {
  return {
    id: newId(),
    name: `Scrollie spawn · ${where ?? 'nearby'}`,
    location,
    category: 'spawn',
    types: [SPAWN_TYPE],
    description: onWalkway
      ? 'A wild Scrollie just appeared on a public walkway close to you. Collect it and another one shows up.'
      : 'A wild Scrollie just appeared close to you. Collect it and another one shows up.',
    distanceM: Math.round(distanceMeters(player, location)),
  }
}

/**
 * Pure: tops `existing` up to NEARBY_MIN_COUNT spawns within 44 m of the player (so at least
 * three stay inside NEARBY_MAX_M despite GPS jitter). New spawns are 30–44 m away, ≥15 m apart, and snapped to an allowed public walkway when
 * walkways are known (`ways`); with no walkway data (`ways` null) they're placed directly.
 */
export function topUpSpawns(
  existing: Destination[],
  player: LatLng,
  ways: Walkway[] | null,
  random: () => number = Math.random,
): Destination[] {
  const out = [...existing]
  const near = () => out.filter((s) => distanceMeters(player, s.location) <= COUNT_M).length
  const spaced = (p: LatLng) => out.every((s) => distanceMeters(s.location, p) >= SPACING_M)

  for (let attempt = 0; attempt < ATTEMPTS && near() < NEARBY_MIN_COUNT; attempt++) {
    const raw = offsetPoint(player, SPAWN_MIN_M + random() * (SPAWN_MAX_M - SPAWN_MIN_M), random() * 2 * Math.PI)
    if (ways) {
      const snap = snapToWalkways(raw, ways, SNAP_M)
      if (!snap) continue
      const d = distanceMeters(player, snap.point)
      if (d < NEARBY_MIN_M || d > COUNT_M || !spaced(snap.point)) continue
      out.push(makeSpawn(snap.point, player, snap.way.name, true))
    } else if (spaced(raw)) {
      out.push(makeSpawn(raw, player, undefined, false))
    }
  }
  // Few walkways nearby: rather than show fewer than three, place the rest directly.
  if (ways) return near() < NEARBY_MIN_COUNT ? topUpSpawns(out, player, null, random) : out
  return out
}

function loadSaved(): Destination[] {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(saved) ? (saved as Destination[]) : []
  } catch {
    return []
  }
}

/**
 * Keeps at least three uncollected Scrollies within 50 m of the player, at all times.
 * Collected spawns (and ones the player has walked away from) are replaced with brand-new
 * spawns with new ids, so there's always something new to collect nearby.
 */
export function useNearbySpawns(
  coords: LatLng | null,
  completed: Record<string, unknown>,
  selectedId: string | null,
  stepFree: boolean,
): Destination[] {
  const [spawns, setSpawns] = useState<Destination[]>(loadSaved)
  const [walkways, setWalkways] = useState<WalkwayState | null>(null)
  const source = useMemo(() => createOsmWalkwaySource(), [])
  const walkwaysRef = useRef(walkways)
  walkwaysRef.current = walkways
  const latestFetch = useRef(0)
  useEffect(() => () => void latestFetch.current++, []) // ignore results after unmount

  const lat = coords?.lat
  const lng = coords?.lng

  // Walkways around the player (once, then again after moving away).
  useEffect(() => {
    if (lat === undefined || lng === undefined) return
    const center = { lat, lng }
    const current = walkwaysRef.current
    if (current && distanceMeters(current.center, center) < WALKWAY_REFRESH_M) return
    // Not cancelled when the player moves: only a newer fetch (from 60 m+ away) supersedes it.
    const id = ++latestFetch.current
    setWalkways((prev) => ({ center, ways: prev?.ways ?? null, settled: prev?.settled ?? false }))
    // Slow lookup: stop waiting (place spawns directly) but still use the walkways once they arrive.
    const settle = () => id === latestFetch.current && setWalkways((prev) => ({ center, ways: prev?.ways ?? null, settled: true }))
    const timer = setTimeout(settle, WALKWAY_TIMEOUT_MS)
    source
      .getWalkways(center, WALKWAY_RADIUS_M)
      .then((ways) => id === latestFetch.current && setWalkways({ center, ways, settled: true }))
      .catch(settle)
      .finally(() => clearTimeout(timer))
  }, [lat, lng, source])

  const allowedWays = useMemo(() => {
    const ways = walkways?.ways
    if (!ways) return null
    const rules = { night: isNight(), stepFree }
    return ways.filter((w) => isWalkwayAllowed(w, rules))
  }, [walkways?.ways, stepFree])
  // Only the very first fetch is waited for; refreshes keep using the previous walkways.
  const walkwaysKnown = walkways?.settled === true

  // Drop collected / left-behind spawns and top up to three within 50 m.
  useEffect(() => {
    if (lat === undefined || lng === undefined) return
    const player = { lat, lng }
    setSpawns((current) => {
      const kept = current.filter(
        (s) => !completed[s.id] && (s.id === selectedId || distanceMeters(player, s.location) <= NEARBY_MAX_M),
      )
      // Wait for the first walkway data before placing new ones (falls back to direct placement if it fails).
      const next = walkwaysKnown ? topUpSpawns(kept, player, allowedWays) : kept
      const updated = next.map((s) => ({ ...s, distanceM: Math.round(distanceMeters(player, s.location)) }))
      const same = updated.length === current.length && updated.every((s, i) => s.id === current[i]?.id && s.distanceM === current[i]?.distanceM)
      return same ? current : updated
    })
  }, [lat, lng, completed, selectedId, walkwaysKnown, allowedWays])

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(spawns))
    } catch {
      // storage full or blocked: spawns just won't survive a reload
    }
  }, [spawns])

  return spawns
}
