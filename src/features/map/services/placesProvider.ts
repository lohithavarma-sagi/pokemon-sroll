import type { LatLng, RawPlace } from '../types'
import { overpass, type OverpassElement } from './overpass'

/** Swappable source of nearby places. */
export interface PlacesProvider {
  searchNearby(center: LatLng, radiusM: number): Promise<RawPlace[]>
  /** Extra cache-key part for providers whose results depend on settings or time (e.g. step-free, night). */
  cacheKey?: () => string
}

const RESTRICTED_ACCESS = /^(private|no|customers|permit|delivery)$/

/** OSM tags → the place type names the rest of the app understands. */
export function osmPrimaryType(tags: Record<string, string>): string | null {
  const { leisure, amenity, place, highway } = tags
  if (leisure === 'park' || leisure === 'nature_reserve') return 'park'
  if (leisure === 'dog_park') return 'dog_park'
  if (leisure === 'garden') return 'garden'
  if (leisure === 'playground') return 'playground'
  if (amenity === 'library') return 'library'
  if (amenity === 'community_centre' || amenity === 'arts_centre') return 'community_center'
  if (place === 'square' || (highway === 'pedestrian' && tags.area === 'yes')) return 'plaza'
  if ((highway === 'path' || highway === 'footway') && tags.name) return 'hiking_area'
  return null
}

const FALLBACK_NAMES: Record<string, string> = { playground: 'Playground', dog_park: 'Dog park' }

/** Pure: one Overpass element → RawPlace (or null when it isn't a usable destination). */
export function osmToRawPlace(el: OverpassElement): RawPlace | null {
  const tags = el.tags ?? {}
  const primaryType = osmPrimaryType(tags)
  if (!primaryType) return null
  const lat = el.lat ?? el.center?.lat
  const lon = el.lon ?? el.center?.lon
  if (lat === undefined || lon === undefined) return null // never invent coordinates
  const name = tags.name ?? FALLBACK_NAMES[primaryType]
  if (!name) return null

  const types = [primaryType]
  if (tags.access && RESTRICTED_ACCESS.test(tags.access)) types.push('private')
  if (tags.wheelchair === 'no') types.push('wheelchair_no')
  const closed = tags.disused === 'yes' || tags.abandoned === 'yes' || 'disused:amenity' in tags
  const address = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ')

  return {
    id: `osm:${el.type}/${el.id}`,
    name,
    location: { lat, lng: lon },
    primaryType,
    types,
    editorialSummary: tags.description ?? null,
    businessStatus: closed ? 'CLOSED_PERMANENTLY' : 'OPERATIONAL',
    address: address || null,
  }
}

/** Public destinations from OpenStreetMap via Overpass. Free, no key. */
export function createOsmPlacesProvider(opts: { stepFree?: boolean } = {}): PlacesProvider {
  const stepFree = opts.stepFree ?? false
  return {
    cacheKey: () => `places:${stepFree ? 'stepfree' : 'any'}`,
    async searchNearby(center, radiusM) {
      const a = `around:${Math.round(radiusM)},${center.lat},${center.lng}`
      const query = `[out:json][timeout:25];
(
  nwr(${a})[leisure~"^(park|garden|playground|dog_park|nature_reserve)$"];
  nwr(${a})[amenity~"^(library|community_centre|arts_centre)$"];
  nwr(${a})[place=square];
  way(${a})[highway=pedestrian][area=yes];
  way(${a})[highway~"^(path|footway)$"][name];
);
out center tags;`
      const elements = await overpass(query)
      return elements
        .map(osmToRawPlace)
        .filter((p): p is RawPlace => p !== null && !(stepFree && p.types.includes('wheelchair_no')))
    },
  }
}
