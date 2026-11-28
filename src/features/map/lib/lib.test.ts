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
  const dest = { id: 'ChIJabc', location: { lat: 43.66, lng: -79.39 } } as Destination

  it('builds a Google Maps walking URL with origin and place id', () => {
    const url = new URL(buildWalkingDirectionsUrl({ lat: 43.65, lng: -79.38 }, dest))
    expect(url.origin + url.pathname).toBe('https://www.google.com/maps/dir/')
    expect(url.searchParams.get('api')).toBe('1')
    expect(url.searchParams.get('origin')).toBe('43.65,-79.38')
    expect(url.searchParams.get('destination')).toBe('43.66,-79.39')
    expect(url.searchParams.get('destination_place_id')).toBe('ChIJabc')
    expect(url.searchParams.get('travelmode')).toBe('walking')
  })

  it('omits origin when unknown', () => {
    expect(new URL(buildWalkingDirectionsUrl(null, dest)).searchParams.has('origin')).toBe(false)
  })
})

describe('isWithinArrivalRadius', () => {
  const dest = { lat: 43.65, lng: -79.38 }
  it('accepts a user within the base radius', () => {
    expect(isWithinArrivalRadius({ lat: 43.6502, lng: -79.38 }, dest, 0)).toBe(true) // ~22 m
  })
  it('rejects a user well outside', () => {
    expect(isWithinArrivalRadius({ lat: 43.651, lng: -79.38 }, dest, 0)).toBe(false) // ~111 m
  })
  it('adds GPS accuracy but caps it', () => {
    expect(isWithinArrivalRadius({ lat: 43.6006, lng: -79.38 }, dest, 5000)).toBe(false)
    expect(isWithinArrivalRadius({ lat: 43.6005, lng: -79.38 }, dest, 0)).toBe(false)
    expect(isWithinArrivalRadius({ lat: 43.6505, lng: -79.38 }, dest, 30)).toBe(true) // ~56 m vs 65 m
  })
})
