import { isWithinArrivalRadius } from './arrival'
import { categorize } from './categories'
import { buildWalkingDirectionsUrl } from './directions'
import { distanceMeters, formatDistance, walkingMinutes } from './distance'
import type { Destination } from '../types'

describe('distanceMeters', () => {
  it('is zero for the same point', () => {
    expect(distanceMeters({ lat: 43.65, lng: -79.38 }, { lat: 43.65, lng: -79.38 })).toBe(0)
  })

  it('matches a known distance (1° latitude ≈ 111.2 km)', () => {
    expect(distanceMeters({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111_195, -2)
  })

  it('handles short distances accurately (~0.001° lat ≈ 111 m)', () => {
    expect(distanceMeters({ lat: 43.65, lng: -79.38 }, { lat: 43.651, lng: -79.38 })).toBeCloseTo(111, 0)
  })
})

describe('formatting', () => {
  it('formats metres and kilometres', () => {
    expect(formatDistance(183)).toBe('185 m')
    expect(formatDistance(1530)).toBe('1.5 km')
  })

  it('never shows less than one minute', () => {
    expect(walkingMinutes(10)).toBe(1)
    expect(walkingMinutes(240)).toBe(3)
  })
})

describe('categorize', () => {
  it('prefers the primary type', () => {
    expect(categorize('library', ['park'])).toBe('library')
  })
  it('falls back to secondary types, then other', () => {
    expect(categorize('tourist_attraction', ['plaza'])).toBe('square')
    expect(categorize(null, ['establishment'])).toBe('other')
  })
})

describe('buildWalkingDirectionsUrl', () => {
  const dest = { id: 'spawn:1', location: { lat: 43.66, lng: -79.39 } } as Destination

  it('builds an OpenStreetMap walking directions URL', () => {
    const url = new URL(buildWalkingDirectionsUrl({ lat: 43.65, lng: -79.38 }, dest))
    expect(url.origin + url.pathname).toBe('https://www.openstreetmap.org/directions')
    expect(url.searchParams.get('engine')).toBe('fossgis_osrm_foot')
    expect(url.searchParams.get('route')).toBe('43.65,-79.38;43.66,-79.39')
  })

  it('leaves the origin blank when unknown', () => {
    expect(new URL(buildWalkingDirectionsUrl(null, dest)).searchParams.get('route')).toBe(';43.66,-79.39')
  })
})

describe('isWithinArrivalRadius', () => {
  const dest = { lat: 43.65, lng: -79.38 }
  it('accepts a user within the base radius', () => {
    expect(isWithinArrivalRadius({ lat: 43.6501, lng: -79.38 }, dest, 0)).toBe(true) // ~11 m vs 15 m
  })
  it('rejects a user well outside', () => {
    expect(isWithinArrivalRadius({ lat: 43.651, lng: -79.38 }, dest, 0)).toBe(false) // ~111 m
  })
  it('adds GPS accuracy but caps it', () => {
    expect(isWithinArrivalRadius({ lat: 43.6006, lng: -79.38 }, dest, 5000)).toBe(false)
    expect(isWithinArrivalRadius({ lat: 43.6005, lng: -79.38 }, dest, 0)).toBe(false)
    expect(isWithinArrivalRadius({ lat: 43.6502, lng: -79.38 }, dest, 30)).toBe(true) // ~22 m vs 15 + 12 m
    expect(isWithinArrivalRadius({ lat: 43.6503, lng: -79.38 }, dest, 30)).toBe(false) // ~33 m: allowance capped at 12 m
  })
})
