import type { LatLng, RawPlace } from '../types'

/** Swappable source of nearby places (Google today; OSM could be added later). */
export interface PlacesProvider {
  searchNearby(center: LatLng, radiusM: number): Promise<RawPlace[]>
}

/** Public, safe, accessible destination types (Places API (New) Table A). */
export const INCLUDED_TYPES = [
  'park',
  'library',
  'community_center',
  'hiking_area',
  'plaza',
  'botanical_garden',
  'garden',
  'playground',
  'dog_park',
  'city_park',
]

/** Minimal, long-standing types to retry with if the API rejects a newer type. */
const FALLBACK_TYPES = ['park', 'library', 'community_center']

const FIELDS = [
  'id',
  'displayName',
  'location',
  'primaryType',
  'types',
  'editorialSummary',
  'businessStatus',
  'formattedAddress',
]

function toRawPlace(p: google.maps.places.Place): RawPlace | null {
  const loc = p.location
  if (!loc) return null // never invent coordinates
  return {
    id: p.id,
    name: p.displayName ?? '',
    location: { lat: loc.lat(), lng: loc.lng() },
    primaryType: p.primaryType,
    types: p.types ?? [],
    editorialSummary: p.editorialSummary,
    businessStatus: p.businessStatus ?? null,
    address: p.formattedAddress,
  }
}

export function createGooglePlacesProvider(places: google.maps.PlacesLibrary): PlacesProvider {
  async function search(center: LatLng, radiusM: number, includedTypes: string[]) {
    const { places: results } = await places.Place.searchNearby({
      fields: FIELDS,
      // Hard restriction (not a bias): nothing outside the radius is returned.
      locationRestriction: { center, radius: radiusM },
      includedTypes,
      maxResultCount: 20,
      rankPreference: 'DISTANCE',
    })
    return results.map(toRawPlace).filter((p): p is RawPlace => p !== null)
  }

  return {
    async searchNearby(center, radiusM) {
      try {
        return await search(center, radiusM, INCLUDED_TYPES)
      } catch (err) {
        if (String(err).includes('INVALID_ARGUMENT')) return search(center, radiusM, FALLBACK_TYPES)
        throw err
      }
    },
  }
}
