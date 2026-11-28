import type { Destination, LatLng } from '../types'

/**
 * Google Maps walking directions URL (Maps URLs API). Opens the Maps app on
 * mobile. No API key or Directions API usage required.
 */
export function buildWalkingDirectionsUrl(origin: LatLng | null, dest: Destination): string {
  const params = new URLSearchParams({ api: '1' })
  if (origin) params.set('origin', `${origin.lat},${origin.lng}`)
  params.set('destination', `${dest.location.lat},${dest.location.lng}`)
  params.set('destination_place_id', dest.id)
  params.set('travelmode', 'walking')
  return `https://www.google.com/maps/dir/?${params.toString()}`
}
