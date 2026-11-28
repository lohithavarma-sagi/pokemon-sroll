import { distanceMeters } from '../lib/distance'
import type { LatLng } from '../types'
import {
  createSpawnProvider,
  isNight,
  isWalkwayAllowed,
  type SpawnRules,
  seededRandom,
  snapToWalkways,
  spawnCandidates,
  todayKey,
  type Walkway,
  type WalkwaySource,
} from './spawnProvider'

const CENTER: LatLng = { lat: 43.6532, lng: -79.3832 }
const DAY = '2026-11-28'
const DAYTIME: SpawnRules = { night: false, stepFree: false }

describe('spawnCandidates', () => {
  it('is deterministic for the same place and day', () => {
    expect(spawnCandidates(CENTER, 250, DAY)).toEqual(spawnCandidates(CENTER, 250, DAY))
  })

  it('keeps spawns stable as the user moves (same cell, same spawn)', () => {
    const a = spawnCandidates(CENTER, 250, DAY)
    const moved = { lat: CENTER.lat + 0.0005, lng: CENTER.lng } // ~55 m north
    const b = spawnCandidates(moved, 250, DAY)
    const shared = a.filter((c) => b.some((d) => d.id === c.id))
    expect(shared.length).toBeGreaterThan(0)
    for (const c of shared) expect(b.find((d) => d.id === c.id)!.point).toEqual(c.point)
  })

  it('moves spawns to new spots on a new day', () => {
    const today = spawnCandidates(CENTER, 250, DAY).map((c) => c.point)
    const tomorrow = spawnCandidates(CENTER, 250, '2026-11-29').map((c) => c.point)
    expect(tomorrow).not.toEqual(today)
  })

  it('only returns points inside the radius and not right on top of the user', () => {
    for (const r of [100, 250, 500]) {
      for (const c of spawnCandidates(CENTER, r, DAY)) {
        const d = distanceMeters(CENTER, c.point)
        expect(d).toBeLessThanOrEqual(r)
        expect(d).toBeGreaterThanOrEqual(40)
      }
    }
  })

  it('spreads spawns across the area, scaling with radius', () => {
    expect(spawnCandidates(CENTER, 500, DAY).length).toBeGreaterThan(spawnCandidates(CENTER, 100, DAY).length * 5)
  })
})

describe('snapToWalkways', () => {
  // An east-west street through CENTER.
  const street: Walkway = {
    id: 'way/1',
    name: 'Queen St W',
    points: [
      { lat: CENTER.lat, lng: CENTER.lng - 0.01 },
      { lat: CENTER.lat, lng: CENTER.lng + 0.01 },
    ],
  }

  it('moves a nearby point onto the walkway', () => {
    const p = { lat: CENTER.lat + 0.0002, lng: CENTER.lng } // ~22 m north of the street
    const snap = snapToWalkways(p, [street], 40)!
    expect(snap.way.name).toBe('Queen St W')
    expect(snap.point.lat).toBeCloseTo(CENTER.lat, 6)
    expect(snap.point.lng).toBeCloseTo(CENTER.lng, 6)
  })

  it('drops points with no walkway close enough', () => {
    const p = { lat: CENTER.lat + 0.001, lng: CENTER.lng } // ~111 m away
    expect(snapToWalkways(p, [street], 40)).toBeNull()
  })
})

