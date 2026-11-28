import { toDestinations } from './destinationFilter'
import { osmPrimaryType, osmToRawPlace } from './placesProvider'

describe('osmPrimaryType', () => {
  it('maps public destination tags', () => {
    expect(osmPrimaryType({ leisure: 'park' })).toBe('park')
    expect(osmPrimaryType({ amenity: 'library' })).toBe('library')
    expect(osmPrimaryType({ amenity: 'community_centre' })).toBe('community_center')
    expect(osmPrimaryType({ place: 'square' })).toBe('plaza')
    expect(osmPrimaryType({ highway: 'pedestrian', area: 'yes' })).toBe('plaza')
    expect(osmPrimaryType({ highway: 'path', name: 'Ravine Trail' })).toBe('hiking_area')
  })
  it('ignores everything else', () => {
    expect(osmPrimaryType({ amenity: 'cafe' })).toBeNull()
    expect(osmPrimaryType({ highway: 'path' })).toBeNull() // unnamed path is not a destination
  })
})

describe('osmToRawPlace', () => {
  it('uses the element coordinates (node) or centre (way)', () => {
    const node = osmToRawPlace({ type: 'node', id: 1, lat: 43.6, lon: -79.3, tags: { amenity: 'library', name: 'Lillian H. Smith' } })
    expect(node).toMatchObject({ id: 'osm:node/1', name: 'Lillian H. Smith', location: { lat: 43.6, lng: -79.3 }, primaryType: 'library' })
    const way = osmToRawPlace({ type: 'way', id: 2, center: { lat: 43.61, lon: -79.31 }, tags: { leisure: 'park', name: 'Grange Park' } })
    expect(way?.location).toEqual({ lat: 43.61, lng: -79.31 })
  })

  it('skips places without coordinates or a name (except playgrounds)', () => {
    expect(osmToRawPlace({ type: 'way', id: 3, tags: { leisure: 'park', name: 'X' } })).toBeNull()
    expect(osmToRawPlace({ type: 'node', id: 4, lat: 1, lon: 1, tags: { leisure: 'park' } })).toBeNull()
    expect(osmToRawPlace({ type: 'node', id: 5, lat: 1, lon: 1, tags: { leisure: 'playground' } })?.name).toBe('Playground')
  })

  it('marks private and disused places so the filter drops them', () => {
    const user = { lat: 43.6, lng: -79.3 }
    const priv = osmToRawPlace({ type: 'node', id: 6, lat: 43.6001, lon: -79.3, tags: { leisure: 'garden', name: 'Back garden', access: 'private' } })!
    const disused = osmToRawPlace({ type: 'node', id: 7, lat: 43.6001, lon: -79.3, tags: { amenity: 'library', name: 'Old Library', disused: 'yes' } })!
    const ok = osmToRawPlace({ type: 'node', id: 8, lat: 43.6001, lon: -79.3, tags: { leisure: 'park', name: 'Open Park' } })!
    expect(toDestinations([priv, disused, ok], user, 250).map((d) => d.name)).toEqual(['Open Park'])
  })
})
