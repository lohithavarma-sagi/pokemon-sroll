/**
 * Random Scrollie spawns.
 *
 * Instead of sending everyone to the same well-known landmarks, Scrollies
 * spawn at random spots anywhere inside the user's radius. To keep that safe
 * and fair:
 *
 * - Deterministic grid: the world is split into ~100 m cells. Each cell may
 *   hold one spawn at a pseudo-random point, seeded by the cell and the date.
 *   Spawns therefore stay put while you walk (re-searching finds the same
 *   ones), are the same for everyone, and move every day.
 * - Snapped to public walkways: every random point is moved to the nearest
 *   public walkway from OpenStreetMap. Motorways, private ways and driveways
 *   are never used, so spawns stay off private property, out of water and out
 *   of buildings. Points with no walkway nearby are dropped.
 * - Not isolated (see isWalkwayAllowed): streets are fine; footpaths need to be
 *   lit, named or a sidewalk. After dark only lit spots count. A step-free
 *   option also skips steps, rough surfaces and steep slopes.
 * - Never on top of you: spawns closer than MIN_DISTANCE_M to the search
 *   centre are skipped, so arrival always needs an actual walk.
 */
import { distanceMeters } from '../lib/distance'
import type { LatLng, RawPlace } from '../types'
import { overpass } from './overpass'
import type { PlacesProvider } from './placesProvider'

export const SPAWN_TYPE = 'scrollie_spawn'

const M_PER_DEG_LAT = 111_320
export const CELL_M = 100
const SPAWN_CHANCE = 0.7
const MIN_DISTANCE_M = 40
const SNAP_RADIUS_M = 40
/** Two spawns snapped closer than this are treated as one. */
const DEDUPE_M = 15
const MAX_RESULTS = 16

export interface Walkway {
  id: string
  name?: string
  points: LatLng[]
  /** OSM tags, used by the safety and accessibility rules. */
  tags?: Record<string, string>
}

/** Rules for where spawns may appear. */
export interface SpawnRules {
  /** After dark, only lit or street-level spots. */
  night: boolean
  /** Skip steps and rough surfaces (for wheelchairs, prams, mobility aids). */
  stepFree: boolean
}

/** Streets with houses, shops or traffic: rarely isolated. */
const STREET = new Set(['residential', 'living_street', 'pedestrian', 'unclassified', 'tertiary', 'secondary'])
/** Paths are only used when something says people are around (lit, named, or a sidewalk/crossing). */
const PATHLIKE = new Set(['footway', 'path', 'cycleway', 'steps', 'service'])
const ROUGH = /^(dirt|earth|ground|grass|gravel|fine_gravel|pebblestone|sand|mud|unpaved|compacted|woodchips|rock)$/

/**
 * Pure: may a spawn be placed on this walkway?
 * - Avoid isolated spots: streets are fine; footpaths, cycleways and service alleys need to be lit,
 *   named, or a sidewalk/crossing. Unlit, unnamed paths (e.g. through woods) are never used.
 * - At night: only lit ways, or streets that aren't explicitly unlit.
 * - Step-free: no steps, no rough surfaces, nothing marked wheelchair=no.
 */
export function isWalkwayAllowed(way: Walkway, rules: SpawnRules): boolean {
  const t = way.tags ?? {}
  const hw = t.highway
  const lit = t.lit === 'yes' || t.lit === 'automatic' || t.lit === '24/7'
  if (rules.stepFree) {
    if (hw === 'steps' || t.wheelchair === 'no' || (t.surface && ROUGH.test(t.surface))) return false
    if (Math.abs(parseFloat(t.incline ?? '')) > 8) return false // steeper than 8%
  }
  if (hw && STREET.has(hw)) return rules.night ? t.lit !== 'no' : true
  if (!hw || PATHLIKE.has(hw)) {
    const sidewalk = t.footway === 'sidewalk' || t.footway === 'crossing'
    if (rules.night) return lit
    return lit || sidewalk || Boolean(way.name)
  }
  return false
}

/** Local time is "night" between 8 pm and 6 am. */
export function isNight(d = new Date()): boolean {
  const h = d.getHours()
  return h >= 20 || h < 6
}

/** Public, walkable ways around a point. */
export interface WalkwaySource {
  getWalkways(center: LatLng, radiusM: number): Promise<Walkway[]>
}

export interface SpawnCandidate {
  id: string
  cell: string
  point: LatLng
  /** Seeded tiebreaker used to pick a spread-out subset in large radii. */
  order: number
}

