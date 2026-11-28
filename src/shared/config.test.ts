import { GOOGLE_MAPS_API_KEY, resolveMapProvider } from './config'

describe('resolveMapProvider', () => {
  beforeEach(() => localStorage.clear())

  it('?map=osm always switches to OpenStreetMap and is remembered', () => {
    expect(resolveMapProvider('?map=osm')).toBe('osm')
    expect(resolveMapProvider('')).toBe('osm')
  })

  it('uses Google only when a key is configured', () => {
    expect(resolveMapProvider('?map=google')).toBe(GOOGLE_MAPS_API_KEY ? 'google' : 'osm')
  })
})
