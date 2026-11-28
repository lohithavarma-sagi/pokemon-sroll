import type { Destination, LatLng } from '../types'

/**
 * OpenStreetMap walking directions (FOSSGIS OSRM foot engine). Free, no key.
 */
export function buildWalkingDirectionsUrl(origin: LatLng | null, dest: Destination): string {
  const to = `${dest.location.lat},${dest.location.lng}`
  const route = origin ? `${origin.lat},${origin.lng};${to}` : `;${to}`
  const params = new URLSearchParams({ engine: 'fossgis_osrm_foot', route })
  return `https://www.openstreetmap.org/directions?${params.toString()}`
}
