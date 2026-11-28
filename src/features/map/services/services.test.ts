import type { RawPlace } from '../types'
import { cacheKey, createTtlCache } from './cache'
import { isSuitable, toDestinations } from './destinationFilter'

const USER = { lat: 43.65, lng: -79.38 }

function place(overrides: Partial<RawPlace> & { id: string }): RawPlace {
  return {
    name: `Place ${overrides.id}`,
    location: USER,
    primaryType: 'park',
    types: ['park', 'point_of_interest'],
    businessStatus: 'OPERATIONAL',
    ...overrides,
  }
}

describe('isSuitable', () => {
  it('accepts an operational public park', () => {
    expect(isSuitable(place({ id: 'a' }))).toBe(true)
  })
  it('rejects closed places', () => {
    expect(isSuitable(place({ id: 'a', businessStatus: 'CLOSED_PERMANENTLY' }))).toBe(false)
    expect(isSuitable(place({ id: 'a', businessStatus: 'CLOSED_TEMPORARILY' }))).toBe(false)
  })
  it('rejects restricted or private types', () => {
    expect(isSuitable(place({ id: 'a', primaryType: 'school', types: ['school'] }))).toBe(false)
    expect(isSuitable(place({ id: 'a', types: ['park', 'military_base'] }))).toBe(false)
    expect(isSuitable(place({ id: 'a', primaryType: 'golf_course', types: ['golf_course'] }))).toBe(false)
  })
  it('rejects nameless places', () => {
    expect(isSuitable(place({ id: 'a', name: '  ' }))).toBe(false)
  })
})

describe('toDestinations', () => {
  const near = place({ id: 'near', location: { lat: 43.6505, lng: -79.38 } }) // ~56 m
  const mid = place({ id: 'mid', location: { lat: 43.6515, lng: -79.38 }, primaryType: 'library', types: ['library'] }) // ~167 m
  const far = place({ id: 'far', location: { lat: 43.655, lng: -79.38 } }) // ~556 m

  it('drops anything outside the radius and sorts closest first', () => {
    const out = toDestinations([far, mid, near], USER, 250)
    expect(out.map((d) => d.id)).toEqual(['near', 'mid'])
    expect(out[0].distanceM).toBeLessThan(out[1].distanceM)
  })

  it('keeps the provider coordinates unchanged', () => {
    const [d] = toDestinations([near], USER, 250)
    expect(d.location).toEqual(near.location)
  })

  it('maps categories and falls back to a generic description', () => {
    const [n, m] = toDestinations([near, mid], USER, 500)
    expect(n.category).toBe('park')
    expect(m.category).toBe('library')
    expect(m.description).toMatch(/library/i)
  })

  it('uses the editorial summary when present', () => {
    const [d] = toDestinations([{ ...near, editorialSummary: 'Leafy park with a pond.' }], USER, 250)
    expect(d.description).toBe('Leafy park with a pond.')
  })

  it('de-duplicates by id and filters unsuitable places', () => {
    const closed = place({ id: 'closed', businessStatus: 'CLOSED_PERMANENTLY' })
    expect(toDestinations([near, near, closed], USER, 250).map((d) => d.id)).toEqual(['near'])
  })
})

describe('cache', () => {
  it('rounds nearby coordinates to the same key and separates radii', () => {
    expect(cacheKey({ lat: 43.65012, lng: -79.38004 }, 250)).toBe(cacheKey({ lat: 43.65031, lng: -79.37981 }, 250))
    expect(cacheKey(USER, 250)).not.toBe(cacheKey(USER, 500))
  })

  it('expires entries after the TTL', () => {
    let t = 0
    const cache = createTtlCache<number>({ ttlMs: 1000, now: () => t })
    cache.set('k', 1)
    t = 999
    expect(cache.get('k')).toBe(1)
    t = 1001
    expect(cache.get('k')).toBeUndefined()
  })

  it('reads back from storage across instances', () => {
    const a = createTtlCache<string[]>({ ttlMs: 60_000, storage: sessionStorage })
    a.set('x', ['hi'])
    const b = createTtlCache<string[]>({ ttlMs: 60_000, storage: sessionStorage })
    expect(b.get('x')).toEqual(['hi'])
  })
})