/** Local calendar date, e.g. "2026-11-28". Spawns rotate when it changes. */
export function todayKey(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Small, fast, seedable PRNG (mulberry32) over a string hash (FNV-1a). */
export function seededRandom(seed: string): () => number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Pure: the day's raw spawn points inside the radius (before snapping). */
export function spawnCandidates(center: LatLng, radiusM: number, dateKey: string): SpawnCandidate[] {
  const out: SpawnCandidate[] = []
  const cellDegLat = CELL_M / M_PER_DEG_LAT
  const yMin = Math.floor((center.lat - radiusM / M_PER_DEG_LAT) / cellDegLat)
  const yMax = Math.floor((center.lat + radiusM / M_PER_DEG_LAT) / cellDegLat)
  for (let cy = yMin; cy <= yMax; cy++) {
    const rowLat = (cy + 0.5) * cellDegLat
    const mPerDegLng = M_PER_DEG_LAT * Math.cos((rowLat * Math.PI) / 180)
    const cellDegLng = CELL_M / mPerDegLng
    const xMin = Math.floor((center.lng - radiusM / mPerDegLng) / cellDegLng)
    const xMax = Math.floor((center.lng + radiusM / mPerDegLng) / cellDegLng)
    for (let cx = xMin; cx <= xMax; cx++) {
      const cell = `${cx}:${cy}`
      const rand = seededRandom(`${dateKey}:${cell}`)
      if (rand() > SPAWN_CHANCE) continue
      const point = { lat: (cy + rand()) * cellDegLat, lng: (cx + rand()) * cellDegLng }
      const d = distanceMeters(center, point)
      if (d > radiusM || d < MIN_DISTANCE_M) continue
      out.push({ id: `spawn:${dateKey}:${cell}`, cell, point, order: rand() })
    }
  }
  return out
}

/** Pure: nearest point on any walkway within maxM metres of p, or null. */
export function snapToWalkways(p: LatLng, ways: Walkway[], maxM: number): { point: LatLng; way: Walkway } | null {
  // Local planar metres around p: accurate enough at walking scale.
  const kx = M_PER_DEG_LAT * Math.cos((p.lat * Math.PI) / 180)
  const ky = M_PER_DEG_LAT
  const toXY = (q: LatLng) => [(q.lng - p.lng) * kx, (q.lat - p.lat) * ky] as const
  let best: { d2: number; x: number; y: number; way: Walkway } | null = null
  for (const way of ways) {
    for (let i = 1; i < way.points.length; i++) {
      const [ax, ay] = toXY(way.points[i - 1]!)
      const [bx, by] = toXY(way.points[i]!)
      const dx = bx - ax
      const dy = by - ay
      const len2 = dx * dx + dy * dy
      const t = len2 > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0
      const x = ax + dx * t
      const y = ay + dy * t
      const d2 = x * x + y * y
      if (!best || d2 < best.d2) best = { d2, x, y, way }
    }
  }
  if (!best || best.d2 > maxM * maxM) return null
  return { point: { lat: p.lat + best.y / ky, lng: p.lng + best.x / kx }, way: best.way }
}

/** Spawns as a PlacesProvider, so the map, filter, cache and UI work unchanged. */
export function createSpawnProvider(
  source: WalkwaySource,
  opts: { dateKey?: () => string; maxResults?: number; rules?: () => SpawnRules } = {},
): PlacesProvider {
  const dateKey = opts.dateKey ?? (() => todayKey())
  const maxResults = opts.maxResults ?? MAX_RESULTS
  const rules = opts.rules ?? (() => ({ night: isNight(), stepFree: false }))

  return {
    // Results depend on the day and the rules, so cached results must too.
    cacheKey: () => {
      const r = rules()
      return `spawns:${dateKey()}:${r.night ? 'night' : 'day'}:${r.stepFree ? 'stepfree' : 'any'}`
    },
    async searchNearby(center, radiusM) {
      const candidates = spawnCandidates(center, radiusM, dateKey()).sort((a, b) => a.order - b.order)
      if (candidates.length === 0) return []
      const r = rules()
      const ways = (await source.getWalkways(center, radiusM + SNAP_RADIUS_M)).filter((w) => isWalkwayAllowed(w, r))

      const places: RawPlace[] = []
      // Large radii have many cells: take a seeded, spread-out subset rather than only the nearest.
      for (const c of candidates) {
        const snap = snapToWalkways(c.point, ways, SNAP_RADIUS_M)
        if (!snap) continue
        const d = distanceMeters(center, snap.point)
        if (d > radiusM || d < MIN_DISTANCE_M) continue
        if (places.some((p) => distanceMeters(p.location, snap.point) < DEDUPE_M)) continue
        const t = snap.way.tags ?? {}
        const where = snap.way.name ?? (t.footway === 'sidewalk' ? 'a sidewalk' : t.footway === 'crossing' ? 'a crossing' : 'a lit path')
        const lit = t.lit === 'yes' || t.lit === 'automatic' || t.lit === '24/7'
        places.push({
          id: c.id,
          name: `Scrollie spawn · ${where}`,
          location: snap.point, // a point on a real, public OSM walkway
          primaryType: SPAWN_TYPE,
          types: [SPAWN_TYPE],
          editorialSummary: `A wild Scrollie is hiding ${lit ? 'on a lit, public' : 'on a public'} ${STREET.has(t.highway ?? '') ? 'street' : 'walkway'}${
            r.stepFree ? ', reachable without steps' : ''
          }. Spawns move to new spots every day.`,
          businessStatus: null,
          address: snap.way.name ?? null,
        })
        if (places.length >= maxResults) break
      }
      return places
    },
  }
}

/** Public walkable ways from OpenStreetMap (no motorways, private ways or driveways). */
export function createOsmWalkwaySource(): WalkwaySource {
  return {
    async getWalkways(center, radiusM) {
      const query = `[out:json][timeout:25];
way(around:${Math.round(radiusM)},${center.lat},${center.lng})
  [highway~"^(footway|pedestrian|path|living_street|residential|unclassified|tertiary|secondary|cycleway|steps|service)$"]
  ["access"!~"^(private|no|customers|delivery)$"]
  ["foot"!~"^(no|private)$"]
  ["service"!~"^(driveway|parking_aisle|drive-through)$"];
out geom tags;`
      const elements = await overpass(query)
      return elements
        .filter((e) => e.geometry && e.geometry.length > 1)
        .map((e) => ({
          id: `way/${e.id}`,
          name: e.tags?.name,
          tags: e.tags,
          points: e.geometry!.map((g) => ({ lat: g.lat, lng: g.lon })),
        }))
    },
  }
}
