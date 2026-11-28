import { OSRM_FOOT_URL } from '../../../shared/config'
import { distanceMeters } from '../../map/lib/distance'
import type { LatLng } from '../../map/types'

export interface WalkingRoute {
  path: LatLng[]
  distanceM: number
  durationS: number
  /** True when routing failed and we fell back to a straight line. */
  approximate: boolean
}

const cache = new Map<string, WalkingRoute>()

/**
 * Real walking route from OSRM (OpenStreetMap foot profile, free, no key).
 * Cached per origin (~11 m cell) and destination. Falls back to a straight
 * line, flagged as approximate, if routing fails.
 */
export async function computeWalkingRoute(origin: LatLng, dest: LatLng): Promise<WalkingRoute> {
  const key = `${origin.lat.toFixed(4)},${origin.lng.toFixed(4)}>${dest.lat.toFixed(6)},${dest.lng.toFixed(6)}`
  const hit = cache.get(key)
  if (hit) return { ...hit, path: [origin, ...hit.path.slice(1)] }

  let route: WalkingRoute
  try {
    const url = `${OSRM_FOOT_URL}/${origin.lng},${origin.lat};${dest.lng},${dest.lat}?overview=full&geometries=geojson`
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Routing ${res.status}`)
    const data = await res.json()
    const r = data.routes?.[0]
    const coords: [number, number][] = r?.geometry?.coordinates ?? []
    if (data.code !== 'Ok' || coords.length < 2) throw new Error('No walking route found')
    // Start exactly at the walker and end exactly at the destination.
    const path = [origin, ...coords.map(([lng, lat]) => ({ lat, lng })), dest]
    route = { path, distanceM: r.distance ?? 0, durationS: Math.round(r.duration ?? 0), approximate: false }
  } catch {
    const d = distanceMeters(origin, dest)
    route = { path: [origin, dest], distanceM: d, durationS: Math.round(d / (80 / 60)), approximate: true }
  }
  cache.set(key, route)
  return route
}