describe('createSpawnProvider', () => {
  /** A dense grid of streets every ~50 m so most candidates can snap. */
  function gridSource(name?: string, tags: Record<string, string> = { highway: 'residential' }): WalkwaySource & { calls: number } {
    const ways: Walkway[] = []
    for (let i = -12; i <= 12; i++) {
      const dLat = i * 0.00045
      const dLng = i * 0.00062
      ways.push({ id: `h${i}`, name, tags, points: [{ lat: CENTER.lat + dLat, lng: CENTER.lng - 0.01 }, { lat: CENTER.lat + dLat, lng: CENTER.lng + 0.01 }] })
      ways.push({ id: `v${i}`, name, tags, points: [{ lat: CENTER.lat - 0.01, lng: CENTER.lng + dLng }, { lat: CENTER.lat + 0.01, lng: CENTER.lng + dLng }] })
    }
    const s = {
      calls: 0,
      async getWalkways() {
        s.calls++
        return ways
      },
    }
    return s
  }

  it('returns spawns on walkways inside the radius, named after the street', async () => {
    const provider = createSpawnProvider(gridSource('Queen St W'), { dateKey: () => DAY, rules: () => DAYTIME })
    const places = await provider.searchNearby(CENTER, 250)
    expect(places.length).toBeGreaterThan(0)
    expect(places.length).toBeLessThanOrEqual(16)
    for (const p of places) {
      const d = distanceMeters(CENTER, p.location)
      expect(d).toBeLessThanOrEqual(250)
      expect(d).toBeGreaterThanOrEqual(40)
      expect(p.types).toEqual(['scrollie_spawn'])
      expect(p.name).toBe('Scrollie spawn · Queen St W')
    }
  })

  it('never places two spawns on top of each other', async () => {
    const places = await createSpawnProvider(gridSource(), { dateKey: () => DAY, rules: () => DAYTIME }).searchNearby(CENTER, 500)
    for (let i = 0; i < places.length; i++)
      for (let j = i + 1; j < places.length; j++)
        expect(distanceMeters(places[i].location, places[j].location)).toBeGreaterThanOrEqual(15)
  })

  it('names unnamed sidewalks and lit paths generically', async () => {
    const [a] = await createSpawnProvider(gridSource(undefined, { highway: 'footway', footway: 'sidewalk' }), { dateKey: () => DAY, rules: () => DAYTIME }).searchNearby(CENTER, 250)
    expect(a.name).toBe('Scrollie spawn · a sidewalk')
    const [b] = await createSpawnProvider(gridSource(undefined, { highway: 'path', lit: 'yes' }), { dateKey: () => DAY, rules: () => DAYTIME }).searchNearby(CENTER, 250)
    expect(b.name).toBe('Scrollie spawn · a lit path')
  })

  it('never spawns on isolated paths (unlit, unnamed footpaths)', async () => {
    const lonely = gridSource(undefined, { highway: 'path' })
    expect(await createSpawnProvider(lonely, { dateKey: () => DAY, rules: () => DAYTIME }).searchNearby(CENTER, 250)).toEqual([])
  })

  it('after dark, only uses lit ways', async () => {
    const night = { night: true, stepFree: false }
    const unlit = gridSource('Dark Lane', { highway: 'residential', lit: 'no' })
    expect(await createSpawnProvider(unlit, { dateKey: () => DAY, rules: () => night }).searchNearby(CENTER, 250)).toEqual([])
    const lit = gridSource('Bright St', { highway: 'residential', lit: 'yes' })
    expect((await createSpawnProvider(lit, { dateKey: () => DAY, rules: () => night }).searchNearby(CENTER, 250)).length).toBeGreaterThan(0)
  })

  it('step-free mode skips steps', async () => {
    const steps = gridSource('Hill Steps', { highway: 'steps' })
    expect(await createSpawnProvider(steps, { dateKey: () => DAY, rules: () => ({ night: false, stepFree: true }) }).searchNearby(CENTER, 250)).toEqual([])
  })

  it('includes the rules in its cache key so results never mix', () => {
    const src = gridSource()
    const a = createSpawnProvider(src, { dateKey: () => DAY, rules: () => DAYTIME }).cacheKey!()
    const b = createSpawnProvider(src, { dateKey: () => DAY, rules: () => ({ night: false, stepFree: true }) }).cacheKey!()
    const c = createSpawnProvider(src, { dateKey: () => DAY, rules: () => ({ night: true, stepFree: false }) }).cacheKey!()
    expect(new Set([a, b, c]).size).toBe(3)
  })

  it('drops everything when there are no public walkways', async () => {
    const empty: WalkwaySource = { getWalkways: async () => [] }
    expect(await createSpawnProvider(empty, { dateKey: () => DAY, rules: () => DAYTIME }).searchNearby(CENTER, 250)).toEqual([])
  })

  it('makes a single walkway request per search', async () => {
    const s = gridSource()
    await createSpawnProvider(s, { dateKey: () => DAY, rules: () => DAYTIME }).searchNearby(CENTER, 500)
    expect(s.calls).toBe(1)
  })
})

describe('helpers', () => {
  it('formats the local date', () => {
    expect(todayKey(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
  it('seeds reproducibly', () => {
    const a = seededRandom('x')
    const b = seededRandom('x')
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })
})

describe('isWalkwayAllowed', () => {
  const way = (tags: Record<string, string>, name?: string): Walkway => ({ id: 'w', name, tags, points: [] })
  const night: SpawnRules = { night: true, stepFree: false }
  const stepFree: SpawnRules = { night: false, stepFree: true }

  it('allows ordinary streets by day', () => {
    expect(isWalkwayAllowed(way({ highway: 'residential' }), DAYTIME)).toBe(true)
    expect(isWalkwayAllowed(way({ highway: 'pedestrian' }), DAYTIME)).toBe(true)
  })
  it('allows paths only when lit, named or a sidewalk', () => {
    expect(isWalkwayAllowed(way({ highway: 'path' }), DAYTIME)).toBe(false)
    expect(isWalkwayAllowed(way({ highway: 'service' }), DAYTIME)).toBe(false) // back alleys
    expect(isWalkwayAllowed(way({ highway: 'path', lit: 'yes' }), DAYTIME)).toBe(true)
    expect(isWalkwayAllowed(way({ highway: 'footway' }, 'Riverside Walk'), DAYTIME)).toBe(true)
    expect(isWalkwayAllowed(way({ highway: 'footway', footway: 'sidewalk' }), DAYTIME)).toBe(true)
  })
  it('at night requires lighting on paths and rejects explicitly unlit streets', () => {
    expect(isWalkwayAllowed(way({ highway: 'footway' }, 'Riverside Walk'), night)).toBe(false)
    expect(isWalkwayAllowed(way({ highway: 'footway', lit: 'yes' }), night)).toBe(true)
    expect(isWalkwayAllowed(way({ highway: 'residential', lit: 'no' }), night)).toBe(false)
    expect(isWalkwayAllowed(way({ highway: 'residential' }), night)).toBe(true)
  })
  it('step-free rejects steps, rough surfaces, steep slopes and wheelchair=no', () => {
    expect(isWalkwayAllowed(way({ highway: 'steps', lit: 'yes' }), stepFree)).toBe(false)
    expect(isWalkwayAllowed(way({ highway: 'residential', surface: 'gravel' }), stepFree)).toBe(false)
    expect(isWalkwayAllowed(way({ highway: 'residential', incline: '12%' }), stepFree)).toBe(false)
    expect(isWalkwayAllowed(way({ highway: 'residential', wheelchair: 'no' }), stepFree)).toBe(false)
    expect(isWalkwayAllowed(way({ highway: 'residential', surface: 'asphalt', incline: '3%' }), stepFree)).toBe(true)
  })
  it('treats 8 pm to 6 am as night', () => {
    expect(isNight(new Date(2026, 0, 1, 21))).toBe(true)
    expect(isNight(new Date(2026, 0, 1, 5))).toBe(true)
    expect(isNight(new Date(2026, 0, 1, 12))).toBe(false)
  })
})
