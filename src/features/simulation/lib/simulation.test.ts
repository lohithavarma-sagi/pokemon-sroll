import { distanceMeters } from '../../map/lib/distance'
import { bearingDeg, buildPath, headingDelta, offsetBy, pointAlong, walkedPart } from './path'
import { pickSpecies, SPECIES } from './scrollies'

const A = { lat: 43.65, lng: -79.38 }
const B = { lat: 43.651, lng: -79.38 } // ~111 m north
const C = { lat: 43.651, lng: -79.379 } // then ~80 m east

describe('path', () => {
  const path = buildPath([A, B, C])

  it('accumulates segment distances', () => {
    expect(path.cum[1]).toBeCloseTo(111, 0)
    expect(path.total).toBeCloseTo(distanceMeters(A, B) + distanceMeters(B, C), 6)
  })

  it('interpolates along segments and reports the heading', () => {
    const mid = pointAlong(path, 55.5)
    expect(mid.point.lat).toBeCloseTo(43.6505, 4)
    expect(mid.bearing).toBeCloseTo(0, 0)
    const onSecond = pointAlong(path, path.cum[1] + 10)
    expect(onSecond.index).toBe(1)
    expect(onSecond.bearing).toBeCloseTo(90, 0)
  })

  it('clamps to the ends', () => {
    expect(pointAlong(path, -5).point).toEqual(A)
    expect(pointAlong(path, 1e9).point).toEqual(C)
  })

  it('returns the walked part up to the current point', () => {
    const part = walkedPart(path, path.cum[1] + 10)
    expect(part).toHaveLength(3)
    expect(part[1]).toEqual(B)
  })
})

describe('geo helpers', () => {
  it('computes bearings', () => {
    expect(bearingDeg(A, B)).toBeCloseTo(0, 0)
    expect(bearingDeg(B, A)).toBeCloseTo(180, 0)
  })

  it('offsets by distance and bearing', () => {
    const p = offsetBy(A, 90, 50)
    expect(distanceMeters(A, p)).toBeCloseTo(50, 0)
    expect(bearingDeg(A, p)).toBeCloseTo(90, 0)
  })

  it('takes the shortest way round for headings', () => {
    expect(headingDelta(350, 10)).toBe(20)
    expect(headingDelta(10, 350)).toBe(-20)
  })
})

describe('pickSpecies', () => {
  it('always returns a roster species and favours commons', () => {
    expect(pickSpecies(() => 0).rarity).toBe('Common')
    expect(pickSpecies(() => 0.9999).rarity).toBe('Rare')
    for (let i = 0; i < 50; i++) expect(SPECIES).toContain(pickSpecies())
  })
})
