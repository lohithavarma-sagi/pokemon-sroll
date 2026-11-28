import { CATEGORY_INFO, categorize } from '../lib/categories'
import { distanceMeters } from '../lib/distance'
import type { Destination, LatLng, RawPlace } from '../types'

/**
 * Types that make a place unsuitable: private, restricted, access-controlled
 * or not a sensible walking destination.
 */
export const EXCLUDED_TYPES = new Set([
  'school',
  'primary_school',
  'secondary_school',
  'preschool',
  'university',
  'military_base',
  'prison',
  'police',
  'courthouse',
  'embassy',
  'local_government_office',
  'government_office',
  'cemetery',
  'funeral_home',
  'golf_course',
  'lodging',
  'apartment_building',
  'apartment_complex',
  'housing_complex',
  'private_guest_room',
  'night_club',
  'bar',
  'casino',
  'parking',
  'gas_station',
  'private',
])

export function isSuitable(place: RawPlace): boolean {
  if (place.businessStatus && place.businessStatus !== 'OPERATIONAL') return false
  if (place.primaryType && EXCLUDED_TYPES.has(place.primaryType)) return false
  if (place.types.some((t) => EXCLUDED_TYPES.has(t))) return false
  if (!Number.isFinite(place.location.lat) || !Number.isFinite(place.location.lng)) return false
  return place.name.trim().length > 0
}

/**
 * Filter raw provider results into suitable destinations within `radiusM` of
 * the user, sorted closest first. Coordinates are always the provider's own.
 */
export function toDestinations(places: RawPlace[], user: LatLng, radiusM: number): Destination[] {
  const seen = new Set<string>()
  const out: Destination[] = []
  for (const p of places) {
    if (seen.has(p.id) || !isSuitable(p)) continue
    const distanceM = distanceMeters(user, p.location)
    if (distanceM > radiusM) continue // second guard on top of the provider's restriction
    seen.add(p.id)
    const category = categorize(p.primaryType, p.types)
    out.push({
      id: p.id,
      name: p.name.trim(),
      location: p.location,
      category,
      types: p.types,
      description: p.editorialSummary?.trim() || CATEGORY_INFO[category].blurb,
      address: p.address ?? undefined,
      distanceM,
    })
  }
  return out.sort((a, b) => a.distanceM - b.distanceM)
}
