import { describe, expect, it } from 'vitest'
import { distanceMeters } from '../map/lib/distance'
import { seededRandom, type Walkway } from '../map/services/spawnProvider'
import { NEARBY_MAX_M, NEARBY_MIN_COUNT, NEARBY_MIN_M, offsetPoint, topUpSpawns } from './useNearbySpawns'

const player = { lat: 43.6525, lng: -79.3835 }
const within = (list: { location: typeof player }[]) => list.filter((s) => distanceMeters(player, s.location) <= NEARBY_MAX_M)

// A small grid of named streets every ~20 m around the player.
const grid: Walkway[] = Array.from({ length: 11 }, (_, i) => {
  const off = (i - 5) * 20
  return {
    id: `way/${i}`,
    name: `Street ${i}`,
    tags: { highway: 'residential' },
    points: [offsetPoint(offsetPoint(player, off, 0), 120, -Math.PI / 2), offsetPoint(offsetPoint(player, off, 0), 120, Math.PI / 2)],
  }
})

describe('topUpSpawns', () => {
  it('places at least three spawns 30–50 m away, spaced apart', () => {
    const spawns = topUpSpawns([], player, grid, seededRandom('a'))
    expect(within(spawns).length).toBeGreaterThanOrEqual(NEARBY_MIN_COUNT)
    for (const s of spawns) {
      const d = distanceMeters(player, s.location)
      expect(d).toBeGreaterThanOrEqual(NEARBY_MIN_M)
      expect(d).toBeLessThanOrEqual(NEARBY_MAX_M)
    }
    for (const a of spawns) for (const b of spawns) if (a !== b) expect(distanceMeters(a.location, b.location)).toBeGreaterThanOrEqual(15)
  })

  it('snaps to walkways when they are known', () => {
    const spawns = topUpSpawns([], player, grid, seededRandom('b'))
    expect(spawns.every((s) => s.name.startsWith('Scrollie spawn · Street'))).toBe(true)
  })

  it('replaces a collected spawn with a brand-new one', () => {
    const first = topUpSpawns([], player, grid, seededRandom('c'))
    const kept = first.slice(1) // first one collected
    const next = topUpSpawns(kept, player, grid, seededRandom('d'))
    expect(within(next).length).toBeGreaterThanOrEqual(NEARBY_MIN_COUNT)
    expect(next.some((s) => s.id === first[0]!.id)).toBe(false)
    expect(new Set(next.map((s) => s.id)).size).toBe(next.length)
  })

  it('still gives three with no walkway data, or with no walkways nearby', () => {
    expect(within(topUpSpawns([], player, null, seededRandom('e'))).length).toBeGreaterThanOrEqual(NEARBY_MIN_COUNT)
    expect(within(topUpSpawns([], player, [], seededRandom('f'))).length).toBeGreaterThanOrEqual(NEARBY_MIN_COUNT)
  })

  it('leaves the list alone when three are already close', () => {
    const three = topUpSpawns([], player, null, seededRandom('g'))
    expect(topUpSpawns(three, player, grid)).toEqual(three)
  })
})
